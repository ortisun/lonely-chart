//! The command line as a person runs it: the binary, its arguments and its output.

use std::path::{Path, PathBuf};
use std::process::{Command, Output};

fn run(arguments: &[&str]) -> Output {
    Command::new(env!("CARGO_BIN_EXE_lonely-chart"))
        .args(arguments)
        .current_dir(root())
        .output()
        .expect("the binary runs")
}

/// The root of the repository, so that paths in the output are the ones a person types.
fn root() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

fn stdout(output: &Output) -> String {
    String::from_utf8_lossy(&output.stdout).into_owned()
}

fn stderr(output: &Output) -> String {
    String::from_utf8_lossy(&output.stderr).into_owned()
}

/// A file of the test's own, in the folder cargo gives tests for their files.
fn scratch(name: &str, bytes: &[u8]) -> String {
    let folder = Path::new(env!("CARGO_TARGET_TMPDIR")).join(name);
    std::fs::create_dir_all(&folder).expect("the folder is made");
    // A document of XML is named `.lcl.xml`, since the extension decides the spelling.
    let xml = lcl::Syntax::of_text(&String::from_utf8_lossy(bytes)) == lcl::Syntax::Xml;
    let file = folder.join(if xml {
        "document.lcl.xml"
    } else {
        "document.lcl"
    });
    std::fs::write(&file, bytes).expect("the file is written");
    file.to_string_lossy().into_owned()
}

/// The file beside a document with its name and another extension, as `build` writes it.
fn beside(file: &str, extension: &str) -> PathBuf {
    let path = Path::new(file);
    let name = path.file_name().unwrap().to_string_lossy();
    let stem = name
        .strip_suffix(".lcl.xml")
        .or_else(|| name.strip_suffix(".lcl"))
        .unwrap();
    path.with_file_name(format!("{stem}.{extension}"))
}

#[test]
fn prints_the_version_of_the_workspace() {
    let output = run(&["--version"]);
    assert!(output.status.success());
    assert_eq!(
        stdout(&output),
        format!("lonely-chart {}\n", env!("CARGO_PKG_VERSION"))
    );
}

#[test]
fn without_arguments_shows_the_help_with_its_commands() {
    let output = run(&[]);
    assert_eq!(output.status.code(), Some(2));
    let help = stderr(&output);
    assert!(help.contains("Usage: lonely-chart"), "{help}");
    assert!(help.contains("validate"), "{help}");
    assert!(help.contains("fmt"), "{help}");
    assert!(help.contains("build"), "{help}");
    assert!(help.contains("serve"), "{help}");
    assert!(help.contains("unpack"), "{help}");
}

#[test]
fn the_help_of_serve_says_that_it_writes_what_the_studio_saves() {
    let output = run(&["serve", "--help"]);
    assert!(output.status.success());
    let help = stdout(&output);
    assert!(!help.contains("it writes nothing"), "{help}");
    assert!(
        help.contains(
            "it writes a document of the folder only when the studio it serves saves one"
        ),
        "{help}"
    );
}

#[test]
fn refuses_a_command_that_is_not_built() {
    let output = run(&["export", "examples"]);
    assert_eq!(output.status.code(), Some(2));
    assert!(stderr(&output).contains("unrecognized subcommand"));
}

#[test]
fn validate_shows_an_error_where_it_is_and_ends_with_status_1() {
    let output = run(&[
        "validate",
        "tests/fixtures/invalid/26-dangling-reference/document.lcl.xml",
    ]);
    assert_eq!(output.status.code(), Some(1));
    assert_eq!(
        stdout(&output),
        "error[LCL-R001]: Nothing in this document is named `validaton`. Did you mean `validation`?
  --> tests/fixtures/invalid/26-dangling-reference/document.lcl.xml:32:29
   |
32 |             <reveal target=\"validaton\"/>
   |                             ^^^^^^^^^
   = fix: replace it with `validation`

Checked 1 file: 1 error, 0 warnings, 0 info.
"
    );
}

#[test]
fn validate_shows_a_related_place() {
    let output = run(&["validate", "tests/fixtures/invalid/27-duplicate-identifier"]);
    assert_eq!(output.status.code(), Some(1));
    let text = stdout(&output);
    assert!(text.contains("error[LCL-R002]"), "{text}");
    assert!(text.contains("   = related at "), "{text}");
}

#[test]
fn validate_checks_every_document_of_a_folder_and_passes_with_warnings() {
    let output = run(&["validate", "tests/fixtures/valid"]);
    assert_eq!(output.status.code(), Some(0));
    let text = stdout(&output);
    assert!(text.contains("info[LCL-L001]"), "{text}");
    assert!(text.contains("warning[LCL-S011]"), "{text}");
    assert!(text.contains("warning[LCL-L002]"), "{text}");
    assert!(
        text.ends_with("Checked 55 files: 0 errors, 28 warnings, 6 info.\n"),
        "{text}"
    );
}

/// The example of `validate` in the reference of commands, byte for byte.
#[test]
fn validate_gives_the_output_the_reference_shows() {
    let output = run(&[
        "validate",
        "tests/fixtures/valid/80-objectives-and-new-things",
    ]);
    assert_eq!(output.status.code(), Some(0));
    let page = std::fs::read_to_string(
        std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../docs/reference/commands.md"),
    )
    .expect("the reference of commands reads");
    let text = stdout(&output);
    assert!(page.contains(&format!("```text\n{text}```")), "{text}");
}

#[test]
fn validate_says_when_there_is_no_problem() {
    let output = run(&["validate", "tests/fixtures/valid/01-minimal"]);
    assert_eq!(output.status.code(), Some(0));
    assert_eq!(stdout(&output), "Checked 1 file: no problems.\n");
}

#[test]
fn validate_keeps_the_tabs_of_a_line_under_the_mark() {
    let file = scratch("tab", b"lcl: 1.0\ndocument:\n\tid: x\n");
    let output = run(&["validate", &file]);
    assert_eq!(output.status.code(), Some(1));
    let text = stdout(&output);
    assert!(text.contains("3 | \tid: x\n  | ^"), "{text}");
}

#[test]
fn validate_reports_a_file_that_is_not_utf_8() {
    let file = scratch("latin-1", b"lcl: 1.0\ndocument:\n  title: Caf\xe9\n");
    let output = run(&["validate", &file]);
    assert_eq!(output.status.code(), Some(1));
    let text = stdout(&output);
    assert!(
        text.starts_with("error[LCL-P015]: The file is not UTF-8 from byte 31 on."),
        "{text}"
    );
}

#[test]
fn validate_refuses_a_path_that_does_not_exist_or_holds_no_document() {
    let output = run(&["validate", "nowhere"]);
    assert_eq!(output.status.code(), Some(2));
    assert_eq!(
        stderr(&output),
        "There is no file or folder `nowhere`. Check the path.\n"
    );
    let output = run(&["validate", "docs/reference"]);
    assert_eq!(output.status.code(), Some(2));
    assert!(
        stderr(&output)
            .starts_with("There is no document, `.lcl.xml` or `.lcl`, in `docs/reference`.")
    );
}

#[test]
fn fmt_check_lists_what_is_not_canonical_and_changes_nothing() {
    let source = b"document:\n    title: 'A story'\n    id: x\nlcl: 1.0\n";
    let file = scratch("fmt-check", source);
    let output = run(&["fmt", "--check", &file]);
    assert_eq!(output.status.code(), Some(1));
    assert_eq!(
        stdout(&output),
        format!(
            "`{file}` is not in the canonical form.\nChecked 1 file: 1 not in the canonical form.\n"
        )
    );
    assert_eq!(std::fs::read(&file).expect("the file reads"), source);
}

#[test]
fn fmt_rewrites_a_document_once_and_then_finds_it_canonical() {
    let file = scratch(
        "fmt-write",
        b"document:\n    title: 'A story'\n    id: x\nlcl: 1.0   # the version\n",
    );
    let output = run(&["fmt", &file]);
    assert_eq!(output.status.code(), Some(0));
    assert_eq!(
        stdout(&output),
        format!("Formatted `{file}`.\nChecked 1 file: formatted 1.\n")
    );
    assert_eq!(
        std::fs::read_to_string(&file).expect("the file reads"),
        "lcl: 1.0 # the version\ndocument:\n  id: x\n  title: A story\n"
    );
    let output = run(&["fmt", "--check", &file]);
    assert_eq!(output.status.code(), Some(0));
    assert_eq!(
        stdout(&output),
        "Checked 1 file: every one is in the canonical form.\n"
    );
}

#[test]
fn fmt_replaces_the_document_and_keeps_its_permissions() {
    use std::os::unix::fs::PermissionsExt;
    let file = scratch(
        "fmt-replace",
        b"document:\n    id: x\n    title: y\nlcl: 1.0\n",
    );
    let other = Path::new(&file).with_file_name("other-name.lcl");
    let _ = std::fs::remove_file(&other);
    std::fs::hard_link(&file, &other).unwrap();
    std::fs::set_permissions(&file, std::fs::Permissions::from_mode(0o640)).unwrap();
    let output = run(&["fmt", &file]);
    assert_eq!(output.status.code(), Some(0), "{}", stderr(&output));
    assert_eq!(
        std::fs::read_to_string(&file).unwrap(),
        "lcl: 1.0\ndocument:\n  id: x\n  title: y\n"
    );
    assert_eq!(
        std::fs::read_to_string(&other).unwrap(),
        "document:\n    id: x\n    title: y\nlcl: 1.0\n",
        "the other name of the file is left as it was"
    );
    assert_eq!(
        std::fs::metadata(&file).unwrap().permissions().mode() & 0o777,
        0o640
    );
}

#[test]
fn fmt_leaves_a_document_the_parser_refuses_and_fails() {
    let source = b"lcl: 1.0\ndocument:\n\tid: x\n";
    let file = scratch("fmt-refused", source);
    let output = run(&["fmt", &file]);
    assert_eq!(output.status.code(), Some(1));
    assert!(
        stderr(&output).contains("is not formatted: the parser reports 1 error."),
        "{}",
        stderr(&output)
    );
    assert_eq!(
        stdout(&output),
        "Checked 1 file: 1 refused by the parser.\n"
    );
    assert_eq!(std::fs::read(&file).expect("the file reads"), source);
}

/// A folder from someone else must not lead the command outside it: a symbolic link named
/// like a document is skipped and reported, so `fmt` neither reads nor writes its target.
#[cfg(unix)]
#[test]
fn a_symbolic_link_in_a_folder_is_skipped_and_its_target_is_left_alone() {
    let folder = Path::new(env!("CARGO_TARGET_TMPDIR")).join("symbolic-link");
    let outside = Path::new(env!("CARGO_TARGET_TMPDIR")).join("outside-the-folder.lcl");
    let _ = std::fs::remove_dir_all(&folder);
    std::fs::create_dir_all(&folder).expect("the folder is made");
    let unformatted = "lcl: 1.0\ndocument:\n    id: x\n    title: \"y\"\n";
    std::fs::write(&outside, unformatted).expect("the target is written");
    std::os::unix::fs::symlink(&outside, folder.join("link.lcl")).expect("the link is made");
    std::fs::write(
        folder.join("own.lcl"),
        "lcl: 1.0\ndocument:\n  id: x\n  title: y\n",
    )
    .expect("the document is written");

    let output = run(&["fmt", &folder.to_string_lossy()]);
    assert!(output.status.success(), "{}", stderr(&output));
    assert!(
        stderr(&output).contains("link.lcl` is skipped: it is a symbolic link or a special file"),
        "{}",
        stderr(&output)
    );
    assert!(
        stdout(&output).contains("Checked 1 file:"),
        "{}",
        stdout(&output)
    );
    assert_eq!(std::fs::read_to_string(&outside).unwrap(), unformatted);

    // Named on purpose, the link is followed.
    let output = run(&["fmt", "--check", &folder.join("link.lcl").to_string_lossy()]);
    assert_eq!(output.status.code(), Some(1), "{}", stdout(&output));
}

