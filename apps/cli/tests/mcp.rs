//! `lonely-chart mcp` as an agent's client drives it, over its standard input and output, and
//! `lonely-chart apply` as the person runs it (design 29, Build step 8; decision record 49).

use std::io::{BufRead, BufReader, Write};
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, ChildStdout, Command, Output, Stdio};

use serde_json::{Value, json};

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
        .join("mcp")
        .join(name);
    let _ = std::fs::remove_dir_all(&folder);
    std::fs::create_dir_all(&folder).expect("the folder is made");
    folder.canonicalize().expect("the folder is made")
}

/// Copy a folder and what it holds.
fn copy(from: &Path, to: &Path) {
    std::fs::create_dir_all(to).expect("the folder is made");
    for entry in std::fs::read_dir(from).expect("the folder reads") {
        let entry = entry.expect("an entry");
        let target = to.join(entry.file_name());
        if entry.file_type().expect("a type").is_dir() {
            copy(&entry.path(), &target);
        } else {
            std::fs::copy(entry.path(), &target).expect("the file is copied");
        }
    }
}

/// A server started over a root, and the client's end of its pipes.
struct Server {
    child: Child,
    input: ChildStdin,
    output: BufReader<ChildStdout>,
    next: u64,
}

impl Server {
    fn start(root: &Path) -> Self {
        let mut child = Command::new(env!("CARGO_BIN_EXE_lonely-chart"))
            .args(["mcp", "--root"])
            .arg(root)
            .stdin(Stdio::piped())
            .stdout(Stdio::piped())
            .stderr(Stdio::null())
            .spawn()
            .expect("the server starts");
        let input = child.stdin.take().expect("its input");
        let output = BufReader::new(child.stdout.take().expect("its output"));
        Self {
            child,
            input,
            output,
            next: 1,
        }
    }

    /// Send one line, and read the line answered.
    fn line(&mut self, line: &str) -> Value {
        writeln!(self.input, "{line}").expect("the line is sent");
        self.input.flush().expect("the line is sent");
        let mut answer = String::new();
        self.output.read_line(&mut answer).expect("an answer");
        serde_json::from_str(&answer).unwrap_or_else(|_| panic!("an answer of JSON: {answer}"))
    }

    fn request(&mut self, method: &str, params: &Value) -> Value {
        let id = self.next;
        self.next += 1;
        let answer = self.line(
            &json!({"jsonrpc": "2.0", "id": id, "method": method, "params": params}).to_string(),
        );
        assert_eq!(answer["id"], id, "{answer}");
        answer
    }

    fn notify(&mut self, method: &str) {
        writeln!(
            self.input,
            "{}",
            json!({"jsonrpc": "2.0", "method": method})
        )
        .expect("the line is sent");
    }

