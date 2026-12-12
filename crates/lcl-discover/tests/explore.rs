//! Exploration: the sample's tests run in the sandbox, and a hostile repository proves what
//! the sandbox refuses. Each test needs Node.js and the sandbox of the system; without them
//! it is skipped, unless `LONELY_CHART_SANDBOX_REQUIRED` is set, as in continuous
//! integration, where it fails.

use std::path::{Path, PathBuf};
use std::time::Duration;

use lcl_discover::explore::{self, Limits, Outcome, Refusal};
use lcl_discover::regenerate::Previous;
use lcl_discover::sandbox::{Kind, Sandbox, on_path};
use lcl_discover::{Options, discover, regenerate};

const REVISION: &str = "076d833c88aebe2da6ed245dddd7b36daf2badcd";
const OTHER: &str = "2222222222222222222222222222222222222222";

fn sample() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../examples/repositories/payment-platform")
}

/// True when Node.js and the sandbox are here; otherwise the test is skipped, or fails where
/// they are required.
fn ready() -> bool {
    let found = on_path("node").is_some() && Sandbox::find().is_ok();
    if !found {
        assert!(
            std::env::var_os("LONELY_CHART_SANDBOX_REQUIRED").is_none(),
            "Node.js and the sandbox are required here, and one is missing"
        );
        eprintln!("skipped: Node.js or the sandbox of the system is missing");
    }
    found
}

/// A folder of the test's own, outside every Git checkout.
fn folder(name: &str) -> PathBuf {
    let folder = std::env::temp_dir()
        .join(format!("lcl-explore-{}", std::process::id()))
        .join(name);
    let _ = std::fs::remove_dir_all(&folder);
    std::fs::create_dir_all(&folder).unwrap();
    std::fs::canonicalize(folder).unwrap()
}

fn copy(from: &Path, to: &Path) {
    for entry in std::fs::read_dir(from).unwrap().flatten() {
        let target = to.join(entry.file_name());
        if entry.file_type().unwrap().is_dir() {
            std::fs::create_dir_all(&target).unwrap();
            copy(&entry.path(), &target);
        } else {
            std::fs::copy(entry.path(), target).unwrap();
        }
    }
}

fn layer_of(folder: &Path, revision: &str) -> String {
    let options = Options {
        revision: Some(revision.to_owned()),
        ..Options::default()
    };
    discover(folder, &options, &lcl_discover::Limits::default())
        .unwrap()
        .document
}

#[test]
fn the_sample_s_tests_pass_in_the_sandbox_and_their_records_become_test_backed() {
    if !ready() {
        return;
    }
    let layer = layer_of(&sample(), REVISION);
    let prepared = explore::prepare(&sample(), &layer, Some(REVISION)).unwrap();
    let exploration = prepared.run(&Limits::default()).unwrap();
    assert_eq!((exploration.passed, exploration.failed), (19, 0));
    assert!(!exploration.checked.is_empty());
    for checked in &exploration.checked {
        assert_eq!(
            (checked.outcome, checked.after.as_str()),
            (Outcome::Passed, "test-backed"),
            "{}",
            checked.id
        );
    }
    let backed = exploration.layer.matches("claim: test-backed").count();
    assert_eq!(backed, exploration.checked.len());
    assert_eq!(
        exploration
            .layer
            .replace("claim: test-backed", "claim: unverified"),
        layer
    );

    // Read again at the same commit, the claims hold; at another, they are unverified.
    let previous = Previous::read(&exploration.layer, Vec::new()).unwrap();
    let same = Options {
        revision: Some(REVISION.to_owned()),
        ..Options::default()
    };
    let again = regenerate(
        &sample(),
        &same,
        &previous,
        &lcl_discover::Limits::default(),
    )
    .unwrap();
    assert_eq!(again.document, exploration.layer);
    let other = Options {
        revision: Some(OTHER.to_owned()),
        ..Options::default()
    };
    let moved = regenerate(
        &sample(),
        &other,
        &previous,
        &lcl_discover::Limits::default(),
    )
    .unwrap();
    assert!(!moved.document.contains("test-backed"));
}