/// A device never ends: it is refused before a byte is read, with the status of an input
/// that cannot be used.
#[cfg(unix)]
#[test]
fn a_file_that_is_not_a_regular_file_is_refused_unread() {
    for command in ["validate", "fmt"] {
        let output = run(&[command, "/dev/zero"]);
        assert_eq!(output.status.code(), Some(2), "{command}");
        assert_eq!(
            stderr(&output),
            "`/dev/zero` cannot be read: it is not a regular file.\n",
            "{command}"
        );
    }
}

/// A file larger than the limit is refused by its size, before it is read.
#[test]
fn a_file_larger_than_the_limit_is_refused_by_its_size() {
    let file = scratch("too-large", b"");
    let handle = std::fs::OpenOptions::new().write(true).open(&file).unwrap();
    handle.set_len(9_000_000).expect("the file grows");

    let output = run(&["validate", &file]);
    assert_eq!(output.status.code(), Some(1));
    let text = stdout(&output);
    assert!(
        text.contains("error[LCL-P012]: The file has 9000000 bytes, and the limit is 8388608."),
        "{text}"
    );

    let output = run(&["fmt", &file]);
    assert_eq!(output.status.code(), Some(1));
    assert!(
        stderr(&output).contains("is not formatted: it is larger than the limit of 8388608 bytes."),
        "{}",
        stderr(&output)
    );
}

#[test]
fn build_writes_the_plan_beside_the_document() {
    let source = std::fs::read(root().join("examples/golden/osi-model/document.lcl.xml"))
        .expect("the golden presentation reads");
    let file = scratch("build-osi", &source);
    let target = beside(&file, "plan.json");
    let _ = std::fs::remove_file(&target);
    let output = run(&["build", &file]);
    assert_eq!(output.status.code(), Some(0), "{}", stderr(&output));
    assert_eq!(
        stdout(&output),
        format!(
            "Wrote `{}`.\nChecked 1 file: no problems. Built 1 plan.\n",
            target.display()
        )
    );
    let plan = std::fs::read_to_string(&target).expect("the plan is written");
    assert!(plan.starts_with("{\n  \"plan\": 0,\n"));
    // Building again gives the same bytes.
    assert!(run(&["build", &file]).status.success());
    assert_eq!(std::fs::read_to_string(&target).unwrap(), plan);
}

#[test]
fn build_writes_no_plan_for_a_document_with_an_error() {
    let file = scratch(
        "build-error",
        b"lcl: 1.0\ndocument:\n  id: x\n  title: y\nstories:\n  - id: main\n    scenes:\n      - id: one\n        actions:\n          - reveal: nothing\n",
    );
    let target = Path::new(&file).with_extension("plan.json");
    let _ = std::fs::remove_file(&target);
    let output = run(&["build", &file]);
    assert_eq!(output.status.code(), Some(1));
    let printed = stdout(&output);
    assert!(printed.contains("error[LCL-"), "{printed}");
    assert!(
        printed.ends_with("Built 0 plans; 1 document with an error has no plan.\n"),
        "{printed}"
    );
    assert!(!target.exists());
}

#[cfg(unix)]
#[test]
fn build_does_not_write_through_a_symbolic_link() {
    let file = scratch("build-link", b"lcl: 1.0\ndocument:\n  id: x\n  title: y\n");
    let folder = Path::new(&file).parent().unwrap().to_path_buf();
    let outside = folder.join("outside.txt");
    std::fs::write(&outside, "kept").unwrap();
    let target = folder.join("document.plan.json");
    let _ = std::fs::remove_file(&target);
    std::os::unix::fs::symlink(&outside, &target).unwrap();
    let output = run(&["build", &file]);
    assert_eq!(output.status.code(), Some(2));
    assert!(stderr(&output).contains("is not written: it is a symbolic link"));
    assert_eq!(std::fs::read_to_string(&outside).unwrap(), "kept");
}

#[test]
fn build_replaces_a_hard_link_in_its_place_and_leaves_the_other_name_alone() {
    let file = scratch(
        "build-hard-link",
        b"lcl: 1.0\ndocument:\n  id: x\n  title: y\n",
    );
    let folder = Path::new(&file).parent().unwrap().to_path_buf();
    let outside = folder.join("outside.txt");
    let target = folder.join("document.plan.json");
    let _ = std::fs::remove_file(&target);
    std::fs::write(&outside, "kept").unwrap();
    std::fs::hard_link(&outside, &target).unwrap();
    let output = run(&["build", &file]);
    assert_eq!(output.status.code(), Some(0), "{}", stderr(&output));
    assert_eq!(std::fs::read_to_string(&outside).unwrap(), "kept");
    assert!(std::fs::read_to_string(&target).unwrap().starts_with('{'));
    let leftovers: Vec<_> = std::fs::read_dir(&folder)
        .unwrap()
        .filter_map(Result::ok)
        .filter(|entry| {
            entry
                .file_name()
                .to_string_lossy()
                .starts_with(".lonely-chart-")
        })
        .collect();
    assert!(leftovers.is_empty(), "no temporary file is left");
}