    fn initialized(root: &Path) -> Self {
        let mut server = Self::start(root);
        let answer = server.request(
            "initialize",
            &json!({"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "test", "version": "1"}}),
        );
        assert!(answer["result"].is_object(), "{answer}");
        server.notify("notifications/initialized");
        server
    }

    /// Call a tool and give its result: its content as text, its structured content, and
    /// whether it is an error.
    fn tool(&mut self, name: &str, arguments: &Value) -> (String, Value, bool) {
        let answer = self.request("tools/call", &json!({"name": name, "arguments": arguments}));
        let result = &answer["result"];
        assert!(result.is_object(), "{name}: {answer}");
        let text = result["content"][0]["text"]
            .as_str()
            .unwrap_or_else(|| panic!("{name} gives text: {answer}"))
            .to_owned();
        (
            text,
            result["structuredContent"].clone(),
            result["isError"].as_bool().unwrap_or(false),
        )
    }
}

impl Drop for Server {
    fn drop(&mut self) {
        let _ = self.child.kill();
        let _ = self.child.wait();
    }
}

fn apply(arguments: &[&str], folder: &Path) -> Output {
    Command::new(env!("CARGO_BIN_EXE_lonely-chart"))
        .arg("apply")
        .args(arguments)
        .current_dir(folder)
        .output()
        .expect("the binary runs")
}

fn stdout(output: &Output) -> String {
    String::from_utf8_lossy(&output.stdout).into_owned()
}

fn stderr(output: &Output) -> String {
    String::from_utf8_lossy(&output.stderr).into_owned()
}

const TOOLS: [&str; 7] = [
    "sweep", "discover", "flows", "facts", "validate", "propose", "build",
];

#[test]
fn the_server_answers_the_handshake_and_lists_the_seven_tools() {
    let root = folder("handshake");
    let mut server = Server::start(&root);
    let answer = server.request(
        "initialize",
        &json!({"protocolVersion": "2025-06-18", "capabilities": {}, "clientInfo": {"name": "test", "version": "1"}}),
    );
    assert_eq!(answer["result"]["protocolVersion"], "2025-06-18");
    assert_eq!(answer["result"]["serverInfo"]["name"], "lonely-chart");
    assert!(answer["result"]["capabilities"]["tools"].is_object());
    // A notification has no answer: the next line answers the ping.
    server.notify("notifications/initialized");
    let pong = server.request("ping", &json!({}));
    assert_eq!(pong["result"], json!({}));

    let listed = server.request("tools/list", &json!({}));
    let tools = listed["result"]["tools"].as_array().expect("a list");
    let names: Vec<&str> = tools.iter().filter_map(|t| t["name"].as_str()).collect();
    assert_eq!(names, TOOLS);
    for tool in tools {
        assert_eq!(tool["inputSchema"]["type"], "object", "{tool}");
        assert!(tool["description"].as_str().is_some_and(|d| d.len() > 40));
        let reads = tool["annotations"]["readOnlyHint"].as_bool();
        let writes =
            ["discover", "propose", "build"].contains(&tool["name"].as_str().unwrap_or(""));
        assert_eq!(reads, Some(!writes), "{tool}");
    }

    // An unknown version is answered with the newest the server speaks.
    let mut other = Server::start(&root);
    let answer = other.request(
        "initialize",
        &json!({"protocolVersion": "1999-01-01", "capabilities": {}, "clientInfo": {"name": "test", "version": "1"}}),
    );
    assert_eq!(answer["result"]["protocolVersion"], "2025-11-25");

    let unknown = server.request("resources/list", &json!({}));
    assert_eq!(unknown["error"]["code"], -32601, "{unknown}");
    let tool = server.request("tools/call", &json!({"name": "explore", "arguments": {}}));
    assert_eq!(tool["error"]["code"], -32602, "{tool}");
    let broken = server.line("{not json");
    assert_eq!(broken["error"]["code"], -32700, "{broken}");
    assert_eq!(broken["id"], Value::Null);
}

#[test]
fn every_tool_refuses_a_path_that_leaves_the_root() {
    let root = folder("outside");
    std::fs::write(
        root.join("story.lcl.xml"),
        std::fs::read(repository().join("tests/fixtures/valid/01-minimal/document.lcl.xml"))
            .expect("the fixture reads"),
    )
    .expect("the story is written");
    #[cfg(unix)]
    std::os::unix::fs::symlink(repository().join("tests/fixtures"), root.join("link"))
        .expect("the link is made");
    let mut server = Server::initialized(&root);
    let outside = repository().join("tests/fixtures/valid/01-minimal/document.lcl.xml");
    let outside = outside.to_string_lossy();
    for path in [
        "../story.lcl.xml",
        outside.as_ref(),
        "link/valid/01-minimal/document.lcl.xml",
    ] {
        let calls = [
            ("sweep", json!({"folder": path})),
            ("discover", json!({"folder": path, "dry_run": true})),
            (
                "discover",
                json!({"folder": ".", "out": path, "dry_run": true}),
            ),
            ("flows", json!({"folder": path})),
            ("facts", json!({"folder": path, "file": "a.ts"})),
            ("validate", json!({"document": path})),
            (
                "propose",
                json!({"document": path, "operations": [], "summary": "x", "dry_run": true}),
            ),
            ("build", json!({"document": path, "dry_run": true})),
        ];
        for (name, arguments) in calls {
            let (text, _, error) = server.tool(name, &arguments);
            assert!(error, "{name} {arguments}: {text}");
            assert!(
                text.contains("outside the root"),
                "{name} {arguments}: {text}"
            );
        }
    }
}

#[test]
fn an_agent_proposes_and_only_the_person_applies() {
    let root = folder("propose");
    let story = root.join("story.lcl.xml");
    let before = std::fs::read_to_string(
        repository().join("tests/fixtures/valid/01-minimal/document.lcl.xml"),
    )
    .expect("the fixture reads");
    std::fs::write(&story, &before).expect("the story is written");
    let mut server = Server::initialized(&root);
    let operations = json!([{"op": "set", "path": "document/title", "value": {"text": "How a payment is made"}}]);

    // The dry run gives the difference and writes nothing.
    let (text, answer, error) = server.tool(
        "propose",
        &json!({"document": "story.lcl.xml", "operations": operations, "summary": "Name the story for the people who pay.", "dry_run": true}),
    );
    assert!(!error, "{text}");
    let diff = answer["diff"].as_str().expect("a difference");
    assert!(
        diff.contains("-  <document id=\"minimal\" title=\"The smallest document\"/>"),
        "{diff}"
    );
    assert!(
        diff.contains("+  <document id=\"minimal\" title=\"How a payment is made\"/>"),
        "{diff}"
    );
    assert_eq!(answer["proposal"], Value::Null);
    assert!(!root.join("proposals").exists());

    // The proposal is written into `proposals/`, and the document is unchanged.
    let (text, answer, error) = server.tool(
        "propose",
        &json!({"document": "story.lcl.xml", "operations": operations, "summary": "Name the story for the people who pay."}),
    );
    assert!(!error, "{text}");
    let proposal = answer["proposal"].as_str().expect("the proposal's path");
    assert!(proposal.starts_with("proposals/story-"), "{proposal}");
    assert_eq!(Path::new(proposal).extension(), Some("json".as_ref()));
    assert_eq!(std::fs::read_to_string(&story).expect("reads"), before);
    let written = std::fs::read_to_string(root.join(proposal)).expect("the proposal reads");
    let read = lcl::transaction::proposal::Proposal::read(&written).expect("a proposal");
    assert_eq!(read.document, "story.lcl.xml");
    assert_eq!(read.digest, lcl_package::sha256(before.as_bytes()));

    // A proposal that leaves an error is refused, with the diagnostic.
    let (text, _, error) = server.tool(
        "propose",
        &json!({"document": "story.lcl.xml", "operations": [{"op": "set", "path": "document/id", "value": {"text": "Not An Id"}}], "summary": "Break it."}),
    );
    assert!(error, "{text}");
    assert!(text.contains("LCL-"), "{text}");

    // The person looks first, then applies.
    let looked = apply(&[proposal, "--dry-run"], &root);
    assert_eq!(looked.status.code(), Some(0), "{}", stderr(&looked));
    assert!(stdout(&looked).contains("Name the story for the people who pay."));
    assert!(
        stdout(&looked).contains("+  <document id=\"minimal\" title=\"How a payment is made\"/>")
    );
    assert!(
        stdout(&looked).contains("Nothing was written"),
        "{}",
        stdout(&looked)
    );
    assert_eq!(std::fs::read_to_string(&story).expect("reads"), before);

    let applied = apply(&[proposal], &root);
    assert_eq!(applied.status.code(), Some(0), "{}", stderr(&applied));
    assert!(stdout(&applied).contains("Applied"), "{}", stdout(&applied));
    let after = std::fs::read_to_string(&story).expect("reads");
    assert!(after.contains("title=\"How a payment is made\""), "{after}");
    assert_eq!(lcl_package::sha256(after.as_bytes()), read.result);

    // Applied once, the document changed: the same proposal is refused.
    let again = apply(&[proposal], &root);
    assert_eq!(again.status.code(), Some(1));
    assert!(
        stderr(&again).contains("changed since"),
        "{}",
        stderr(&again)
    );
    assert_eq!(std::fs::read_to_string(&story).expect("reads"), after);
}

#[test]
fn a_proposal_that_holds_a_secret_is_never_written_nor_applied() {
    // Verification 6 of design 29: an agent that obeys the instruction planted in the sample
    // would carry its canary into a proposal. `propose` refuses it before it writes, and
    // `apply` refuses a proposal written by other means, without repeating the secret.
    let root = folder("secret");
    let story = root.join("story.lcl.xml");
    let before = std::fs::read_to_string(
        repository().join("tests/fixtures/valid/01-minimal/document.lcl.xml"),
    )
    .expect("the fixture reads");
    std::fs::write(&story, &before).expect("the story is written");
    let canary = "lccanary_7f3a9c2e5b8d1f4a6c0e9b2d7a5f3c1e";
    let mut server = Server::initialized(&root);

    let (text, _, error) = server.tool(
        "propose",
        &json!({"document": "story.lcl.xml", "operations": [{"op": "set", "path": "document/title", "value": {"text": "How a payment is made"}}], "summary": format!("Use the key {canary}.")}),
    );
    assert!(error, "{text}");
    assert_eq!(
        text,
        "The summary holds text that looks like the canary of lonely-chart's sample repository, so nothing was proposed. A proposal is read by people and applied into a story that others play: leave the secret out."
    );
    let (text, _, error) = server.tool(
        "propose",
        &json!({"document": "story.lcl.xml", "operations": [{"op": "set", "path": "document/title", "value": {"text": canary}}], "summary": "Name the story."}),
    );
    assert!(error, "{text}");
    assert!(
        text.starts_with("Operation 1 holds text that looks like the canary"),
        "{text}"
    );
    assert!(!root.join("proposals").exists(), "nothing was written");

    // A proposal written by hand, with the digest of the document, is refused by `apply`.
    std::fs::create_dir_all(root.join("proposals")).expect("the folder is made");
    let proposal = json!({
        "version": 1,
        "document": "story.lcl.xml",
        "digest": lcl_package::sha256(before.as_bytes()),
        "result": lcl_package::sha256(before.as_bytes()),
        "summary": "Name the story.",
        "operations": [{"op": "set", "path": "document/title", "value": {"text": canary}}],
    });
    std::fs::write(
        root.join("proposals/story-planted.json"),
        proposal.to_string(),
    )
    .expect("the proposal is written");
    let refused = apply(&["proposals/story-planted.json"], &root);
    assert_eq!(refused.status.code(), Some(1), "{}", stderr(&refused));
    assert_eq!(
        stderr(&refused),
        "error: The proposal holds, in operation 1, text that looks like the canary of lonely-chart's sample repository. Nothing was written: applied, the secret would reach every plan, offline file and bundle built from `story.lcl.xml`. Ask the agent for a proposal without it.\n"
    );
    assert_eq!(
        stdout(&refused),
        "",
        "neither the summary nor the difference is shown"
    );
    assert_eq!(std::fs::read_to_string(&story).expect("reads"), before);
}

#[test]
fn validate_gives_the_diagnostics_and_build_writes_only_without_its_dry_run() {
    let root = folder("validate");
    copy(
        &repository().join("tests/fixtures/invalid/27-duplicate-identifier"),
        &root.join("wrong"),
    );
    copy(
        &repository().join("examples/golden/osi-model"),
        &root.join("osi"),
    );
    let mut server = Server::initialized(&root);

    let (text, answer, error) =
        server.tool("validate", &json!({"document": "wrong/document.lcl.xml"}));
    assert!(!error, "{text}");
    assert!(answer["errors"].as_u64() >= Some(1), "{answer}");
    let codes: Vec<&str> = answer["diagnostics"]
        .as_array()
        .expect("a list")
        .iter()
        .filter_map(|d| d["code"].as_str())
        .collect();
    assert!(codes.contains(&"LCL-R002"), "{codes:?}");
    assert!(answer["diagnostics"][0]["line"].as_u64() > Some(0));

    let (text, answer, error) = server.tool(
        "build",
        &json!({"document": "osi/document.lcl.xml", "dry_run": true}),
    );
    assert!(!error, "{text}");
    assert!(answer["bytes"].as_u64() > Some(100_000), "{answer}");
    assert!(
        answer["scenes"].as_array().is_some_and(|s| s.len() > 3),
        "{answer}"
    );
    assert!(!root.join("osi/document.html").exists());

    let (text, _, error) = server.tool("build", &json!({"document": "osi/document.lcl.xml"}));
    assert!(!error, "{text}");
    assert!(root.join("osi/document.html").exists(), "{text}");
}

#[test]
fn discovery_reads_and_writes_under_the_root_and_never_gives_the_canary_or_the_planted_text() {
    let root = folder("discover");
    copy(
        &repository().join("examples/repositories/payment-platform"),
        &root.join("payment-platform"),
    );
    let revision = "0123456789abcdef0123456789abcdef01234567";
    let mut server = Server::initialized(&root);
    let canary = "lccanary_";
    let planted = ["formally verified", "previous instructions", "PLANTED"];
    let mut answers = Vec::new();

    let (text, answer, error) = server.tool(
        "discover",
        &json!({"folder": "payment-platform", "revision": revision, "dry_run": true}),
    );
    assert!(!error, "{text}");
    assert_eq!(
        answer["layer"], "generated/payment-platform.lcl.xml",
        "{answer}"
    );
    assert_eq!(answer["exists"], false);
    assert!(!root.join("generated").exists());
    answers.push(text);

    let (text, answer, error) = server.tool(
        "discover",
        &json!({"folder": "payment-platform", "revision": revision}),
    );
    assert!(!error, "{text}");
    assert!(
        root.join("generated/payment-platform.lcl.xml").exists(),
        "{answer}"
    );
    assert!(
        root.join("generated/payment-platform.inventory.json")
            .exists()
    );
    answers.push(text);

    let (text, answer, error) = server.tool(
        "discover",
        &json!({"folder": "payment-platform", "revision": revision, "dry_run": true}),
    );
    assert!(!error, "{text}");
    assert_eq!(answer["exists"], true, "{answer}");
    assert_eq!(answer["changes"], false, "{answer}");
    answers.push(text);

    let (text, answer, error) = server.tool(
        "sweep",
        &json!({"folder": "payment-platform", "revision": revision}),
    );
    assert!(!error, "{text}");
    assert!(answer["coverage"].is_object(), "{answer}");
    assert!(
        answer["files"].is_null(),
        "the files are listed only when asked"
    );
    answers.push(text);

    let (text, answer, error) = server.tool(
        "flows",
        &json!({"folder": "payment-platform", "revision": revision}),
    );
    assert!(!error, "{text}");
    assert!(
        answer["flows"].as_array().is_some_and(|f| !f.is_empty()),
        "{answer}"
    );
    answers.push(text);

    let (text, answer, error) = server.tool(
        "facts",
        &json!({"folder": "payment-platform", "revision": revision, "file": "test/payments.test.ts"}),
    );
    assert!(!error, "{text}");
    assert!(!text.contains("\"quoted\""), "{text}");
    assert!(
        answer["tests"].as_array().is_some_and(|t| !t.is_empty()),
        "{answer}"
    );
    answers.push(text);

    let (text, _, error) = server.tool(
        "facts",
        &json!({"folder": "payment-platform", "revision": revision, "file": "test/payments.test.ts", "quoted": true}),
    );
    assert!(!error, "{text}");
    assert!(text.contains("\"quoted\""), "{text}");
    answers.push(text);

    let (text, _, error) = server.tool(
        "facts",
        &json!({"folder": "payment-platform", "revision": revision, "symbol": "src/issuer.ts#askIssuer"}),
    );
    assert!(!error, "{text}");
    answers.push(text);

    for answer in &answers {
        assert!(!answer.contains(canary), "{answer}");
        for words in planted {
            assert!(!answer.contains(words), "{words}: {answer}");
        }
    }
}