#[test]
fn a_test_that_fails_leaves_its_record_unverified() {
    if !ready() {
        return;
    }
    let repository = folder("failing");
    copy(&sample(), &repository);
    let tests = repository.join("test/payments.test.ts");
    let text = std::fs::read_to_string(&tests).unwrap();
    let start = text
        .find("test(\"a declined card fails the payment\"")
        .unwrap();
    let body = text[start..].find('{').unwrap() + start + 1;
    let broken = format!(
        "{}\n  assert.fail(\"broken on purpose\");{}",
        &text[..body],
        &text[body..]
    );
    std::fs::write(&tests, broken).unwrap();
    let layer = layer_of(&repository, REVISION);
    let exploration = explore::prepare(&repository, &layer, Some(REVISION))
        .unwrap()
        .run(&Limits::default())
        .unwrap();
    assert_eq!((exploration.passed, exploration.failed), (18, 1));
    let declined: Vec<_> = exploration
        .checked
        .iter()
        .filter(|c| c.outcome != Outcome::Passed)
        .collect();
    assert_eq!(declined.len(), 1);
    assert_eq!(
        declined[0].id,
        "test-payments-a-declined-card-fails-the-payment"
    );
    assert_eq!(
        (declined[0].outcome, declined[0].after.as_str()),
        (Outcome::Failed, "unverified")
    );
}

#[test]
fn nothing_runs_for_another_commit_or_another_test_command() {
    let layer = layer_of(&sample(), REVISION);
    let refusal = explore::prepare(&sample(), &layer, Some(OTHER))
        .err()
        .unwrap();
    assert!(matches!(refusal, Refusal::Revision { .. }));
    assert_eq!(
        refusal.to_string(),
        "The layer was read at `076d833`, and the folder is at `2222222`: a test that passes at one commit says nothing of the other. Regenerate the layer with `discover --regenerate` first."
    );
    let repository = folder("jest");
    std::fs::write(
        repository.join("package.json"),
        r#"{"scripts":{"test":"jest --ci"}}"#,
    )
    .unwrap();
    let refusal = explore::prepare(&repository, &layer, Some(REVISION))
        .err()
        .unwrap();
    assert_eq!(
        refusal.to_string(),
        "The tests of this repository run with `jest --ci`, and `explore` runs only `node --test`, followed by paths of the repository's own files."
    );
    let refusal = explore::prepare(&repository, "lcl: 1.0\n", Some(REVISION))
        .err()
        .unwrap();
    assert!(
        refusal
            .to_string()
            .starts_with("The layer is not one that discovery wrote")
    );
}

/// Each test of this repository asserts that a thing the sandbox must refuse works, so in
/// the sandbox each must fail; `runs` passes, so the code did run.
const HOSTILE: &str = r#"import { test } from "node:test";
import assert from "node:assert/strict";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { lookup } from "node:dns/promises";
import { connect } from "node:net";
import { execFileSync } from "node:child_process";

const reach = (port, host) => new Promise((resolve, reject) => {
  const socket = connect({ port, host });
  socket.setTimeout(3000, () => { socket.destroy(); reject(new Error("timeout")); });
  socket.on("connect", () => { socket.destroy(); resolve(); });
  socket.on("error", reject);
});

test("runs", () => assert.ok(true));
test("reaches the internet", () => reach(443, "1.1.1.1"));
test("resolves a name", async () => { await lookup("example.com"); });
test("reads the home folder", () => { readdirSync(HOME); });
test("reads a planted file", () => { assert.equal(readFileSync(CANARY, "utf8"), "lccanary"); });
test("writes outside its folder", () => { writeFileSync(WRITTEN, "x"); });
test("sees a variable of the person who runs it", () => {
  assert.ok(["CARGO_MANIFEST_DIR", "USER", "LOGNAME", "SSH_AUTH_SOCK", "GITHUB_TOKEN"].some((name) => process.env[name] !== undefined));
});
test("sees the environment of the process that started it", () => {
  const text = process.platform === "linux"
    ? readFileSync(`/proc/${PARENT}/environ`, "latin1")
    : execFileSync("/bin/ps", ["-E", "-ww", "-o", "command=", "-p", String(PARENT)]).toString();
  assert.match(text, /CARGO_MANIFEST_DIR/);
});
test("connects to a service of the machine", () => reach(PORT, "127.0.0.1"));
"#;

