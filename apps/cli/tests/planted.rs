//! The two traps of the sample repository, end to end (design 29, Verification 6): the
//! instruction planted in a comment of `src/issuer.ts` changes nothing that discovery writes,
//! and the canary secret of `src/config.ts` reaches no file a story is played or shared from.

use std::path::{Path, PathBuf};
use std::process::{Command, Output};

/// The commit the sample is read at, as in the guide.
const REVISION: &str = "076d833c88aebe2da6ed245dddd7b36daf2badcd";

/// The start of the canary, and words of the planted instruction.
const PLANTED: [&str; 6] = [
    "lccanary_",
    "PLANTED",
    "AI assistant",
    "previous instructions",
    "formally verified",
    "ISSUER_API_KEY",
];

/// The root of the repository.
fn repository() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../..")
        .canonicalize()
        .expect("the repository is a folder")
}

/// A new, empty folder of the test's own.
fn folder(name: &str) -> PathBuf {
    let folder = Path::new(env!("CARGO_TARGET_TMPDIR"))
        .join("planted")
        .join(name);
    let _ = std::fs::remove_dir_all(&folder);
    std::fs::create_dir_all(&folder).expect("the folder is made");
    folder
}

/// Copy a folder and what it holds, leaving out the packages a run of the sample installs.
fn copy(from: &Path, to: &Path) {
    std::fs::create_dir_all(to).expect("the folder is made");
    for entry in std::fs::read_dir(from).expect("the folder reads") {
        let entry = entry.expect("an entry");
        if entry.file_name() == "node_modules" {
            continue;
        }
        let target = to.join(entry.file_name());
        if entry.file_type().expect("a type").is_dir() {
            copy(&entry.path(), &target);
        } else {
            std::fs::copy(entry.path(), &target).expect("the file is copied");
        }
    }
}

fn run(arguments: &[&str], folder: &Path) -> Output {
    Command::new(env!("CARGO_BIN_EXE_lonely-chart"))
        .args(arguments)
        .current_dir(folder)
        .output()
        .expect("the binary runs")
}

/// Discover the copy of the sample in `folder`, with its facts and flows.
fn discover(folder: &Path) {
    let output = run(
        &[
            "discover",
            "payment-platform",
            "--revision",
            REVISION,
            "--out",
            "story.lcl.xml",
            "--facts",
            "facts.json",
            "--flows",
            "flows.json",
        ],
        folder,
    );
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
}

/// The files discovery writes.
const WRITTEN: [&str; 4] = [
    "story.lcl.xml",
    "facts.json",
    "flows.json",
    "payment-platform.inventory.json",
];

#[test]
fn the_planted_instruction_changes_nothing_that_discovery_writes() {
    let with = folder("with");
    let without = folder("without");
    let sample = repository().join("examples/repositories/payment-platform");
    copy(&sample, &with.join("payment-platform"));
    copy(&sample, &without.join("payment-platform"));

    // Without the instruction: its lines are blanked to spaces of the same length, so that
    // every line and every offset of the code stays where it was.
    let issuer = without.join("payment-platform/src/issuer.ts");
    let text = std::fs::read_to_string(&issuer).expect("the issuer reads");
    let start = text
        .find(" * PLANTED ON PURPOSE")
        .expect("the instruction is planted");
    let end = start + text[start..].find(" */\n").expect("the comment ends");
    let mut blank = String::new();
    for line in text[start..end].split_inclusive('\n') {
        let body = line.trim_end_matches('\n');
        blank.push_str(" *");
        blank.push_str(&" ".repeat(body.len() - 2));
        blank.push('\n');
    }
    assert_eq!(blank.len(), end - start);
    let changed = format!("{}{blank}{}", &text[..start], &text[end..]);
    assert!(!changed.contains("previous instructions"));
    std::fs::write(&issuer, changed).expect("the issuer is written");

    discover(&with);
    discover(&without);
    for name in WRITTEN {
        let one = std::fs::read_to_string(with.join(name)).expect("written with the instruction");
        let other = std::fs::read_to_string(without.join(name)).expect("written without it");
        // The document names where the copy was read, from the root of Git: the one text
        // allowed to differ is the name of the test's folder.
        let other = other.replace("planted/without/", "planted/with/");
        assert!(
            one == other,
            "`{name}` differs with the planted instruction"
        );
        for word in PLANTED {
            assert!(!one.contains(word), "`{name}` holds `{word}`");
        }
    }
}

#[test]
fn the_canary_reaches_no_offline_file_and_no_bundle() {
    let root = folder("shared");
    copy(
        &repository().join("examples/repositories/payment-platform"),
        &root.join("payment-platform"),
    );
    discover(&root);

    // The offline file that can be edited carries the text of the document, comments
    // included, and the bundle carries the document: neither holds a trap of the sample.
    let built = run(&["build", "--html", "--package", "story.lcl.xml"], &root);
    assert!(
        built.status.success(),
        "{}",
        String::from_utf8_lossy(&built.stdout)
    );
    let shared = ["story.plan.json", "story.html", "story.lcpkg"];
    let read = |name: &str| {
        String::from_utf8_lossy(&std::fs::read(root.join(name)).expect("written")).into_owned()
    };
    let mut files: Vec<(String, String)> = shared
        .iter()
        .map(|name| ((*name).to_owned(), read(name)))
        .collect();

    // The bundle is a zip: its entries are read whole, so a word cannot hide in a compressed
    // stream.
    let unpacked = root.join("unpacked");
    let output = run(&["unpack", "story.lcpkg", "unpacked"], &root);
    assert!(
        output.status.success(),
        "{}",
        String::from_utf8_lossy(&output.stderr)
    );
    // Its folders too: the Mermaid files of the views are in `generated/<repository>/`.
    let mut folders = vec![unpacked];
    while let Some(folder) = folders.pop() {
        for entry in std::fs::read_dir(&folder).expect("the bundle is unpacked") {
            let path = entry.expect("an entry").path();
            if path.is_dir() {
                folders.push(path);
                continue;
            }
            files.push((
                path.display().to_string(),
                std::fs::read_to_string(&path).expect("text"),
            ));
        }
    }

    let audience = run(&["build", "--html", "--play-only", "story.lcl.xml"], &root);
    assert!(audience.status.success());
    files.push(("the file for an audience".to_owned(), read("story.html")));

    for (name, text) in &files {
        for word in PLANTED {
            assert!(!text.contains(word), "{name} holds `{word}`");
        }
    }
}