#[test]
fn build_html_writes_the_offline_file_beside_the_plan() {
    let source = std::fs::read(root().join("examples/golden/osi-model/document.lcl.xml"))
        .expect("the golden presentation reads");
    let file = scratch("build-html", &source);
    let plan = beside(&file, "plan.json");
    let page = beside(&file, "html");
    let _ = std::fs::remove_file(&page);
    let output = run(&["build", "--html", &file]);
    assert_eq!(output.status.code(), Some(0), "{}", stderr(&output));
    assert_eq!(
        stdout(&output),
        format!(
            "Wrote `{}`.\nWrote `{}`.\nEach offline file carries the text of its document, comments included, to edit it. Write one without it for an audience with `--play-only`.\nChecked 1 file: no problems. Built 1 plan.\n",
            plan.display(),
            page.display()
        )
    );
    let html = std::fs::read_to_string(&page).expect("the page is written");
    assert!(html.starts_with("<!doctype html>\n"));
    assert!(html.contains("<title>The OSI model, and what TCP/IP implements</title>"));
    assert!(html.contains(r#"<script id="lc-plan" type="application/json">{"#));
    assert!(html.contains("default-src 'none'"));
    assert!(!html.contains("<!--lonely-chart:"));
    // It carries the document's text and the compiler, to edit itself.
    assert!(html.contains(r#"<script id="lc-edit" type="application/json">{"files":[],"mode":"file","path":"document.lcl.xml","sets":[],"text":"#));
    assert!(html.contains(r#"<script id="lc-compiler" type="application/wasm">AGFzbQ"#));
    assert!(html.contains("'wasm-unsafe-eval'; connect-src 'none'"));
    // Building again gives the same bytes.
    assert!(run(&["build", "--html", &file]).status.success());
    assert_eq!(std::fs::read_to_string(&page).unwrap(), html);
}

/// The text of the element `id` of a page, as written.
fn element_of<'a>(html: &'a str, id: &str) -> &'a str {
    let start = html
        .find(&format!(r#"<script id="{id}" type="application/json">"#))
        .expect("the element");
    let from = start + html[start..].find('>').unwrap() + 1;
    &html[from..from + html[from..].find("</script>").unwrap()]
}

#[test]
fn an_offline_file_carries_each_image_of_its_hooks_without_its_metadata() {
    let folder = copy_fixture("valid/137-hook-opens-an-image", "image-hooks-offline");
    // The receipt is replaced by a JPEG that carries a location in its EXIF.
    std::fs::copy(
        root().join("tests/fixtures/invalid/138-image-refused-or-cleaned/screens/located.jpg"),
        folder.join("screens/receipt.jpg"),
    )
    .unwrap();
    assert!(
        std::fs::read(folder.join("screens/receipt.jpg"))
            .unwrap()
            .windows(4)
            .any(|window| window == b"Exif")
    );
    let file = folder.join("document.lcl.xml");
    let file = file.to_str().unwrap();
    for (flags, element) in [
        (&["build", "--html", "--play-only", file][..], "lc-images"),
        (&["build", "--html", file][..], "lc-edit"),
    ] {
        let output = run(flags);
        assert_eq!(output.status.code(), Some(0), "{}", stderr(&output));
        assert!(stdout(&output).contains("warning[LCL-R095]"));
        let html = std::fs::read_to_string(folder.join("document.html")).unwrap();
        let json: serde_json::Value = serde_json::from_str(element_of(&html, element)).unwrap();
        let images = if element == "lc-edit" {
            &json["texts"]
        } else {
            &json
        };
        for (path, kind) in [
            ("screens/refund-form.png", "image/png"),
            ("screens/receipt.jpg", "image/jpeg"),
            ("screens/ledger.webp", "image/webp"),
        ] {
            let address = images[path].as_str().expect(path);
            assert!(
                address.starts_with(&format!("data:{kind};base64,")),
                "{address:.40}"
            );
        }
        // The copy of the receipt in the page is the picture without its EXIF.
        let receipt = images["screens/receipt.jpg"].as_str().unwrap();
        let bytes = decode(receipt.split_once(',').unwrap().1);
        assert_eq!(&bytes[..3], [0xFF, 0xD8, 0xFF]);
        assert!(!bytes.windows(4).any(|window| window == b"Exif"));
    }
}

/// The bytes of a text in base 64 with padding.
fn decode(text: &str) -> Vec<u8> {
    const ALPHABET: &[u8] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut bytes = Vec::new();
    let (mut bits, mut count) = (0u32, 0);
    for character in text.bytes().filter(|&c| c != b'=') {
        let value = ALPHABET.iter().position(|&a| a == character).unwrap();
        bits = (bits << 6) | u32::try_from(value).unwrap();
        count += 6;
        if count >= 8 {
            count -= 8;
            bytes.push(u8::try_from((bits >> count) & 0xFF).unwrap());
        }
    }
    bytes
}

#[test]
fn build_html_play_only_writes_a_file_without_the_text_or_the_compiler() {
    let file = scratch(
        "build-html-play-only",
        b"lcl: 1.0\n# A note for the author only.\ndocument:\n  id: x\n  title: y\nstories:\n  - id: main\n    scenes:\n      - id: one\n        actions: []\n",
    );
    let page = Path::new(&file).with_extension("html");
    let output = run(&["build", "--html", "--play-only", &file]);
    assert_eq!(output.status.code(), Some(0), "{}", stderr(&output));
    assert!(
        !stdout(&output).contains("carries the text"),
        "{}",
        stdout(&output)
    );
    let html = std::fs::read_to_string(&page).expect("the page is written");
    assert!(!html.contains("A note for the author only"));
    assert!(html.contains(r#"<script id="lc-edit" type="application/json">null</script>"#));
    assert!(html.contains(r#"<script id="lc-compiler" type="application/wasm"></script>"#));
    // The option belongs to the offline file.
    assert_eq!(run(&["build", "--play-only", &file]).status.code(), Some(2));
}

#[test]
fn build_writes_no_offline_file_without_the_option_or_with_an_error() {
    let plain = scratch(
        "build-no-html",
        b"lcl: 1.0\ndocument:\n  id: x\n  title: y\n",
    );
    let page = Path::new(&plain).with_extension("html");
    let _ = std::fs::remove_file(&page);
    assert!(run(&["build", &plain]).status.success());
    assert!(!page.exists());

    let broken = scratch(
        "build-html-error",
        b"lcl: 1.0\ndocument:\n  id: x\n  title: y\nstories:\n  - id: main\n    scenes:\n      - id: one\n        actions:\n          - reveal: nothing\n",
    );
    let page = Path::new(&broken).with_extension("html");
    let _ = std::fs::remove_file(&page);
    assert_eq!(run(&["build", "--html", &broken]).status.code(), Some(1));
    assert!(!page.exists());
}

#[cfg(unix)]
#[test]
fn build_html_does_not_write_through_a_symbolic_link() {
    let file = scratch(
        "build-html-link",
        b"lcl: 1.0\ndocument:\n  id: x\n  title: y\n",
    );
    let folder = Path::new(&file).parent().unwrap().to_path_buf();
    let outside = folder.join("outside.txt");
    std::fs::write(&outside, "kept").unwrap();
    let target = folder.join("document.html");
    let _ = std::fs::remove_file(&target);
    std::os::unix::fs::symlink(&outside, &target).unwrap();
    let output = run(&["build", "--html", &file]);
    assert_eq!(output.status.code(), Some(2));
    assert!(stderr(&output).contains("is not written: it is a symbolic link"));
    assert_eq!(std::fs::read_to_string(&outside).unwrap(), "kept");
}

/// A server of the test's own, stopped when dropped.
struct Served {
    child: std::process::Child,
    port: u16,
    token: String,
}

impl Served {
    fn start(path: &str) -> Served {
        use std::io::BufRead as _;
        let mut child = Command::new(env!("CARGO_BIN_EXE_lonely-chart"))
            .args(["serve", "--port", "0", path])
            .current_dir(root())
            .stdout(std::process::Stdio::piped())
            .spawn()
            .expect("the server starts");
        let mut first = String::new();
        std::io::BufReader::new(child.stdout.take().unwrap())
            .read_line(&mut first)
            .unwrap();
        // "Serving `<path>` at http://127.0.0.1:<port>/<token>/"
        let address = first.trim().rsplit(' ').next().unwrap().to_owned();
        let rest = address.strip_prefix("http://127.0.0.1:").expect(&first);
        let (port, token) = rest.split_once('/').unwrap();
        Served {
            child,
            port: port.parse().unwrap(),
            token: token.trim_end_matches('/').to_owned(),
        }
    }

    /// The status line and the body of a request, sent with the given `Host`.
    fn get(&self, method: &str, path: &str, host: &str) -> (String, String) {
        use std::io::{Read as _, Write as _};
        let mut stream = std::net::TcpStream::connect(("127.0.0.1", self.port)).unwrap();
        write!(
            stream,
            "{method} {path} HTTP/1.1\r\nHost: {host}\r\nConnection: close\r\n\r\n"
        )
        .unwrap();
        // A long page comes in chunks, whose framing may fall inside a character of UTF-8, so
        // the reply is read as bytes; the tests look only for ASCII text in it.
        let mut bytes = Vec::new();
        stream.read_to_end(&mut bytes).unwrap();
        let response = String::from_utf8_lossy(&bytes);
        let (head, body) = response.split_once("\r\n\r\n").unwrap();
        (head.lines().next().unwrap().to_owned(), body.to_owned())
    }

    fn host(&self) -> String {
        format!("127.0.0.1:{}", self.port)
    }
}

impl Drop for Served {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

#[test]
fn serve_lists_and_plays_the_documents_as_they_are_now() {
    let file = scratch("serve", b"lcl: 1.0\ndocument:\n  id: x\n  title: Before\n");
    let folder = Path::new(&file)
        .parent()
        .unwrap()
        .to_string_lossy()
        .into_owned();
    let served = Served::start(&folder);
    let host = served.host();
    let list = served.get("GET", &format!("/{}/", served.token), &host);
    assert_eq!(list.0, "HTTP/1.1 200 OK");
    assert!(
        list.1.contains("<a href=\"play/document.lcl\">Before</a>"),
        "{}",
        list.1
    );
    let play = format!("/{}/play/document.lcl", served.token);
    assert!(
        served
            .get("GET", &play, &host)
            .1
            .contains("<title>Before</title>")
    );
    // Edited on the disk: the next request compiles it again.
    std::fs::write(&file, "lcl: 1.0\ndocument:\n  id: x\n  title: After\n").unwrap();
    assert!(
        served
            .get("GET", &play, &host)
            .1
            .contains("<title>After</title>")
    );
    std::fs::write(
        &file,
        "lcl: 1.0\ndocument:\n  id: x\n  title: <b>\n  tittle: y\n",
    )
    .unwrap();
    // A document with an error opens in the player, whose editor shows the errors and saves
    // the correction; the page carries no plan, and never the secret.
    let broken = served.get("GET", &play, &host);
    assert_eq!(broken.0, "HTTP/1.1 422 Unprocessable Entity");
    assert!(
        broken.1.contains("<title>document.lcl</title>"),
        "{}",
        broken.1
    );
    assert!(
        broken
            .1
            .contains(r#"<script id="lc-plan" type="application/json">null</script>"#)
    );
    assert!(
        broken
            .1
            .contains(r#"<script id="lc-edit" type="application/json">{"mode":"served"}</script>"#)
    );
    assert!(broken.1.contains("'wasm-unsafe-eval'; connect-src 'self'"));
    assert!(!broken.1.contains(&served.token));
    assert!(!broken.1.contains("<b>"), "{}", broken.1);
    let list = served.get("GET", &format!("/{}/", served.token), &host);
    assert!(
        list.1.contains("<a href=\"play/document.lcl\">document.lcl</a><span>1 error: open it to see where &middot; <a href=\"studio/?path=document.lcl\">Open in the studio</a></span>"),
        "{}",
        list.1
    );
}

#[test]
fn serve_refuses_another_host_a_wrong_token_and_writing() {
    let served = Served::start("examples");
    let host = served.host();
    let play = format!("/{}/play/golden/osi-model/document.lcl.xml", served.token);
    assert_eq!(served.get("GET", &play, &host).0, "HTTP/1.1 200 OK");
    assert_eq!(
        served.get("GET", &play, "evil.example").0,
        "HTTP/1.1 421 Misdirected Request"
    );
    assert_eq!(served.get("GET", "/", &host).0, "HTTP/1.1 404 Not Found");
    assert_eq!(
        served
            .get(
                "GET",
                &format!("/{}/play/../../Cargo.toml", served.token),
                &host
            )
            .0,
        "HTTP/1.1 404 Not Found"
    );
    assert_eq!(
        served.get("POST", &play, &host).0,
        "HTTP/1.1 405 Method Not Allowed"
    );
}

#[test]
fn serve_refuses_a_path_that_does_not_exist() {
    let output = run(&["serve", "--port", "0", "no-such-folder"]);
    assert_eq!(output.status.code(), Some(2));
    assert!(stderr(&output).contains("There is no file or folder `no-such-folder`."));
}

#[test]
fn serve_serves_an_empty_folder_so_the_studio_can_start_a_story_in_it() {
    let folder = Path::new(env!("CARGO_TARGET_TMPDIR")).join("serve-empty");
    let _ = std::fs::remove_dir_all(&folder);
    std::fs::create_dir_all(&folder).unwrap();
    let served = Served::start(folder.to_str().unwrap());
    let (status, body) = served.send("GET", &served.api(""), &[("X-Lonely-Chart", "1")], b"");
    assert_eq!(status, "HTTP/1.1 200 OK", "{body}");
    let list: serde_json::Value = serde_json::from_str(&body).unwrap();
    assert_eq!(list["total"], 0);
    assert_eq!(list["creates"], true);
    let (status, page) = served.get("GET", &format!("/{}/", served.token), &served.host());
    assert_eq!(status, "HTTP/1.1 200 OK");
    assert!(page.contains("Start a story in the studio"), "{page}");
}

#[test]
fn serve_keeps_serving_when_its_output_is_closed() {
    // As `lonely-chart serve | head -1` does once it has read its line: the server's output
    // goes nowhere. Here it is closed before the server writes anything, so the server cannot
    // say its port, and the test chooses one. Nothing holds a port for another process:
    // another program may take it between the choice and the server's bind, and then the
    // server stops, saying that it cannot listen, and the test chooses another.
    for _ in 0..10 {
        let port = std::net::TcpListener::bind("127.0.0.1:0")
            .unwrap()
            .local_addr()
            .unwrap()
            .port();
        let mut child = Command::new(env!("CARGO_BIN_EXE_lonely-chart"))
            .args(["serve", "--port", &port.to_string(), "examples/golden"])
            .current_dir(root())
            .stdout(std::process::Stdio::piped())
            .stderr(std::process::Stdio::piped())
            .spawn()
            .expect("the server starts");
        drop(child.stdout.take());
        let started = first_answer(&mut child, port);
        let running = child.try_wait().unwrap().is_none();
        let _ = child.kill();
        let _ = child.wait();
        match started {
            Started::Answered(line) => {
                // Without the token the server answers 404, and answers at all only if it is
                // alive.
                assert_eq!(line, "HTTP/1.1 404 Not Found");
                assert!(running, "the server stopped when its output was closed");
                return;
            }
            Started::Stopped(why) if why.contains("The server cannot listen") => {}
            Started::Stopped(why) => panic!("the server stopped without answering: {why}"),
        }
    }
    panic!("ten ports in a row were taken before the server could listen on them");
}

/// How the wait for a server whose output is closed ended.
enum Started {
    /// It answered: the first line of its answer.
    Answered(String),
    /// It stopped before answering: its status and what it wrote to its error output.
    Stopped(String),
}

/// Wait until the server of `child` answers a request on `port`, or stops.
///
/// The wait counts no attempts, since how long a start takes is not the server's: macOS
/// checks a program that was just linked before its first run, one program at a time, and
/// with other new programs starting, as when other builds and tests run, that check alone
/// took up to 13.8 seconds (the note of 2026-12-12 on the tests that failed at random).
/// Five seconds of attempts failed there 4 times in 5. Its limit only turns a server that
/// neither answers nor stops into a failure instead of a test that never ends.
fn first_answer(child: &mut std::process::Child, port: u16) -> Started {
    use std::io::{Read as _, Write as _};
    let limit = std::time::Instant::now() + std::time::Duration::from_secs(120);
    loop {
        if let Some(status) = child.try_wait().unwrap() {
            let mut why = String::new();
            let _ = child.stderr.take().unwrap().read_to_string(&mut why);
            return Started::Stopped(format!("{status}: {why}"));
        }
        let left = limit.saturating_duration_since(std::time::Instant::now());
        assert!(
            !left.is_zero(),
            "the server neither answered nor stopped in 120 seconds"
        );
        // Connected, the server listens; it answers once it takes the connection.
        if let Ok(mut stream) = std::net::TcpStream::connect(("127.0.0.1", port)) {
            stream.set_read_timeout(Some(left)).unwrap();
            write!(
                stream,
                "GET / HTTP/1.1\r\nHost: 127.0.0.1:{port}\r\nConnection: close\r\n\r\n"
            )
            .unwrap();
            let mut response = String::new();
            if stream.read_to_string(&mut response).is_ok()
                && let Some(line) = response.lines().next()
            {
                return Started::Answered(line.to_owned());
            }
        }
        std::thread::sleep(std::time::Duration::from_millis(20));
    }
}

/// A hostile document with one error on each of 40,000 lines indented by a tab, each a `: `
/// inside a text that continues (`LCL-P016`), about 429 kilobytes, under the
/// limit of 1 MiB. The report of its diagnostics took time that grew with the square of their
/// number, 18 seconds for this one in a release build, because each diagnostic indexed the
/// lines of the whole file again. It must now take time in proportion to the file, and report
/// the first hundred with `LCL-P017` for the rest.
#[test]
fn many_diagnostics_are_reported_in_time_in_proportion_to_the_file() {
    let mut text = String::from("lcl: 1.0\ntitle: x\n");
    for line in 0..40_000 {
        text.extend(["\tk", &line.to_string(), ": v\n"]);
    }
    let file = scratch("many-diagnostics", text.as_bytes());
    let started = std::time::Instant::now();
    let output = run(&["validate", &file]);
    let took = started.elapsed();
    let out = stdout(&output);
    assert!(
        out.contains("info[LCL-P017]: This document has 39901 more problems that are not shown."),
        "{}",
        stderr(&output)
    );
    assert!(
        out.ends_with("Checked 1 file: 100 errors, 0 warnings, 1 info.\n"),
        "{out}"
    );
    assert!(
        took.as_secs() < 15,
        "validate took {took:?} for 40,000 diagnostics"
    );
}

/// A hostile document of one line with 40,000 repeated keys, about 240 kilobytes. Each
/// diagnostic showed the whole line it is on, so its hundred diagnostics wrote 24 megabytes.
/// A long line is now shown as a window around the mark.
#[test]
fn a_diagnostic_on_a_long_line_shows_a_window_of_it() {
    let keys: Vec<&str> = std::iter::repeat_n("a: 1", 40_000).collect();
    let text = format!("lcl: 1.0\ntitle: x\nm: {{{}}}\n", keys.join(", "));
    let file = scratch("long-line", text.as_bytes());
    let output = run(&["validate", &file]);
    let out = stdout(&output);
    assert!(
        out.ends_with("Checked 1 file: 100 errors, 0 warnings, 1 info.\n"),
        "{out}"
    );
    assert!(out.len() < 100_000, "the report has {} bytes", out.len());
    // A window cut at both ends, and no line of the report wider than the window and its marks.
    assert!(
        out.lines()
            .any(|line| line.starts_with("3 | … ") && line.ends_with(" …")),
        "{}",
        &out[..out.len().min(2_000)]
    );
    assert!(
        out.lines().all(|line| line.chars().count() <= 130),
        "a line is wider than the window"
    );
}

/// 120 warnings, one for each unknown entry under `ext:`, and after them one error. The limit
/// of 100 diagnostics kept the first hundred by their place and hid the error, so `validate`
/// said "0 errors" and succeeded on a document that cannot be compiled.
#[test]
fn validate_fails_on_an_error_that_comes_after_more_than_the_limit_of_warnings() {
    let mut text = String::from(
        "lcl: 1.0\ndocument:\n  id: hidden\n  title: An error past the limit\n  language: en\n\nmodel:\n  entities:\n    - {id: draft, title: Draft}\n\next:\n",
    );
    for entry in 0..120 {
        text.extend(["  plugin-", &entry.to_string(), ": {}\n"]);
    }
    text.push_str("\nstories:\n  - id: main\n    scenes:\n      - id: one\n        actions:\n          - {reveal: nothing-named-this}\n");
    let file = scratch("hidden-error", text.as_bytes());
    let output = run(&["validate", &file]);
    let out = stdout(&output);
    assert_eq!(output.status.code(), Some(1), "{out}");
    assert!(
        out.ends_with("Checked 1 file: 1 error, 99 warnings, 1 info.\n"),
        "{out}"
    );
}

impl Served {
    /// The status line and the body of a request with headers and a body.
    fn send(&self, method: &str, path: &str, headers: &[Header], body: &[u8]) -> (String, String) {
        use std::fmt::Write as _;
        use std::io::{Read as _, Write as _};
        let mut stream = std::net::TcpStream::connect(("127.0.0.1", self.port)).unwrap();
        let mut head = format!("{method} {path} HTTP/1.1\r\nConnection: close\r\n");
        if !headers.iter().any(|(name, _)| *name == "Host") {
            let _ = write!(head, "Host: {}\r\n", self.host());
        }
        for (name, value) in headers {
            let _ = write!(head, "{name}: {value}\r\n");
        }
        if !headers.iter().any(|(name, _)| *name == "Content-Length") {
            let _ = write!(head, "Content-Length: {}\r\n", body.len());
        }
        head.push_str("\r\n");
        stream.write_all(head.as_bytes()).unwrap();
        let _ = stream.write_all(body);
        // Read as bytes: a chunk boundary of a long reply can fall inside a character.
        let mut bytes = Vec::new();
        stream.read_to_end(&mut bytes).unwrap();
        let response = String::from_utf8_lossy(&bytes);
        let (head, body) = response.split_once("\r\n\r\n").unwrap();
        (head.lines().next().unwrap().to_owned(), body.to_owned())
    }

    fn api(&self, path: &str) -> String {
        format!("/{}/api/documents/{path}", self.token)
    }

    fn origin(&self) -> String {
        format!("http://{}", self.host())
    }
}

/// A header of a request: its name and its value.
type Header<'a> = (&'a str, &'a str);

/// The headers a studio served by `serve` sends with a save.
fn studio_headers<'a>(origin: &'a str, digest: &'a str) -> Vec<Header<'a>> {
    vec![
        ("Origin", origin),
        ("X-Lonely-Chart", "1"),
        ("Content-Type", "application/json"),
        ("If-Match", digest),
    ]
}

/// The same headers without one, or with one in place of the same name.
fn changed<'a>(headers: &[Header<'a>], name: &'a str, value: Option<&'a str>) -> Vec<Header<'a>> {
    let mut kept: Vec<Header<'a>> = headers
        .iter()
        .copied()
        .filter(|(header, _)| *header != name)
        .collect();
    if let Some(value) = value {
        kept.push((name, value));
    }
    kept
}

fn json_text(text: &str) -> Vec<u8> {
    serde_json::to_vec(&serde_json::json!({ "text": text })).unwrap()
}

/// A folder of the test's own holding fixture 2 as `document.lcl`, a file outside that a link
/// leads to, a file that is not a document, a link to a file and a link to a folder.
fn writable_folder(name: &str) -> (PathBuf, Vec<u8>) {
    let fixture =
        std::fs::read(root().join("tests/fixtures/valid/02-comments-and-layout/document.lcl"))
            .unwrap();
    let file = scratch(name, &fixture);
    let folder = Path::new(&file).parent().unwrap().to_path_buf();
    let outside = folder.join("outside.txt");
    std::fs::write(&outside, "kept").unwrap();
    std::fs::write(folder.join("notes.txt"), "not a document").unwrap();
    for (link, to) in [
        ("linked.lcl", outside),
        ("linked-folder", std::env::temp_dir()),
    ] {
        let _ = std::fs::remove_file(folder.join(link));
        std::os::unix::fs::symlink(&to, folder.join(link)).unwrap();
    }
    let _ = std::fs::remove_file(folder.join("new.lcl"));
    (folder, fixture)
}

/// The digest `serve` gives for the document now.
fn digest_of(served: &Served, path: &str) -> String {
    let (status, body) = served.send("GET", &served.api(path), &[("X-Lonely-Chart", "1")], b"");
    assert_eq!(status, "HTTP/1.1 200 OK", "{body}");
    serde_json::from_str::<serde_json::Value>(&body).unwrap()["digest"]
        .as_str()
        .unwrap()
        .to_owned()
}

#[test]
fn serve_serves_the_studio_it_carries() {
    let served = Served::start(root().join("examples/golden").to_str().unwrap());
    let studio = format!("/{}/studio/", served.token);
    let (status, page) = served.send(
        "GET",
        &format!("{studio}?path=osi-model/document.lcl"),
        &[],
        b"",
    );
    assert_eq!(status, "HTTP/1.1 200 OK", "{page}");
    assert!(
        page.contains("<title>lonely-chart studio</title>"),
        "{page}"
    );
    assert!(page.contains("src=\"./studio.js\""), "{page}");
    for file in ["studio.js", "studio.css", "worker.js"] {
        let (status, body) = served.send("GET", &format!("{studio}{file}"), &[], b"");
        assert_eq!(status, "HTTP/1.1 200 OK", "{file}");
        // A large file comes in chunks, so the notice is looked for in the body.
        assert!(
            file == "studio.css" || body.contains("/*!\nlonely-chart (MIT)"),
            "{file}"
        );
    }
    let (status, _) = served.send("GET", &format!("{studio}missing.js"), &[], b"");
    assert_eq!(status, "HTTP/1.1 404 Not Found");
}

#[test]
fn serve_saves_a_document_byte_for_byte() {
    let (folder, fixture) = writable_folder("serve-save");
    let file = folder.join("document.lcl");
    let served = Served::start(folder.to_str().unwrap());
    let origin = served.origin();
    let (status, body) = served.send(
        "GET",
        &served.api("document.lcl"),
        &[("X-Lonely-Chart", "1")],
        b"",
    );
    assert_eq!(status, "HTTP/1.1 200 OK", "{body}");
    let read: serde_json::Value = serde_json::from_str(&body).unwrap();
    assert_eq!(
        read["text"].as_str().unwrap().as_bytes(),
        fixture.as_slice()
    );
    let digest = read["digest"].as_str().unwrap().to_owned();
    // The files of the folder the document may name, without the links.
    let files: Vec<&str> = read["files"]
        .as_array()
        .unwrap()
        .iter()
        .map(|file| file.as_str().unwrap())
        .collect();
    for file in ["document.lcl", "notes.txt", "outside.txt"] {
        assert!(files.contains(&file), "{files:?}");
    }
    assert!(
        !files.iter().any(|file| file.starts_with("linked")),
        "{files:?}"
    );

    // Saved unchanged: the bytes on disk are the bytes of the fixture, comments and all.
    let text = String::from_utf8(fixture.clone()).unwrap();
    let (status, body) = served.send(
        "PUT",
        &served.api("document.lcl"),
        &studio_headers(&origin, &digest),
        &json_text(&text),
    );
    assert_eq!(status, "HTTP/1.1 200 OK", "{body}");
    assert_eq!(std::fs::read(&file).unwrap(), fixture);
    assert_eq!(
        serde_json::from_str::<serde_json::Value>(&body).unwrap()["digest"],
        digest.as_str()
    );

    // An edit is written, and the digest changes.
    let edited = format!("{text}# Edited in the studio.\n");
    let (status, body) = served.send(
        "PUT",
        &served.api("document.lcl"),
        &studio_headers(&origin, &digest),
        &json_text(&edited),
    );
    assert_eq!(status, "HTTP/1.1 200 OK", "{body}");
    assert_eq!(std::fs::read_to_string(&file).unwrap(), edited);
    let fresh = digest_of(&served, "document.lcl");
    assert_ne!(fresh, digest);

    // Asking with the digest it has gives nothing new, as the studio's polling does.
    let (status, _) = served.send(
        "GET",
        &served.api("document.lcl"),
        &[("X-Lonely-Chart", "1"), ("If-None-Match", &fresh)],
        b"",
    );
    assert_eq!(status, "HTTP/1.1 304 Not Modified");
    let left: Vec<_> = std::fs::read_dir(&folder)
        .unwrap()
        .flatten()
        .filter(|entry| entry.file_name().to_string_lossy().ends_with(".tmp"))
        .collect();
    assert!(left.is_empty(), "no temporary file is left: {left:?}");
}

/// A document with a Mermaid view, fixture 82, read the way the studio reads it: the read
/// gives the text of the Mermaid file under `texts`, so the compiler in the browser draws the
/// view, and its `version` changes when only the Mermaid file changes, so the polling sees it.
#[test]
fn serve_gives_the_texts_a_document_reads_and_follows_them() {
    let fixture = root().join("tests/fixtures/valid/82-mermaid-flowchart-and-canvas");
    let document = std::fs::read(fixture.join("document.lcl.xml")).unwrap();
    let mermaid = std::fs::read_to_string(fixture.join("diagrams/order.mmd")).unwrap();
    let file = scratch("serve-texts", &document);
    let folder = Path::new(&file).parent().unwrap().to_path_buf();
    std::fs::create_dir_all(folder.join("diagrams")).unwrap();
    std::fs::write(folder.join("diagrams/order.mmd"), &mermaid).unwrap();
    std::fs::write(
        folder.join("diagrams/unused.mmd"),
        "flowchart TD\n  a --> b\n",
    )
    .unwrap();
    let served = Served::start(folder.to_str().unwrap());
    let read = |headers: &[Header]| {
        let (status, body) = served.send("GET", &served.api("document.lcl.xml"), headers, b"");
        (status, body)
    };

    let (status, body) = read(&[("X-Lonely-Chart", "1")]);
    assert_eq!(status, "HTTP/1.1 200 OK", "{body}");
    let first: serde_json::Value = serde_json::from_str(&body).unwrap();
    // Only the file a view reads, not every Mermaid file of the folder.
    assert_eq!(
        first["texts"],
        serde_json::json!({ "diagrams/order.mmd": mermaid }),
        "{body}"
    );
    let version = first["version"].as_str().unwrap().to_owned();
    assert_ne!(version, first["digest"].as_str().unwrap());
    let (status, _) = read(&[("X-Lonely-Chart", "1"), ("If-None-Match", &version)]);
    assert_eq!(status, "HTTP/1.1 304 Not Modified");

    // A change of the Mermaid file alone is a new version, with the document's digest kept,
    // so a save still names the digest of the document's own bytes.
    std::fs::write(
        folder.join("diagrams/order.mmd"),
        format!("{mermaid}  %% Changed.\n"),
    )
    .unwrap();
    let (status, body) = read(&[("X-Lonely-Chart", "1"), ("If-None-Match", &version)]);
    assert_eq!(status, "HTTP/1.1 200 OK", "{body}");
    let second: serde_json::Value = serde_json::from_str(&body).unwrap();
    assert_eq!(second["digest"], first["digest"]);
    assert_ne!(second["version"], first["version"]);
    assert!(
        second["texts"]["diagrams/order.mmd"]
            .as_str()
            .unwrap()
            .ends_with("%% Changed.\n")
    );

    // A document that reads no file has no texts, and its version is its digest.
    let (folder, _) = writable_folder("serve-no-texts");
    let plain = Served::start(folder.to_str().unwrap());
    let (status, body) = plain.send(
        "GET",
        &plain.api("document.lcl"),
        &[("X-Lonely-Chart", "1")],
        b"",
    );
    assert_eq!(status, "HTTP/1.1 200 OK", "{body}");
    let read: serde_json::Value = serde_json::from_str(&body).unwrap();
    assert_eq!(read["texts"], serde_json::json!({}));
    assert_eq!(read["version"], read["digest"]);
}

/// A write that `serve` refuses, with the status it answers.
struct Refusal<'a> {
    what: &'a str,
    path: String,
    headers: Vec<Header<'a>>,
    body: &'a [u8],
    expected: &'a str,
}

fn case<'a>(
    what: &'a str,
    path: &str,
    headers: &[Header<'a>],
    body: &'a [u8],
    expected: &'a str,
) -> Refusal<'a> {
    Refusal {
        what,
        path: path.to_owned(),
        headers: headers.to_vec(),
        body,
        expected,
    }
}

/// What every refusal test starts from: a server of fixture 2, the headers of a good save,
/// those of a creation, and a body.
struct Refusing {
    folder: PathBuf,
    fixture: Vec<u8>,
    served: Served,
    origin: String,
    digest: String,
}

impl Refusing {
    fn start(name: &str) -> Self {
        let (folder, fixture) = writable_folder(name);
        let served = Served::start(folder.to_str().unwrap());
        let origin = served.origin();
        let digest = digest_of(&served, "document.lcl");
        Refusing {
            folder,
            fixture,
            served,
            origin,
            digest,
        }
    }

    /// Send each refusal, then check the files did not change.
    fn check(&self, refusals: &[Refusal]) {
        for refusal in refusals {
            let (status, answer) =
                self.served
                    .send("PUT", &refusal.path, &refusal.headers, refusal.body);
            assert_eq!(
                status,
                format!("HTTP/1.1 {}", refusal.expected),
                "{}: {answer}",
                refusal.what
            );
            assert!(!answer.is_empty(), "{} says why", refusal.what);
        }
        assert_eq!(
            std::fs::read(self.folder.join("document.lcl")).unwrap(),
            self.fixture
        );
        assert_eq!(
            std::fs::read_to_string(self.folder.join("outside.txt")).unwrap(),
            "kept"
        );
    }
}

#[test]
fn serve_refuses_a_write_without_the_studios_request() {
    let refusing = Refusing::start("serve-refusals-request");
    let good = studio_headers(&refusing.origin, &refusing.digest);
    let body = json_text("lcl: 1.0\n");
    let document = refusing.served.api("document.lcl");
    refusing.check(&[
        case(
            "a wrong token",
            "/0123456789abcdef0123456789abcdef/api/documents/document.lcl",
            &good,
            &body,
            "404 Not Found",
        ),
        case(
            "another host",
            &document,
            &changed(&good, "Host", Some("evil.example")),
            &body,
            "421 Misdirected Request",
        ),
        case(
            "another origin",
            &document,
            &changed(&good, "Origin", Some("http://evil.example")),
            &body,
            "403 Forbidden",
        ),
        case(
            "no origin",
            &document,
            &changed(&good, "Origin", None),
            &body,
            "403 Forbidden",
        ),
        case(
            "no header of the studio",
            &document,
            &changed(&good, "X-Lonely-Chart", None),
            &body,
            "403 Forbidden",
        ),
        case(
            "a body that is not JSON",
            &document,
            &changed(&good, "Content-Type", Some("text/plain")),
            &body,
            "403 Forbidden",
        ),
        case(
            "a stale digest",
            &document,
            &changed(&good, "If-Match", Some("9-0000000000000000")),
            &body,
            "412 Precondition Failed",
        ),
        case(
            "no digest",
            &document,
            &changed(&good, "If-Match", None),
            &body,
            "412 Precondition Failed",
        ),
    ]);
    let (status, _) = refusing.served.send(
        "OPTIONS",
        &document,
        &[("Origin", "http://evil.example")],
        b"",
    );
    assert_eq!(
        status, "HTTP/1.1 403 Forbidden",
        "a preflight, which never carries the studio's header, never succeeds"
    );
}

#[test]
fn serve_refuses_a_write_outside_the_documents_or_past_the_limit() {
    let refusing = Refusing::start("serve-refusals-path");
    let good = studio_headers(&refusing.origin, &refusing.digest);
    let create = changed(
        &changed(&good, "If-Match", None),
        "If-None-Match",
        Some("*"),
    );
    let body = json_text("lcl: 1.0\n");
    let large = (lcl::syntax::MAX_FILE_BYTES + 1).to_string();
    let mut oversized = changed(&good, "Content-Length", None);
    oversized.push(("Content-Length", large.as_str()));
    let api = |path: &str| refusing.served.api(path);
    refusing.check(&[
        case(
            "a climb out of the folder",
            &api("..%2foutside.lcl"),
            &create,
            &body,
            "404 Not Found",
        ),
        case(
            "a link to a file",
            &api("linked.lcl"),
            &good,
            &body,
            "404 Not Found",
        ),
        case(
            "a new file through a linked folder",
            &api("linked-folder/new.lcl"),
            &create,
            &body,
            "404 Not Found",
        ),
        case(
            "a file that is not a document",
            &api("notes.txt"),
            &good,
            &body,
            "404 Not Found",
        ),
        case(
            "a body past 8 MiB",
            &api("document.lcl"),
            &oversized,
            b"",
            "413 Payload Too Large",
        ),
        case(
            "a body without the text",
            &api("document.lcl"),
            &good,
            b"{\"txt\": 1}",
            "400 Bad Request",
        ),
    ]);
}

#[test]
fn serve_makes_a_new_document_only_where_none_is() {
    let (folder, _) = writable_folder("serve-create");
    let served = Served::start(folder.to_str().unwrap());
    let origin = served.origin();
    let create = changed(&studio_headers(&origin, ""), "If-Match", None)
        .into_iter()
        .chain([("If-None-Match", "*")])
        .collect::<Vec<_>>();
    let (status, body) = served.send(
        "PUT",
        &served.api("new.lcl"),
        &create,
        &json_text("lcl: 1.0\n"),
    );
    assert_eq!(status, "HTTP/1.1 201 Created", "{body}");
    assert_eq!(
        std::fs::read_to_string(folder.join("new.lcl")).unwrap(),
        "lcl: 1.0\n"
    );
    let (status, _) = served.send(
        "PUT",
        &served.api("new.lcl"),
        &create,
        &json_text("lcl: 1.0\n"),
    );
    assert_eq!(
        status, "HTTP/1.1 412 Precondition Failed",
        "a second creation would overwrite the first"
    );
    std::fs::remove_file(folder.join("new.lcl")).unwrap();
}

/// A copy of fixture 11, a story whose view is drawn from a Mermaid source, in a folder of the
/// test's own. Returns the path of its document.
fn mermaid_story(name: &str) -> PathBuf {
    let folder = Path::new(env!("CARGO_TARGET_TMPDIR")).join(name);
    let _ = std::fs::remove_dir_all(&folder);
    std::fs::create_dir_all(folder.join("diagrams")).unwrap();
    let fixture = root().join("tests/fixtures/valid/11-mermaid-view");
    for file in ["document.lcl.xml", "diagrams/payment.mmd"] {
        std::fs::copy(fixture.join(file), folder.join(file)).unwrap();
    }
    folder.join("document.lcl.xml")
}

#[test]
fn build_package_writes_a_bundle_that_validates_and_unpacks_on_another_machine() {
    let document = mermaid_story("bundle-round-trip");
    let folder = document.parent().unwrap().to_path_buf();
    let output = run(&["build", "--package", document.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));
    assert!(
        stdout(&output).ends_with("Built 1 plan and 1 bundle.\n"),
        "{}",
        stdout(&output)
    );
    let bundle = folder.join("document.lcpkg");
    let first = std::fs::read(&bundle).unwrap();
    // The same document and files give the same bytes.
    run(&["build", "--package", document.to_str().unwrap()]);
    assert_eq!(std::fs::read(&bundle).unwrap(), first);

    let output = run(&["validate", bundle.to_str().unwrap()]);
    assert_eq!(stdout(&output), "Checked 1 file: no problems.\n");

    // Another machine: the bundle alone, unpacked into a new folder.
    let elsewhere = Path::new(env!("CARGO_TARGET_TMPDIR")).join("bundle-elsewhere");
    let _ = std::fs::remove_dir_all(&elsewhere);
    std::fs::create_dir_all(&elsewhere).unwrap();
    std::fs::copy(&bundle, elsewhere.join("story.lcpkg")).unwrap();
    let copy = elsewhere.join("copy");
    let output = run(&[
        "unpack",
        elsewhere.join("story.lcpkg").to_str().unwrap(),
        copy.to_str().unwrap(),
    ]);
    assert_eq!(output.status.code(), Some(0), "{}", stderr(&output));
    assert!(stdout(&output).contains("Checked 1 bundle: no problems. Unpacked 2 files into"));
    for file in ["document.lcl.xml", "diagrams/payment.mmd"] {
        assert_eq!(
            std::fs::read(copy.join(file)).unwrap(),
            std::fs::read(folder.join(file)).unwrap(),
            "{file}"
        );
    }
    assert!(
        !copy.join("manifest.yaml").exists(),
        "the manifest is written again by build --package"
    );
    let output = run(&["validate", copy.to_str().unwrap()]);
    assert_eq!(stdout(&output), "Checked 1 file: no problems.\n");

    // A plan from the bundle itself, beside it.
    let output = run(&["build", elsewhere.join("story.lcpkg").to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));
    assert!(elsewhere.join("story.plan.json").is_file());
}

#[test]
fn a_document_in_xml_goes_through_a_bundle_and_unpacks_under_its_xml_name() {
    let source = std::fs::read(root().join("examples/golden/osi-model/document.lcl.xml"))
        .expect("the golden presentation reads");
    let file = scratch("bundle-xml", &source);
    let folder = Path::new(&file).parent().unwrap().to_path_buf();
    let _ = std::fs::remove_file(folder.join("document.lcpkg"));
    let output = run(&["build", "--package", &file]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));
    let bundle = folder.join("document.lcpkg");
    let output = run(&["validate", bundle.to_str().unwrap()]);
    assert_eq!(stdout(&output), "Checked 1 file: no problems.\n");
    // The bundle keeps the document under the name of its spelling, and unpacks it as it
    // was, byte for byte (decision record 43).
    let read = lcl_package::read(&std::fs::read(&bundle).unwrap())
        .bundle
        .expect("a bundle");
    assert_eq!(read.document_name(), "document.lcl.xml");
    let copy = folder.join("unpacked");
    let _ = std::fs::remove_dir_all(&copy);
    let output = run(&["unpack", bundle.to_str().unwrap(), copy.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stderr(&output));
    assert_eq!(
        std::fs::read(copy.join("document.lcl.xml")).unwrap(),
        source
    );
    assert!(!copy.join("document.lcl").exists());
    let output = run(&["validate", copy.to_str().unwrap()]);
    assert_eq!(stdout(&output), "Checked 1 file: no problems.\n");
}

#[test]
fn unpack_writes_into_nothing_that_exists() {
    let document = mermaid_story("bundle-unpack-exists");
    let folder = document.parent().unwrap().to_path_buf();
    run(&["build", "--package", document.to_str().unwrap()]);
    let target = folder.join("taken");
    std::fs::create_dir_all(&target).unwrap();
    let output = run(&[
        "unpack",
        folder.join("document.lcpkg").to_str().unwrap(),
        target.to_str().unwrap(),
    ]);
    assert_eq!(output.status.code(), Some(2));
    assert!(
        stderr(&output).contains("exists. Give the name of a new folder"),
        "{}",
        stderr(&output)
    );
    assert_eq!(
        std::fs::read_dir(&target).unwrap().count(),
        0,
        "nothing was written into it"
    );
}

#[test]
fn a_changed_bundle_is_refused_and_nothing_is_unpacked() {
    let document = mermaid_story("bundle-changed");
    let folder = document.parent().unwrap().to_path_buf();
    run(&["build", "--package", document.to_str().unwrap()]);
    let bundle = folder.join("document.lcpkg");
    let mut bytes = std::fs::read(&bundle).unwrap();
    // A byte of the stored manifest, near its start.
    bytes[60] ^= 1;
    let changed = folder.join("changed.lcpkg");
    std::fs::write(&changed, &bytes).unwrap();
    let output = run(&["validate", changed.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(1));
    assert!(
        stdout(&output).contains("error[LCL-R020]"),
        "{}",
        stdout(&output)
    );
    let target = folder.join("never");
    let output = run(&[
        "unpack",
        changed.to_str().unwrap(),
        target.to_str().unwrap(),
    ]);
    assert_eq!(output.status.code(), Some(1));
    assert!(
        stdout(&output).ends_with("Unpacked nothing.\n"),
        "{}",
        stdout(&output)
    );
    assert!(!target.exists());
}

#[test]
fn build_package_refuses_a_source_that_is_a_symbolic_link() {
    let document = mermaid_story("bundle-link");
    let folder = document.parent().unwrap().to_path_buf();
    let outside = Path::new(env!("CARGO_TARGET_TMPDIR")).join("bundle-link-secret.mmd");
    std::fs::write(&outside, "flowchart LR\n  secret --> out\n").unwrap();
    let source = folder.join("diagrams/payment.mmd");
    std::fs::remove_file(&source).unwrap();
    std::os::unix::fs::symlink(&outside, &source).unwrap();
    // The compiler reads the Mermaid file before the bundle is packed, and follows no link.
    let output = run(&["build", "--package", document.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(1));
    assert!(
        stdout(&output).contains("error[LCL-R033]"),
        "{}",
        stdout(&output)
    );
    assert!(
        stdout(&output).contains("is a symbolic link"),
        "{}",
        stdout(&output)
    );
    assert!(!folder.join("document.lcpkg").exists());
}

#[test]
fn build_package_refuses_an_image_that_is_a_symbolic_link() {
    // The compiler does not read an image, so the writer of the bundle is the one that
    // refuses its link.
    let folder = Path::new(env!("CARGO_TARGET_TMPDIR")).join("bundle-image-link");
    let _ = std::fs::remove_dir_all(&folder);
    std::fs::create_dir_all(folder.join("screens")).unwrap();
    let outside = Path::new(env!("CARGO_TARGET_TMPDIR")).join("bundle-image-secret.png");
    std::fs::write(&outside, b"not an image").unwrap();
    std::os::unix::fs::symlink(&outside, folder.join("screens/login.png")).unwrap();
    let document = folder.join("document.lcl");
    std::fs::write(
        &document,
        "lcl: 1.0\ndocument: {id: screens, title: Screens, language: en}\n\nviews:\n  - id: login\n    kind: image\n    source: screens/login.png\n",
    )
    .unwrap();
    let output = run(&["build", "--package", document.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(1));
    assert!(
        stdout(&output).contains("error[LCL-R032]"),
        "{}",
        stdout(&output)
    );
    assert!(
        stdout(&output).contains("is a symbolic link"),
        "{}",
        stdout(&output)
    );
    assert!(!folder.join("document.lcpkg").exists());
}

#[test]
fn commands_that_work_on_documents_refuse_a_bundle() {
    for command in ["fmt", "serve"] {
        let output = run(&[command, "story.lcpkg"]);
        assert_eq!(output.status.code(), Some(2), "{command}");
        assert!(
            stderr(&output).contains("lonely-chart unpack"),
            "{command}: {}",
            stderr(&output)
        );
    }
    let output = run(&["build", "--package", "story.lcpkg"]);
    assert_eq!(output.status.code(), Some(2));
    assert!(stderr(&output).contains("is a bundle already"));
}

/// Copy a folder of the fixtures into a new folder of the tests, without its expected
/// diagnostics.
fn copy_fixture(fixture: &str, name: &str) -> PathBuf {
    fn copy(from: &Path, to: &Path) {
        std::fs::create_dir_all(to).unwrap();
        for entry in std::fs::read_dir(from).unwrap() {
            let entry = entry.unwrap();
            let target = to.join(entry.file_name());
            if entry.file_type().unwrap().is_dir() {
                copy(&entry.path(), &target);
            } else if entry.file_name() != "expected.json" {
                std::fs::copy(entry.path(), target).unwrap();
            }
        }
    }
    let folder = Path::new(env!("CARGO_TARGET_TMPDIR")).join(name);
    let _ = std::fs::remove_dir_all(&folder);
    copy(&root().join("tests/fixtures").join(fixture), &folder);
    folder
}

#[test]
fn a_library_of_xml_packs_and_unpacks_under_its_xml_name() {
    let first = copy_fixture("valid/105-own-library-in-xml", "own-library-xml-first");
    let library = first.join("libraries/acme/billing/library.lcl.xml");
    let output = run(&["build", "--package", library.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));
    let bundle = first.join("libraries/acme/billing/library.lcpkg");
    let read = lcl_package::read(&std::fs::read(&bundle).unwrap())
        .bundle
        .expect("a bundle");
    assert_eq!(read.document_name(), "library.lcl.xml");

    let second = Path::new(env!("CARGO_TARGET_TMPDIR")).join("own-library-xml-second");
    let _ = std::fs::remove_dir_all(&second);
    std::fs::create_dir_all(&second).unwrap();
    std::fs::copy(
        first.join("document.lcl.xml"),
        second.join("document.lcl.xml"),
    )
    .unwrap();
    let output = run(&["unpack", bundle.to_str().unwrap(), second.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stderr(&output));
    assert_eq!(
        std::fs::read(second.join("libraries/acme/billing/library.lcl.xml")).unwrap(),
        std::fs::read(&library).unwrap()
    );
    assert!(!second.join("libraries/acme/billing/library.lcl").exists());
    let output = run(&["validate", second.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));

    // The story's bundle carries the library in its spelling.
    let output = run(&[
        "build",
        "--package",
        second.join("document.lcl.xml").to_str().unwrap(),
    ]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));
    let story = lcl_package::read(&std::fs::read(second.join("document.lcpkg")).unwrap())
        .bundle
        .expect("a bundle");
    let held: Vec<&str> = story.files().map(|(path, _)| path).collect();
    assert_eq!(
        held,
        ["document.lcl.xml", "libraries/acme/billing/library.lcl.xml"]
    );
}

#[test]
fn a_library_of_the_authors_own_packs_unpacks_into_a_story_and_travels_with_it() {
    let first = copy_fixture("valid/92-own-library", "own-library-first");
    let library = first.join("libraries/acme/billing/library.lcl");
    let output = run(&["build", "--package", library.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));
    let bundle = first.join("libraries/acme/billing/library.lcpkg");
    assert!(bundle.is_file());

    // A second story imports the library, which its folder does not hold yet.
    let second = Path::new(env!("CARGO_TARGET_TMPDIR")).join("own-library-second");
    let _ = std::fs::remove_dir_all(&second);
    std::fs::create_dir_all(&second).unwrap();
    std::fs::copy(
        first.join("document.lcl.xml"),
        second.join("document.lcl.xml"),
    )
    .unwrap();
    let output = run(&["validate", second.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(1));
    assert!(stdout(&output).contains("error[LCL-R005]: There is no library `acme/billing`"));

    let output = run(&["unpack", bundle.to_str().unwrap(), second.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stderr(&output));
    assert!(stdout(&output).contains("Unpacked the library `acme/billing` into"));
    assert_eq!(
        std::fs::read(second.join("libraries/acme/billing/library.lcl")).unwrap(),
        std::fs::read(&library).unwrap()
    );
    let output = run(&["validate", second.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));

    // A second unpack replaces nothing.
    let output = run(&["unpack", bundle.to_str().unwrap(), second.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(2));
    assert!(stderr(&output).contains("holds the library `acme/billing` already"));

    // The library has no story to build.
    let output = run(&["build", bundle.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(2));
    assert!(stderr(&output).contains("holds no story to build"));
    let output = run(&["validate", bundle.to_str().unwrap()]);
    assert_eq!(stdout(&output), "Checked 1 file: no problems.\n");

    // The story's bundle carries the library to another machine.
    let document = second.join("document.lcl.xml");
    let output = run(&["build", "--package", document.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));
    let elsewhere = Path::new(env!("CARGO_TARGET_TMPDIR")).join("own-library-elsewhere");
    let _ = std::fs::remove_dir_all(&elsewhere);
    let output = run(&[
        "unpack",
        second.join("document.lcpkg").to_str().unwrap(),
        elsewhere.to_str().unwrap(),
    ]);
    assert!(
        stdout(&output).contains("Unpacked 2 files into"),
        "{}",
        stdout(&output)
    );
    let output = run(&["validate", elsewhere.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));
}

#[test]
fn a_generated_layer_is_checked_has_no_plan_and_travels_in_the_bundle_of_its_story() {
    let story = copy_fixture("valid/46-generated-layer", "generated-layer");
    let output = run(&["build", "--package", story.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));
    assert!(
        stdout(&output).ends_with("Checked 2 files: no problems. Built 1 plan and 1 bundle.\n"),
        "{}",
        stdout(&output)
    );
    // The layer is played through the author's document: it has no plan or bundle of its own.
    assert!(!story.join("generated/payment-platform.plan.json").exists());
    assert!(!story.join("generated/payment-platform.lcpkg").exists());
    let plan = std::fs::read_to_string(story.join("document.plan.json")).unwrap();
    assert!(
        plan.contains("\"title\": \"Capture the payment\""),
        "{plan}"
    );

    // The bundle carries the layer to another machine.
    let elsewhere = Path::new(env!("CARGO_TARGET_TMPDIR")).join("generated-layer-elsewhere");
    let _ = std::fs::remove_dir_all(&elsewhere);
    let output = run(&[
        "unpack",
        story.join("document.lcpkg").to_str().unwrap(),
        elsewhere.to_str().unwrap(),
    ]);
    assert!(
        stdout(&output).contains("Unpacked 2 files into"),
        "{}",
        stdout(&output)
    );
    assert!(
        elsewhere
            .join("generated/payment-platform.lcl.xml")
            .is_file()
    );
    let output = run(&["validate", elsewhere.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));

    // Without its layer, the document reports where it looked.
    std::fs::remove_file(elsewhere.join("generated/payment-platform.lcl.xml")).unwrap();
    let output = run(&[
        "validate",
        elsewhere.join("document.lcl.xml").to_str().unwrap(),
    ]);
    assert_eq!(output.status.code(), Some(1));
    assert!(
        stdout(&output).contains("error[LCL-R047]"),
        "{}",
        stdout(&output)
    );
}

#[test]
fn validate_checks_a_library_of_the_authors_own_as_a_library() {
    let folder = copy_fixture(
        "invalid/94-own-library-with-a-problem",
        "own-library-problem",
    );
    let library = folder.join("libraries/acme/billing/library.lcl");
    let output = run(&["validate", library.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(1));
    let shown = stdout(&output);
    assert_eq!(shown.matches("error[LCL-R044]").count(), 2, "{shown}");
    assert!(shown.contains("this one holds `model`"));
}

#[test]
fn a_library_is_a_library_from_any_folder_and_has_no_plan() {
    let story = copy_fixture("valid/92-own-library", "own-library-any-folder");
    let library = story.join("libraries/acme/billing");
    // Run from the library's own folder, with the file named alone.
    let output = Command::new(env!("CARGO_BIN_EXE_lonely-chart"))
        .args(["build", "--package", "library.lcl"])
        .current_dir(&library)
        .output()
        .expect("the binary runs");
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));
    assert_eq!(
        stdout(&output),
        "Wrote `library.lcpkg`.\nChecked 1 file: no problems. Built 0 plans and 1 bundle.\n"
    );
    assert!(!library.join("library.plan.json").exists());
    let bytes = std::fs::read(library.join("library.lcpkg")).unwrap();
    let bundle = lcl_package::read(&bytes).bundle.expect("a bundle");
    assert_eq!(
        bundle.library(),
        Some("acme/billing"),
        "the bundle of a library, not of a story"
    );

    // A folder: the story has a plan and a bundle, the library a bundle only.
    std::fs::remove_file(library.join("library.lcpkg")).unwrap();
    let output = run(&["build", "--package", story.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));
    assert!(
        stdout(&output).ends_with("Checked 2 files: no problems. Built 1 plan and 2 bundles.\n")
    );
    assert!(library.join("library.lcpkg").is_file());
    assert!(!library.join("library.plan.json").exists());
}

#[test]
fn unpack_checks_a_library_before_it_writes_it() {
    let folder = copy_fixture(
        "invalid/94-own-library-with-a-problem",
        "own-library-bad-bundle",
    );
    let library =
        std::fs::read_to_string(folder.join("libraries/acme/billing/library.lcl")).unwrap();
    let bundle = folder.join("bad.lcpkg");
    std::fs::write(
        &bundle,
        lcl_package::write_library("acme/billing", &library, "lonely-chart 0.0.0").unwrap(),
    )
    .unwrap();
    let story = Path::new(env!("CARGO_TARGET_TMPDIR")).join("own-library-bad-story");
    let _ = std::fs::remove_dir_all(&story);
    std::fs::create_dir_all(&story).unwrap();
    let output = run(&["unpack", bundle.to_str().unwrap(), story.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(1), "{}", stderr(&output));
    assert!(stdout(&output).contains("error[LCL-R044]"));
    assert!(stdout(&output).ends_with("Unpacked nothing.\n"));
    assert!(!story.join("libraries").exists(), "nothing was written");
}

#[test]
fn discover_writes_the_document_of_the_sample_and_never_overwrites_it() {
    let out = Path::new(env!("CARGO_TARGET_TMPDIR")).join("discovered.lcl.xml");
    let _ = std::fs::remove_file(&out);
    let inventory = out.with_file_name("payment-platform.inventory.json");
    let facts = out.with_file_name("facts/payment-platform.json");
    let _ = std::fs::remove_dir_all(facts.parent().unwrap());
    let out_text = out.to_string_lossy().into_owned();
    let facts_text = facts.to_string_lossy().into_owned();
    let flows = out.with_file_name("facts/payment-platform.flows.json");
    let flows_text = flows.to_string_lossy().into_owned();
    let arguments = [
        "discover",
        "examples/repositories/payment-platform",
        "--revision",
        "076d833c88aebe2da6ed245dddd7b36daf2badcd",
        "--url",
        "https://github.com/ortisun/lonely-chart",
        "--out",
        &out_text,
        "--facts",
        &facts_text,
        "--flows",
        &flows_text,
    ];
    let output = run(&arguments);
    assert!(output.status.success(), "{}", stdout(&output));
    assert_eq!(
        stdout(&output),
        format!(
            "Read 14 of 15 files and 620 of 620 lines of source; not read: 1 with no analyzer.\nRead 11 files of `payment-platform` at 076d833. Wrote `{out_text}`: 29 entities, 28 relations and 37 records of evidence, each `unverified` or `documented` until a person or a test checks it. 6 tests call no exported function and are left out.\nWrote 8 files of Mermaid the views draw to `{}`.\nWrote the inventory of every file to `{}`.\nWrote the facts the analyzers read to `{}`.\nWrote the flows the tracer followed to `{}`.\n",
            out.with_file_name("generated/payment-platform").display(),
            inventory.display(),
            facts.display(),
            flows.display()
        )
    );
    let listed: serde_json::Value =
        serde_json::from_str(&std::fs::read_to_string(&inventory).unwrap()).unwrap();
    assert_eq!(listed["coverage"]["files"]["total"], 15);
    let read = std::fs::read_to_string(&facts).unwrap();
    let kept_facts = std::fs::read_to_string(
        root().join("crates/lcl-discover/tests/payment-platform/facts.json"),
    )
    .unwrap();
    assert_eq!(read, kept_facts);
    let traced = std::fs::read_to_string(&flows).unwrap();
    let kept_flows = std::fs::read_to_string(
        root().join("crates/lcl-discover/tests/payment-platform/flows.json"),
    )
    .unwrap();
    assert_eq!(traced, kept_flows);
    let written = std::fs::read_to_string(&out).unwrap();
    let kept = std::fs::read_to_string(
        root().join("crates/lcl-discover/tests/payment-platform/document.lcl.xml"),
    )
    .unwrap();
    assert_eq!(written, kept);
    let again = run(&arguments);
    assert_eq!(again.status.code(), Some(2));
    assert_eq!(
        stderr(&again),
        format!(
            "error: `{out_text}` exists, and discovery never overwrites a file. Remove it, give another with `--out`, or replace a generated layer with `--regenerate`.\n"
        )
    );
}

#[test]
fn discover_makes_the_folder_of_a_generated_layer_that_a_document_reads() {
    let story = Path::new(env!("CARGO_TARGET_TMPDIR")).join("discovered-layer");
    let _ = std::fs::remove_dir_all(&story);
    std::fs::create_dir_all(&story).unwrap();
    let layer = story.join("generated/payment-platform.lcl");
    let output = run(&[
        "discover",
        "examples/repositories/payment-platform",
        "--revision",
        "076d833c88aebe2da6ed245dddd7b36daf2badcd",
        "--id",
        "payment-platform",
        "--out",
        layer.to_str().unwrap(),
    ]);
    assert!(output.status.success(), "{}", stderr(&output));
    // A layer named `.lcl` is written in YAML, the spelling its name gives.
    assert!(
        std::fs::read_to_string(&layer)
            .unwrap()
            .starts_with("lcl: 1.0\n")
    );
    std::fs::write(
        story.join("document.lcl"),
        "lcl: 1.0\ndocument: {id: lifecycle, title: Lifecycle}\ngenerated:\n  - repository: payment-platform\noverrides:\n  model:\n    entities:\n      - {id: capture-payment, title: Capture the payment}\n",
    )
    .unwrap();
    let output = run(&["build", story.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));
    let plan = std::fs::read_to_string(story.join("document.plan.json")).unwrap();
    assert!(plan.contains("\"title\": \"Capture the payment\""));
}

#[test]
fn discover_regenerates_a_layer_and_keeps_what_the_authors_document_names() {
    let story = Path::new(env!("CARGO_TARGET_TMPDIR")).join("regenerated-layer");
    let _ = std::fs::remove_dir_all(&story);
    std::fs::create_dir_all(&story).unwrap();
    let layer = story.join("generated/payment-platform.lcl.xml");
    let layer_text = layer.to_str().unwrap();
    let first = run(&[
        "discover",
        "examples/repositories/payment-platform",
        "--revision",
        "076d833c88aebe2da6ed245dddd7b36daf2badcd",
        "--id",
        "payment-platform",
        "--out",
        layer_text,
    ]);
    assert!(first.status.success(), "{}", stderr(&first));
    std::fs::write(
        story.join("document.lcl"),
        "lcl: 1.0\ndocument: {id: lifecycle, title: Lifecycle}\ngenerated:\n  - repository: payment-platform\noverrides:\n  model:\n    entities:\n      - {id: capture-payment, title: Capture the payment}\n",
    )
    .unwrap();

    // A copy of the sample where `capturePayment` is renamed.
    let copy = Path::new(env!("CARGO_TARGET_TMPDIR")).join("regenerated-sample");
    let _ = std::fs::remove_dir_all(&copy);
    let sample = root().join("examples/repositories/payment-platform");
    for path in ["openapi.json", "src", "test"] {
        copy_tree(&sample.join(path), &copy.join(path));
    }
    for entry in walk(&copy) {
        let text = std::fs::read_to_string(&entry).unwrap();
        std::fs::write(&entry, text.replace("capturePayment", "captureFunds")).unwrap();
    }
    let arguments = [
        "discover",
        copy.to_str().unwrap(),
        "--revision",
        "2222222222222222222222222222222222222222",
        "--out",
        layer_text,
        "--regenerate",
    ];
    let output = run(&arguments);
    assert_eq!(output.status.code(), Some(0), "{}", stderr(&output));
    assert!(
        std::fs::read_to_string(&layer)
            .unwrap()
            .starts_with("<?xml")
    );
    let shown = stdout(&output);
    assert!(
        shown.contains("Kept what `document.lcl` names although discovery no longer finds it: the entity `capture-payment` and the record `src-payments-capture-payment`."),
        "{shown}"
    );
    assert!(
        shown.contains("note: `capture-payment` may now be `capture-funds`"),
        "{shown}"
    );
    let output = run(&["validate", story.to_str().unwrap()]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));

    // Without `--out`, or over a file that is not a layer, nothing is written.
    let output = run(&["discover", copy.to_str().unwrap(), "--regenerate"]);
    assert_eq!(output.status.code(), Some(2));
    assert_eq!(
        stderr(&output),
        "error: `--regenerate` replaces a generated layer: name it with `--out`.\n"
    );
    let author = story.join("document.lcl");
    let output = run(&[
        "discover",
        copy.to_str().unwrap(),
        "--out",
        author.to_str().unwrap(),
        "--regenerate",
    ]);
    assert_eq!(output.status.code(), Some(2));
    assert!(
        stderr(&output).contains("is not a layer that discovery wrote: it declares 0 repositories"),
        "{}",
        stderr(&output)
    );
}

/// Copy a folder or a file.
fn copy_tree(from: &Path, to: &Path) {
    if from.is_dir() {
        std::fs::create_dir_all(to).unwrap();
        for entry in std::fs::read_dir(from).unwrap() {
            let entry = entry.unwrap();
            copy_tree(&entry.path(), &to.join(entry.file_name()));
        }
    } else {
        std::fs::create_dir_all(to.parent().unwrap()).unwrap();
        std::fs::copy(from, to).unwrap();
    }
}

/// The files under a folder.
fn walk(folder: &Path) -> Vec<PathBuf> {
    let mut found = Vec::new();
    for entry in std::fs::read_dir(folder).unwrap() {
        let path = entry.unwrap().path();
        if path.is_dir() {
            found.extend(walk(&path));
        } else {
            found.push(path);
        }
    }
    found
}

#[test]
fn discover_refuses_a_revision_that_is_not_a_full_hash() {
    let output = run(&[
        "discover",
        "examples/repositories/payment-platform",
        "--revision",
        "main",
    ]);
    assert_eq!(output.status.code(), Some(2));
    assert_eq!(
        stderr(&output),
        "error: `--revision` takes the full hash of a commit, and `main` is not the full hash of a commit.\n"
    );
}

/// True when Node.js and the sandbox of the system are here; otherwise the test is skipped,
/// unless `LONELY_CHART_SANDBOX_REQUIRED` is set, as in continuous integration.
fn sandbox_here() -> bool {
    let found = lcl_discover_sandbox_found();
    if !found {
        assert!(
            std::env::var_os("LONELY_CHART_SANDBOX_REQUIRED").is_none(),
            "Node.js and the sandbox are required here, and one is missing"
        );
        eprintln!("skipped: Node.js or the sandbox of the system is missing");
    }
    found
}

fn lcl_discover_sandbox_found() -> bool {
    let on_path = |name: &str| {
        std::env::var_os("PATH").is_some_and(|paths| {
            std::env::split_paths(&paths).any(|folder| folder.join(name).is_file())
        })
    };
    let sandbox = if cfg!(target_os = "macos") {
        Path::new("/usr/bin/sandbox-exec").is_file()
    } else {
        cfg!(target_os = "linux") && on_path("bwrap")
    };
    on_path("node") && sandbox
}

#[test]
fn explore_runs_the_tests_in_the_sandbox_and_marks_the_records_test_backed() {
    let missing = run(&["explore", "examples/repositories/payment-platform"]);
    assert_eq!(missing.status.code(), Some(2));
    assert_eq!(
        stderr(&missing),
        "error: `explore` rewrites the claims of a generated layer: name it with `--out`.\n"
    );
    if !sandbox_here() {
        return;
    }
    let story = Path::new(env!("CARGO_TARGET_TMPDIR")).join("explored-layer");
    let _ = std::fs::remove_dir_all(&story);
    let layer = story.join("generated/payment-platform.lcl.xml");
    let layer_text = layer.to_str().unwrap();
    let revision = "076d833c88aebe2da6ed245dddd7b36daf2badcd";
    let sample = "examples/repositories/payment-platform";
    let written = run(&[
        "discover",
        sample,
        "--revision",
        revision,
        "--out",
        layer_text,
    ]);
    assert!(written.status.success(), "{}", stderr(&written));
    let before = std::fs::read_to_string(&layer).unwrap();

    let dry = run(&[
        "explore",
        sample,
        "--revision",
        revision,
        "--out",
        layer_text,
        "--dry-run",
    ]);
    assert!(dry.status.success(), "{}", stderr(&dry));
    assert!(stdout(&dry).contains("Nothing was run."));
    assert!(stdout(&dry).contains("The code sees only these variables: PATH="));
    assert_eq!(std::fs::read_to_string(&layer).unwrap(), before);

    let unasked = run(&[
        "explore",
        sample,
        "--revision",
        revision,
        "--out",
        layer_text,
    ]);
    assert_eq!(unasked.status.code(), Some(2));
    assert_eq!(
        stderr(&unasked),
        "error: `explore` runs the code of `payment-platform`, and asks you first, but the standard input is not a terminal. Read what would run with `--dry-run`, then give `--yes` to run it without the question.\n"
    );
    assert_eq!(stdout(&unasked), "");
    assert_eq!(std::fs::read_to_string(&layer).unwrap(), before);
    let both = run(&["explore", sample, "--out", layer_text, "--dry-run", "--yes"]);
    assert_eq!(both.status.code(), Some(2));
    assert!(
        stderr(&both).contains("cannot be used with"),
        "{}",
        stderr(&both)
    );

    let ran = run(&[
        "explore",
        sample,
        "--revision",
        revision,
        "--out",
        layer_text,
        "--yes",
    ]);
    assert!(ran.status.success(), "{}", stderr(&ran));
    let printed = stdout(&ran);
    assert!(
        printed.contains(
            "with no network and nothing outside a copy of the folder: 19 passed and 0 failed."
        ),
        "{printed}"
    );
    assert!(
        printed.contains(
            "Raised 13 records of evidence to `test-backed`, each by a test that passed."
        ),
        "{printed}"
    );
    let after = std::fs::read_to_string(&layer).unwrap();
    assert_eq!(after.matches(r#"claim="test-backed""#).count(), 13);
    let valid = run(&["validate", layer_text]);
    assert!(valid.status.success(), "{}", stdout(&valid));

    let other = run(&[
        "explore",
        sample,
        "--revision",
        "2222222222222222222222222222222222222222",
        "--out",
        layer_text,
        "--yes",
    ]);
    assert_eq!(other.status.code(), Some(2));
    assert!(stderr(&other).contains("Regenerate the layer with `discover --regenerate` first."));
}

/// The headless shell of Chrome for Testing, when Node.js, the sandbox and it are here;
/// otherwise the test is skipped, or fails where `LONELY_CHART_CAPTURE_REQUIRED` is set.
fn browser_here() -> Option<std::path::PathBuf> {
    let browser = lcl_discover_sandbox_found()
        .then(|| lcl_discover::explore::capture::Browser::find(None).ok())
        .flatten();
    if browser.is_none() {
        assert!(
            std::env::var_os("LONELY_CHART_CAPTURE_REQUIRED").is_none(),
            "Node.js, the sandbox and the headless shell of Chrome for Testing are required here, and one is missing"
        );
        eprintln!("skipped: Node.js, the sandbox or the browser is missing");
    }
    browser.map(|browser| browser.program)
}

#[test]
fn explore_capture_writes_a_picture_and_records_the_story_plays_and_packs() {
    let alone = run(&["explore", "x", "--out", "y", "--browser", "z"]);
    assert_eq!(alone.status.code(), Some(2));
    assert!(stderr(&alone).contains("--capture"), "{}", stderr(&alone));
    if !sandbox_here() {
        return;
    }
    let story = Path::new(env!("CARGO_TARGET_TMPDIR")).join("captured-story");
    let _ = std::fs::remove_dir_all(&story);
    let layer = story.join("generated/payment-platform.lcl.xml");
    let layer_text = layer.to_str().unwrap();
    let revision = "076d833c88aebe2da6ed245dddd7b36daf2badcd";
    let sample = "examples/repositories/payment-platform";
    let written = run(&[
        "discover",
        sample,
        "--revision",
        revision,
        "--out",
        layer_text,
    ]);
    assert!(written.status.success(), "{}", stderr(&written));
    let explore = |extra: &[&str]| {
        let mut arguments = vec![
            "explore",
            sample,
            "--revision",
            revision,
            "--out",
            layer_text,
            "--capture",
        ];
        arguments.extend_from_slice(extra);
        run(&arguments)
    };
    let missing = explore(&["--browser", "/nonexistent/chrome-headless-shell"]);
    assert_eq!(missing.status.code(), Some(2));
    assert!(
        stderr(&missing)
            .starts_with("error: The browser `/nonexistent/chrome-headless-shell` cannot be read:"),
        "{}",
        stderr(&missing)
    );
    let page = explore(&["--page", "/a?b"]);
    assert_eq!(page.status.code(), Some(2));
    assert!(
        stderr(&page).contains("`--page` takes a path"),
        "{}",
        stderr(&page)
    );
    let Some(browser) = browser_here() else {
        return;
    };
    let browser = browser.to_str().unwrap();
    let before = std::fs::read_to_string(&layer).unwrap();
    let dry = explore(&["--browser", browser, "--dry-run"]);
    assert!(dry.status.success(), "{}", stderr(&dry));
    assert!(stdout(&dry).contains("`node src/main.ts` starts with `PORT` set to one free port"));
    assert!(stdout(&dry).contains("clicks each button and link with a `data-test` name"));
    assert_eq!(std::fs::read_to_string(&layer).unwrap(), before);
    assert!(!story.join("generated/captures").exists());

    let ran = explore(&["--browser", browser, "--yes"]);
    assert!(ran.status.success(), "{}", stderr(&ran));
    let printed = stdout(&ran);
    assert!(
        printed.contains("1 element seen sending 3 operations."),
        "{printed}"
    );
    assert!(
        printed.contains("Wrote 1 record of kind `capture`, `observed`"),
        "{printed}"
    );
    assert!(
        printed.contains("Look at each picture before you share the story"),
        "{printed}"
    );
    let again = stdout(&explore(&["--browser", browser, "--yes"]));
    assert!(
        again.contains("Found the same 1 record of kind `capture`, `observed`, and `")
            && again.contains("generated/captures/root.png` again.")
            && again.contains("is unchanged."),
        "{again}"
    );
    let picture = std::fs::read(story.join("generated/captures/root.png")).unwrap();
    assert!(picture.starts_with(b"\x89PNG"));
    let after = std::fs::read_to_string(&layer).unwrap();
    assert_eq!(after.matches(r#"claim="test-backed""#).count(), 13);
    assert!(
        after.contains(r#"image="generated/captures/root.png""#),
        "{after}"
    );
    the_captured_story_plays_and_packs(&story, layer_text);
}

/// The layer of a capture checks against the story's folder, and the author's document that
/// reads it carries the picture in its offline file and its bundle, and misses it once gone.
fn the_captured_story_plays_and_packs(story: &Path, layer_text: &str) {
    let valid = run(&["validate", layer_text]);
    assert!(valid.status.success(), "{}", stdout(&valid));
    let document = story.join("document.lcl");
    std::fs::write(
        &document,
        "lcl: 1.0\ndocument: {id: payments, title: Payments}\ngenerated:\n  - repository: payment-platform\n",
    )
    .unwrap();
    let played = run(&["build", "--html", document.to_str().unwrap()]);
    assert!(played.status.success(), "{}", stderr(&played));
    let page = std::fs::read_to_string(story.join("document.html")).unwrap();
    assert!(
        page.contains(r#"{"generated/captures/root.png":"data:image/png;base64,iVBORw0KGgo"#),
        "the offline file carries the picture"
    );
    let built = run(&["build", "--package", document.to_str().unwrap()]);
    assert!(
        built.status.success(),
        "{}{}",
        stdout(&built),
        stderr(&built)
    );
    let bundle = std::fs::read(story.join("document.lcpkg")).unwrap();
    assert!(
        bundle
            .windows(27)
            .any(|w| w == b"generated/captures/root.png"),
        "the bundle holds the picture"
    );
    std::fs::remove_file(story.join("generated/captures/root.png")).unwrap();
    let without = run(&["validate", document.to_str().unwrap()]);
    assert!(!without.status.success());
    assert!(
        stdout(&without).contains("LCL-R004"),
        "{}",
        stdout(&without)
    );
}

#[test]
fn convert_writes_the_document_in_the_other_spelling_beside_it() {
    let source = std::fs::read(root().join("examples/golden/osi-model/document.lcl.xml"))
        .expect("the golden presentation reads");
    let file = scratch("convert-osi", &source);
    let yaml = beside(&file, "lcl");
    let _ = std::fs::remove_file(&yaml);
    let output = run(&["convert", "--to", "yaml", &file]);
    assert_eq!(output.status.code(), Some(0), "{}", stderr(&output));
    assert_eq!(
        stdout(&output),
        format!(
            "Wrote `{}`, the document in YAML. `{file}` is left as it is.\n",
            yaml.display()
        )
    );
    let written = std::fs::read_to_string(&yaml).expect("the YAML is written");
    assert!(
        written.starts_with("lcl: 1.0\ndocument:\n  id: osi-model\n"),
        "{written}"
    );
    let plan = |text: &str| lcl::compile(text).plan.expect("a plan").to_json();
    let xml = String::from_utf8(source).unwrap();
    assert_eq!(
        plan(&written),
        plan(&xml),
        "the same plan in both spellings"
    );
    // The file it would write exists now: nothing is written over it.
    let again = run(&["convert", "--to", "yaml", &file]);
    assert_eq!(again.status.code(), Some(2));
    assert!(
        stderr(&again).contains("a file of that name exists"),
        "{}",
        stderr(&again)
    );
    // To the standard output, back to XML: the same text as the golden presentation, but for
    // the place of the XSD, which YAML does not keep.
    let back = run(&[
        "convert",
        "--to",
        "xml",
        "--stdout",
        &yaml.to_string_lossy(),
    ]);
    assert_eq!(back.status.code(), Some(0), "{}", stderr(&back));
    assert_eq!(
        stdout(&back).replace(
            lcl::xml::SCHEMA_LOCATION,
            "../../../packages/contracts/lcl-1.0.xsd"
        ),
        xml
    );
}

#[test]
fn validate_and_fmt_read_both_spellings_of_a_folder() {
    let folder = Path::new(env!("CARGO_TARGET_TMPDIR")).join("both-spellings");
    let _ = std::fs::remove_dir_all(&folder);
    std::fs::create_dir_all(&folder).unwrap();
    std::fs::write(
        folder.join("a.lcl"),
        "lcl: 1.0\ndocument:\n  id: a\n  title: A\n",
    )
    .unwrap();
    std::fs::write(
        folder.join("b.lcl.xml"),
        format!(
            "<lcl xmlns='{}' version='1.0'><document title='B' id='b'/></lcl>",
            lcl::xml::NAMESPACE
        ),
    )
    .unwrap();
    // A file of XML that is not named `.lcl.xml` is not a document.
    std::fs::write(folder.join("notes.xml"), "<notes/>").unwrap();
    let folder = folder.to_string_lossy().into_owned();
    let output = run(&["validate", &folder]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));
    assert_eq!(stdout(&output), "Checked 2 files: no problems.\n");
    let output = run(&["fmt", "--check", &folder]);
    assert_eq!(output.status.code(), Some(1));
    assert!(
        stdout(&output).contains("b.lcl.xml` is not in the canonical form."),
        "{}",
        stdout(&output)
    );
    let output = run(&["fmt", &folder]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));
    let formatted = std::fs::read_to_string(Path::new(&folder).join("b.lcl.xml")).unwrap();
    assert!(
        formatted.contains("  <document id=\"b\" title=\"B\"/>\n</lcl>\n"),
        "{formatted}"
    );
    let output = run(&["build", &folder]);
    assert_eq!(output.status.code(), Some(0), "{}", stdout(&output));
    assert!(Path::new(&folder).join("b.plan.json").is_file());
    assert!(Path::new(&folder).join("a.plan.json").is_file());
}