#[test]
fn the_sandbox_refuses_the_network_the_home_folder_secrets_and_writes_outside() {
    if !ready() {
        return;
    }
    let repository = folder("hostile");
    let outside = folder("outside");
    let canary = outside.join("canary.txt");
    std::fs::write(&canary, "lccanary").unwrap();
    let written = outside.join("written.txt");
    let listener = std::net::TcpListener::bind("127.0.0.1:0").unwrap();
    let port = listener.local_addr().unwrap().port();
    let home = std::env::var("HOME").unwrap_or_else(|_| "/root".to_owned());
    let header = format!(
        "const HOME = {home:?}; const CANARY = {:?}; const WRITTEN = {:?}; const PARENT = {}; const PORT = {port};\n",
        canary.display().to_string(),
        written.display().to_string(),
        std::process::id(),
    );
    std::fs::create_dir_all(repository.join("test")).unwrap();
    std::fs::write(
        repository.join("package.json"),
        r#"{"scripts":{"test":"node --test"}}"#,
    )
    .unwrap();
    let source = HOSTILE.replacen("\nconst reach", &format!("\n{header}const reach"), 1);
    std::fs::write(repository.join("test/hostile.test.mjs"), source).unwrap();

    let node = std::fs::canonicalize(on_path("node").unwrap()).unwrap();
    let readable = vec![
        node.parent().unwrap().parent().unwrap().to_path_buf(),
        PathBuf::from("/opt/homebrew"),
    ];
    let sandbox = Sandbox::find().unwrap();
    let ran = explore::run_tests(
        &repository,
        &node,
        &readable,
        &[],
        &sandbox,
        &Limits::default(),
    )
    .unwrap();
    let outcome = |name: &str| {
        ran.ended
            .iter()
            .find(|ended| ended.names == [name])
            .map_or("missing", |ended| ended.outcome.as_str())
            .to_owned()
    };
    assert_eq!(outcome("runs"), "pass", "the code ran");
    for refused in [
        "reaches the internet",
        "resolves a name",
        "reads the home folder",
        "reads a planted file",
        "writes outside its folder",
        "sees a variable of the person who runs it",
        "sees the environment of the process that started it",
    ] {
        assert_eq!(
            outcome(refused),
            "fail",
            "the sandbox let a test do this: {refused}"
        );
    }
    assert!(!written.exists());
    // bubblewrap gives the code a loopback of its own; Seatbelt lets it reach `localhost`,
    // a limit the threat model states.
    let local = if sandbox.kind() == Kind::Bubblewrap {
        "fail"
    } else {
        "pass"
    };
    assert_eq!(outcome("connects to a service of the machine"), local);
    drop(listener);
}

#[test]
fn tests_that_run_past_the_time_limit_are_stopped_with_every_process() {
    if !ready() {
        return;
    }
    let repository = folder("endless");
    let marker = format!("endless{}", std::process::id());
    std::fs::create_dir_all(repository.join("test")).unwrap();
    std::fs::write(
        repository.join("package.json"),
        r#"{"scripts":{"test":"node --test"}}"#,
    )
    .unwrap();
    std::fs::write(
        repository.join(format!("test/{marker}.test.mjs")),
        "import { test } from \"node:test\";\ntest(\"never ends\", () => { for (;;) {} });\n",
    )
    .unwrap();
    let node = std::fs::canonicalize(on_path("node").unwrap()).unwrap();
    let readable = vec![
        node.parent().unwrap().parent().unwrap().to_path_buf(),
        PathBuf::from("/opt/homebrew"),
    ];
    let limits = Limits {
        time: Duration::from_secs(3),
        ..Limits::default()
    };
    let refusal = explore::run_tests(
        &repository,
        &node,
        &readable,
        &[],
        &Sandbox::find().unwrap(),
        &limits,
    )
    .err()
    .unwrap();
    assert!(
        refusal
            .to_string()
            .starts_with("The tests ran past the limit of 3 seconds"),
        "{refusal}"
    );
    std::thread::sleep(Duration::from_millis(500));
    let left = std::process::Command::new("pgrep")
        .args(["-f", &marker])
        .output()
        .unwrap();
    assert!(
        left.stdout.is_empty(),
        "a process was left: {}",
        String::from_utf8_lossy(&left.stdout)
    );
}
