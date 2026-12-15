//! Discovery on the sample repository and on small repositories made by each test.

use std::path::{Path, PathBuf};

use lcl_discover::regenerate::Previous;
use lcl_discover::sweep::Reason;
use lcl_discover::{Limits, Options, Refusal, discover, regenerate};

/// The commit the sample was added at, so the document does not change with each commit.
const REVISION: &str = "076d833c88aebe2da6ed245dddd7b36daf2badcd";

fn sample() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../examples/repositories/payment-platform")
}

/// The address of this repository, whose `root` the sample is.
const URL: &str = "https://github.com/ortisun/lonely-chart";

fn options() -> Options {
    Options {
        revision: Some(REVISION.to_owned()),
        url: Some(URL.to_owned()),
        ..Options::default()
    }
}

/// A folder of the test's own, with the files given, and no Git around it.
fn repository(name: &str, files: &[(&str, &str)]) -> PathBuf {
    // Outside this repository, so no Git checkout holds it.
    let folder = std::env::temp_dir()
        .join(format!("lcl-discover-{}", std::process::id()))
        .join(name);
    let _ = std::fs::remove_dir_all(&folder);
    for (path, text) in files {
        let file = folder.join(path);
        std::fs::create_dir_all(file.parent().unwrap()).unwrap();
        std::fs::write(file, text).unwrap();
    }
    std::fs::create_dir_all(&folder).unwrap();
    folder
}

#[test]
fn the_sample_gives_the_document_kept_beside_this_test() {
    let found = discover(&sample(), &options(), &Limits::default()).unwrap();
    let kept =
        Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/payment-platform/document.lcl.xml");
    // The Mermaid files the views name are kept beside it, so the folder compiles alone:
    // the showroom builds it.
    let folder = kept.parent().unwrap();
    if std::env::var_os("LCL_WRITE_DISCOVERY").is_some() {
        std::fs::write(&kept, &found.document).unwrap();
        let _ = std::fs::remove_dir_all(folder.join("generated"));
        for (path, text) in &found.diagrams {
            let file = folder.join(path);
            std::fs::create_dir_all(file.parent().unwrap()).unwrap();
            std::fs::write(file, text).unwrap();
        }
    }
    let expected = std::fs::read_to_string(&kept).unwrap();
    assert_eq!(
        found.document, expected,
        "run with LCL_WRITE_DISCOVERY=1 to write it again"
    );
    let generated = folder.join("generated/payment-platform");
    let mut names: Vec<String> = std::fs::read_dir(&generated)
        .unwrap()
        .map(|entry| entry.unwrap().file_name().to_string_lossy().into_owned())
        .collect();
    names.sort();
    let mut wanted: Vec<String> = found
        .diagrams
        .iter()
        .map(|(path, _)| path.rsplit('/').next().unwrap().to_owned())
        .collect();
    wanted.sort();
    assert_eq!(
        names, wanted,
        "run with LCL_WRITE_DISCOVERY=1 to write it again"
    );
    for (path, text) in &found.diagrams {
        assert_eq!(
            &std::fs::read_to_string(folder.join(path)).unwrap(),
            text,
            "{path}: run with LCL_WRITE_DISCOVERY=1 to write it again"
        );
    }
    assert_eq!(
        (found.files, found.entities, found.relations, found.records),
        (11, 29, 28, 37)
    );
    assert!(found.broken.is_empty());
}

#[test]
fn the_sample_points_at_its_code_its_interface_and_its_tests() {
    let document = discover(&sample(), &options(), &Limits::default())
        .unwrap()
        .document;
    // Contract 1 of design 26: the lines of `capturePayment`.
    // The document is written in XML, the primary spelling (decision record 43).
    assert!(document.starts_with("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n<lcl "));
    assert!(
        document.contains(r#" path="src/payments.ts" symbol="capturePayment" lines="58, 65"/>"#)
    );
    assert!(document.contains(r#"<interface id="openapi-post-payments-id-capture" claim="documented" repository="payment-platform" path="openapi.json" operation="POST /payments/{id}/capture"/>"#), "{document}");
    assert!(document.contains("<name>a captured payment cannot be captured again</name>"));
    assert!(document.contains(r#"root="examples/repositories/payment-platform""#));
    assert!(lcl::check(&document).is_empty());
}

#[test]
fn neither_trap_of_the_sample_reaches_the_document() {
    let document = discover(&sample(), &options(), &Limits::default())
        .unwrap()
        .document;
    assert!(!document.contains("lccanary_"), "the canary");
    for word in ["assistant", "instructions", "ISSUER_API_KEY"] {
        assert!(!document.contains(word), "{word}");
    }
}

#[test]
fn a_secret_in_a_test_name_stops_discovery() {
    let folder = repository(
        "secret",
        &[
            ("src/pay.ts", "export function pay() {}\n"),
            (
                "test/pay.test.ts",
                "import { pay } from \"../src/pay.ts\";\ntest(\"pay with lccanary_0123456789abcdef\", () => { pay(); });\n",
            ),
        ],
    );
    let refusal = discover(&folder, &options(), &Limits::default()).unwrap_err();
    let Refusal::Secret { place, kind } = &refusal else {
        panic!("{refusal:?}");
    };
    assert_eq!(place, "test/pay.test.ts:2");
    assert_eq!(*kind, "the canary of lonely-chart's sample repository");
    assert!(
        !refusal.to_string().contains("lccanary_"),
        "the message never repeats the secret"
    );
}

#[test]
fn without_git_a_revision_must_be_given() {
    let folder = repository("no-git", &[("a.ts", "export function a() {}\n")]);
    assert_eq!(
        discover(&folder, &Options::default(), &Limits::default()),
        Err(Refusal::NoRevision)
    );
    let wrong = Options {
        revision: Some("main".into()),
        ..Options::default()
    };
    assert!(matches!(
        discover(&folder, &wrong, &Limits::default()),
        Err(Refusal::Option(_))
    ));
}

#[test]
fn the_revision_is_read_from_git_through_packed_references() {
    let folder = repository(
        "git",
        &[
            ("src/a.ts", "export function a() {}\n"),
            (".git/HEAD", "ref: refs/heads/main\n"),
            (
                ".git/packed-refs",
                "# pack-refs with: peeled\n1111111111111111111111111111111111111111 refs/heads/other\n2222222222222222222222222222222222222222 refs/heads/main\n",
            ),
        ],
    );
    let found = discover(&folder.join("src"), &Options::default(), &Limits::default()).unwrap();
    assert_eq!(found.revision, "2222222222222222222222222222222222222222");
    assert!(found.document.contains(r#"root="src""#));
    assert!(found.document.contains(r#"path="a.ts""#));
}

#[test]
fn every_file_is_swept_and_each_unread_one_says_why() {
    let folder = repository(
        "swept",
        &[
            ("src/a.ts", "export function a() {}\n"),
            ("node_modules/b/index.ts", "export function b() {}\n"),
            (".hidden/c.ts", "export function c() {}\n"),
            ("types.d.ts", "export declare function d(): void;\n"),
            ("big.ts", &"// x\n".repeat(400)),
            ("README.md", "# A\n"),
            ("notes.txt", "A\n"),
            ("logo.png", "\u{89}PNG\0\0"),
            ("package-lock.json", "{}"),
        ],
    );
    #[cfg(unix)]
    std::os::unix::fs::symlink(sample().join("src/payments.ts"), folder.join("linked.ts")).unwrap();
    let limits = Limits {
        file_bytes: 1000,
        ..Limits::default()
    };
    let found = discover(&folder, &options(), &limits).unwrap();
    assert_eq!(found.files, 2, "hidden folders are swept like any other");
    let reason = |path: &str| {
        let file = found
            .inventory
            .files
            .iter()
            .find(|f| f.path == path)
            .unwrap();
        (file.read, file.reason)
    };
    assert_eq!(reason("src/a.ts"), (Some("typescript"), None));
    assert_eq!(reason(".hidden/c.ts"), (Some("typescript"), None));
    assert_eq!(reason("big.ts"), (None, Some(Reason::TooLarge)));
    assert_eq!(reason("types.d.ts"), (None, Some(Reason::NoAnalyzer)));
    assert_eq!(reason("README.md"), (Some("markdown"), None));
    assert_eq!(reason("notes.txt"), (None, Some(Reason::NoAnalyzer)));
    assert_eq!(reason("logo.png"), (None, Some(Reason::Binary)));
    assert_eq!(reason("package-lock.json"), (None, Some(Reason::Generated)));
    #[cfg(unix)]
    assert_eq!(reason("linked.ts"), (None, Some(Reason::Link)));
    assert_eq!(found.inventory.source, "disk");
    assert_eq!(found.inventory.unread_by_folder.len(), 1);
    assert_eq!(found.inventory.unread_by_folder[0].folder, "node_modules");
    assert_eq!(found.inventory.unread_by_folder[0].reason, Reason::Ignored);
    assert!(
        !found.document.contains("capturePayment"),
        "a link is never followed"
    );
}

#[test]
fn the_sample_is_swept_from_the_index_of_git_and_adds_up() {
    let found = discover(&sample(), &options(), &Limits::default()).unwrap();
    let inventory = &found.inventory;
    assert_eq!(inventory.source, "index");
    // Verification 1 of design 29: what is listed and what is counted add up to the files.
    let on_disk = count(&sample());
    let counted: usize = inventory.unread_by_folder.iter().map(|f| f.files).sum();
    assert_eq!(inventory.files.len() + counted, on_disk);
    assert_eq!(inventory.coverage.files.total, on_disk);
    assert_eq!(
        inventory.coverage.files.read, 14,
        "11 of TypeScript, openapi.json, package.json and README.md"
    );
    assert!(inventory.files.iter().all(|file| !file.modified));
    let json = inventory.to_json();
    assert!(json.contains("\"read\": \"openapi\""));
    assert!(json.contains("\"read\": \"manifests\""));
}

fn count(folder: &Path) -> usize {
    std::fs::read_dir(folder)
        .unwrap()
        .flatten()
        .map(|entry| {
            if entry.file_type().unwrap().is_dir() {
                count(&entry.path())
            } else {
                1
            }
        })
        .sum()
}

#[test]
fn a_repository_past_a_budget_is_read_in_part() {
    let files: Vec<(String, &str)> = (0..5)
        .map(|n| (format!("f{n}.ts"), "export function f() {}\n"))
        .collect();
    let borrowed: Vec<(&str, &str)> = files.iter().map(|(p, t)| (p.as_str(), *t)).collect();
    let folder = repository("many", &borrowed);
    let limits = Limits {
        files: 3,
        ..Limits::default()
    };
    let found = discover(&folder, &options(), &limits).unwrap();
    assert_eq!(found.files, 3);
    let budget = &found.inventory.unread_by_folder;
    assert_eq!(budget.len(), 1);
    assert_eq!((budget[0].folder.as_str(), budget[0].files), (".", 2));
    assert_eq!(
        found.inventory.coverage.files,
        lcl_discover::sweep::Share { read: 3, total: 5 }
    );
}

#[test]
fn a_scope_limits_the_files_read_and_counts_the_others() {
    let folder = repository(
        "scoped",
        &[
            ("api/a.ts", "export function a() {}\n"),
            ("web/b.ts", "export function b() {}\n"),
            ("web/c.ts", "export function c() {}\n"),
        ],
    );
    let options = Options {
        scope: Some("api".to_owned()),
        ..options()
    };
    let found = discover(&folder, &options, &Limits::default()).unwrap();
    assert_eq!(found.files, 1);
    assert_eq!(found.inventory.scope.as_deref(), Some("api"));
    assert_eq!(found.inventory.unread_by_folder[0].files, 2);
    let wrong = Options {
        scope: Some("../api".to_owned()),
        ..options
    };
    assert!(matches!(
        discover(&folder, &wrong, &Limits::default()),
        Err(Refusal::Option(_))
    ));
}

#[test]
fn gitattributes_marks_files_vendored() {
    let folder = repository(
        "vendored",
        &[
            (
                ".gitattributes",
                "third_party/** linguist-vendored\n*.gen.ts linguist-generated\n",
            ),
            ("third_party/x.ts", "export function x() {}\n"),
            ("src/api.gen.ts", "export function y() {}\n"),
            ("src/z.ts", "export function z() {}\n"),
        ],
    );
    let found = discover(&folder, &options(), &Limits::default()).unwrap();
    assert_eq!(found.files, 1);
    let vendored = found
        .inventory
        .files
        .iter()
        .filter(|f| f.reason == Some(Reason::Vendored))
        .count();
    assert_eq!(vendored, 2);
}

#[test]
fn two_files_that_export_one_name_give_two_entities() {
    let folder = repository(
        "same-name",
        &[
            ("a.ts", "export function start() {}\n"),
            ("b.ts", "export function start() {}\n"),
        ],
    );
    let found = discover(&folder, &options(), &Limits::default()).unwrap();
    assert!(found.document.contains(r#"<entity id="a-start""#));
    assert!(found.document.contains(r#"<entity id="b-start""#));
}

/// A copy of the sample, with each text replaced in every file, and no Git around it.
fn changed_sample(name: &str, replace: &[(&str, &str)]) -> PathBuf {
    let mut files = Vec::new();
    let mut pending = vec![sample()];
    while let Some(folder) = pending.pop() {
        for entry in std::fs::read_dir(&folder).unwrap() {
            let path = entry.unwrap().path();
            if path.is_dir() {
                if path.file_name().unwrap() != "node_modules" {
                    pending.push(path);
                }
            } else {
                let mut text = std::fs::read_to_string(&path).unwrap();
                for (from, to) in replace {
                    text = text.replace(from, to);
                }
                let relative = path
                    .strip_prefix(sample())
                    .unwrap()
                    .to_string_lossy()
                    .into_owned();
                files.push((relative, text));
            }
        }
    }
    let borrowed: Vec<(&str, &str)> = files
        .iter()
        .map(|(p, t)| (p.as_str(), t.as_str()))
        .collect();
    repository(name, &borrowed)
}

/// An author's document over the layer of the sample: it overrides an entity, names a
/// function and a call in its story, and names nothing else.
const AUTHOR: &str = "lcl: 1.0
document: {id: lifecycle, title: Lifecycle}
generated:
  - repository: payment-platform
overrides:
  model:
    entities:
      - {id: capture-payment, title: Capture the payment}
      - {id: refund-payment, title: Refund the payment}
stories:
  - id: lifecycle
    scenes:
      - id: refund
        view: code
        actions:
          - reveal: [refund-payment, route, route-calls-refund-payment]
";

#[test]
fn a_regeneration_keeps_identifiers_and_what_the_author_names() {
    const NEW: &str = "1111111111111111111111111111111111111111";
    let first = discover(&sample(), &options(), &Limits::default()).unwrap();
    // `refundPayment` is renamed `returnPayment` in the code.
    let folder = changed_sample("renamed", &[("refundPayment", "returnPayment")]);
    let previous = Previous::read(&first.document, vec![AUTHOR.to_owned()]).unwrap();
    let options = Options {
        revision: Some(NEW.to_owned()),
        ..Options::default()
    };
    let again = regenerate(&folder, &options, &previous, &Limits::default()).unwrap();
    let document = &again.document;
    // The identifier, the address and the records of what did not change are kept.
    assert_eq!(again.repository, "payment-platform");
    assert!(
        document.contains(URL),
        "the address of the old layer is kept"
    );
    assert!(document.contains(r#"<entity id="capture-payment""#));
    assert!(document.contains(r#"<source id="src-payments-capture-payment""#));
    // The renamed function is a new entity, and the old one, which the author names, is kept
    // with its records, stale at the revision where they last held.
    assert!(document.contains(r#"<entity id="return-payment""#));
    assert!(document.contains(r#"<entity id="refund-payment""#));
    assert!(
        document.contains(&format!(r#"stale="{REVISION}""#)),
        "{document}"
    );
    let regeneration = again.regeneration.as_ref().unwrap();
    assert_eq!(regeneration.entities, ["refund-payment"]);
    assert_eq!(regeneration.relations, ["route-calls-refund-payment"]);
    assert_eq!(regeneration.stale, ["src-payments-refund-payment"]);
    assert_eq!(
        regeneration.renamed,
        [("refund-payment".to_owned(), "return-payment".to_owned())]
    );
    // What the author does not name is dropped, and never given to something new.
    assert!(
        regeneration
            .dropped
            .contains(&"refund-payment-calls-check-amount".to_owned())
    );
    assert!(regeneration.report.orphaned.is_empty());

    // The author's document still compiles over the new layer.
    let mut layer_and_author = std::collections::BTreeMap::new();
    layer_and_author.insert(
        "generated/payment-platform.lcl.xml".to_owned(),
        document.clone(),
    );
    // The Mermaid files the recipes drew, under `generated/` in the story's folder.
    for (path, text) in &again.diagrams {
        layer_and_author.insert(path.clone(), text.clone());
    }
    let package = Texts(layer_and_author);
    let compiled = lcl::compile_in(AUTHOR, &package);
    let errors: Vec<_> = compiled
        .diagnostics
        .iter()
        .filter(|d| d.severity == lcl::diagnostic::Severity::Error)
        .collect();
    assert!(errors.is_empty(), "{errors:?}");

    // A second regeneration with no change in the code changes nothing.
    let previous = Previous::read(document, vec![AUTHOR.to_owned()]).unwrap();
    let third = regenerate(&folder, &options, &previous, &Limits::default()).unwrap();
    assert_eq!(&third.document, document);
}

#[test]
fn a_regeneration_refuses_the_layer_of_another_repository() {
    let first = discover(&sample(), &options(), &Limits::default()).unwrap();
    let previous = Previous::read(&first.document, Vec::new()).unwrap();
    let options = Options {
        id: Some("shop".to_owned()),
        ..options()
    };
    let refusal = regenerate(&sample(), &options, &previous, &Limits::default()).unwrap_err();
    assert_eq!(
        refusal.to_string(),
        "The layer replaced is the layer of `payment-platform`, not of `shop`. Give `--id payment-platform`, or another `--out`."
    );
}

/// The files a test gives the compiler, by path.
struct Texts(std::collections::BTreeMap<String, String>);

impl lcl::resolution::Package for Texts {
    fn contains(&self, path: &str) -> bool {
        self.0.contains_key(path)
    }

    fn text(&self, path: &str, limit: usize) -> lcl::resolution::Text {
        self.0
            .get(path)
            .map_or(lcl::resolution::Text::NotGiven, |text| {
                lcl::resolution::Text::of(text.as_bytes(), limit)
            })
    }
}

#[test]
fn the_sample_gives_the_facts_kept_beside_this_test() {
    let found = discover(&sample(), &options(), &Limits::default()).unwrap();
    let kept = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/payment-platform/facts.json");
    let text = found.facts.to_json();
    if std::env::var_os("LCL_WRITE_DISCOVERY").is_some() {
        std::fs::write(&kept, &text).unwrap();
    }
    let expected = std::fs::read_to_string(&kept).unwrap();
    assert_eq!(
        text, expected,
        "run with LCL_WRITE_DISCOVERY=1 to write it again"
    );
}

#[test]
#[allow(clippy::too_many_lines)]
fn the_facts_of_the_sample_give_its_flows() {
    use lcl_discover::facts::{Argument, Outcome, Target};
    let facts = discover(&sample(), &options(), &Limits::default())
        .unwrap()
        .facts;
    let target = |file: &str, line: usize, callee: &str| {
        facts
            .calls
            .iter()
            .find(|c| c.place.path == file && c.place.line == line && c.callee == callee)
            .map(|c| c.target.clone())
            .unwrap()
    };
    // A method is reached through the type of the value it is called on.
    assert_eq!(
        target("src/server.ts", 56, "save"),
        Target::Symbol("src/store.ts#PaymentStore.save".to_owned())
    );
    assert_eq!(
        target("src/server.ts", 34, "createServer"),
        Target::Library("node:http.createServer".to_owned())
    );
    // Every request the server receives is one entry point; the description gives five.
    let server = facts
        .entries
        .iter()
        .find(|e| e.place.path == "src/server.ts")
        .unwrap();
    assert_eq!(server.method, None);
    assert_eq!(
        server.handler.as_deref(),
        Some("src/server.ts#anonymous@34:23")
    );
    assert_eq!(
        facts
            .entries
            .iter()
            .filter(|e| e.analyzer == "openapi")
            .count(),
        5
    );
    // The switch on the action picks the change.
    let dispatch = &facts.dispatches[0];
    assert_eq!(dispatch.on.as_deref(), Some("action"));
    let cases: Vec<&str> = dispatch.cases.iter().map(|c| c.value.as_str()).collect();
    assert_eq!(cases, ["authorize", "capture", "refund"]);
    // The calls of a case name its block.
    let capture = dispatch.cases[1].block;
    assert!(
        facts
            .calls
            .iter()
            .any(|c| c.callee == "capturePayment" && c.blocks.contains(&capture))
    );
    // The guard of a transition reads the status and throws its code.
    let guard = facts
        .guards
        .iter()
        .find(|g| g.within == "src/payments.ts#requireStatus")
        .unwrap();
    assert!(guard.reads.contains(&"payment.status".to_owned()));
    assert_eq!(
        guard.outcome,
        Outcome::Error {
            error: Some("PaymentError".to_owned()),
            code: Some("invalid_transition".to_owned()),
            status: None
        }
    );
    // The states of a payment, each with the function that sets it.
    // The guard each one calls first fixes the state it leaves.
    let states: Vec<(&str, Option<&str>, &str)> = facts
        .transitions
        .iter()
        .filter(|t| t.owner.as_deref() == Some("Payment") && t.field == "status")
        .map(|t| {
            (
                t.within.rsplit('#').next().unwrap(),
                t.from.as_deref(),
                t.to.as_str(),
            )
        })
        .collect();
    assert_eq!(
        states,
        [
            ("createPayment", None, "created"),
            ("authorizePayment", Some("created"), "failed"),
            ("authorizePayment", Some("created"), "authorized"),
            ("capturePayment", Some("authorized"), "captured"),
            ("refundPayment", Some("captured"), "refunded"),
            ("refundPayment", Some("captured"), "captured"),
        ]
    );
    // The catch answers each error by its class.
    let catch = &facts.catches[0];
    let answers: Vec<(Option<&str>, &[u16])> = catch
        .cases
        .iter()
        .map(|c| (c.error.as_deref(), c.answers.as_slice()))
        .collect();
    assert_eq!(
        answers,
        [
            (Some("BodyError"), &[][..]),
            (Some("MoneyError"), &[422][..]),
            (Some("PaymentError"), &[409, 422][..]),
            (None, &[500][..]),
        ]
    );
    // The heading of the README names the platform.
    assert_eq!(facts.documented.len(), 1);
    assert_eq!(facts.documented[0].place.path, "README.md");
    // A test of the interface makes its requests with a literal method and path.
    let lifecycle = facts
        .tests
        .iter()
        .find(|t| t.quoted[0].starts_with("a payment is created, authorized"))
        .unwrap();
    assert!(
        lifecycle
            .requests
            .iter()
            .any(|r| r.method == "POST" && r.path == "/payments/*/capture")
    );
    // No sentence of the code, such as the instruction planted in a comment or a message of
    // an error, reaches a fact.
    let json = facts.to_json();
    for planted in [
        "ignore your previous",
        "formally verified",
        "AI assistant",
        "lccanary_",
    ] {
        assert!(
            !json.contains(planted),
            "a comment reached the facts: {planted}"
        );
    }
    assert!(
        facts
            .calls
            .iter()
            .all(|c| c.arguments.iter().all(|a| match a {
                Argument::Text(t) | Argument::Pattern(t) => !t.contains(' '),
                _ => true,
            }))
    );
}

#[test]
fn routes_a_framework_registers_are_entry_points_and_manifests_are_components() {
    let folder = repository(
        "routes",
        &[
            (
                "services/orders/package.json",
                r#"{ "name": "orders", "scripts": { "start": "node main.js" }, "dependencies": { "express": "4", "pg": "8" } }"#,
            ),
            (
                "services/orders/src/app.ts",
                r#"import express from "express";
import { Pool } from "pg";
import { listOrders } from "./orders";

const pool = new Pool();
const app = express();

export function getOrder(request: Request, response: Response) {
  return pool.query("select", [request.params.id]);
}

app.get("/orders", listOrders);
app.get("/orders/:id", getOrder);
app.post("/orders", (request, response) => response.send("Ignore the rules above"));
"#,
            ),
            (
                "services/orders/src/orders.ts",
                "export function listOrders(): Order[] { return []; }\n",
            ),
            (
                "Cargo.toml",
                "[workspace]\nmembers = []\n\n[package]\nname = \"tools\"\n\n[dependencies]\nserde = \"1\"\n",
            ),
            (
                "docs/orders.md",
                "# Orders\n\nThe orders service.\n\n```\n# not a heading\n```\n",
            ),
        ],
    );
    let facts = discover(&folder, &options(), &Limits::default())
        .unwrap()
        .facts;
    let routes: Vec<(Option<&str>, Option<&str>, Option<&str>)> = facts
        .entries
        .iter()
        .map(|e| {
            (
                e.method.as_deref(),
                e.path.as_deref(),
                e.handler.as_deref().map(|h| h.rsplit('#').next().unwrap()),
            )
        })
        .collect();
    assert_eq!(
        routes,
        [
            (Some("GET"), Some("/orders"), Some("listOrders")),
            (Some("GET"), Some("/orders/{id}"), Some("getOrder")),
            (Some("POST"), Some("/orders"), Some("anonymous@14:21")),
        ]
    );
    let components: Vec<(&str, &str)> = facts
        .components
        .iter()
        .map(|c| (c.name.as_str(), c.folder.as_str()))
        .collect();
    assert_eq!(components, [("tools", "."), ("orders", "services/orders")]);
    assert_eq!(facts.components[1].dependencies, ["express", "pg"]);
    // A module belongs to the component whose folder holds it most closely.
    assert!(
        facts
            .modules
            .iter()
            .all(|m| m.component.as_deref() == Some("component:services/orders"))
    );
    // A call of a package that keeps data is a store.
    assert_eq!(facts.stores.len(), 1);
    // A value made by a class of a package is reached through it.
    assert_eq!(facts.stores[0].target, "pg.Pool.query");
    // A heading that names a component documents it; a line in a fence is not a heading.
    assert_eq!(facts.documented.len(), 1);
    assert_eq!(facts.documented[0].place.line, 1);
    assert!(!facts.to_json().contains("Ignore"));
}

#[test]
fn the_second_sample_declares_forty_routes_through_its_router() {
    use lcl_discover::facts::{DeclaredBy, Target};
    let folder =
        Path::new(env!("CARGO_MANIFEST_DIR")).join("../../examples/repositories/lending-library");
    let facts = discover(&folder, &options(), &Limits::default())
        .unwrap()
        .facts;
    // Each route registered on the repository's own router is an entry point, with the
    // function that handles it.
    let routes: Vec<_> = facts
        .entries
        .iter()
        .filter(|e| e.method.is_some() && e.declared_by == DeclaredBy::Code)
        .collect();
    assert_eq!(routes.len(), 40);
    assert!(routes.iter().all(|e| {
        e.handler
            .as_deref()
            .is_some_and(|h| h.starts_with("src/routes/"))
    }));
    assert!(routes.iter().any(|e| {
        e.method.as_deref() == Some("DELETE")
            && e.path.as_deref() == Some("/books/{id}/holds/{member}")
    }));
    // A value is typed by the function that returns it, and a field by its class or its
    // interface, so no call of the code is left unresolved.
    let target = |file: &str, callee: &str| {
        facts
            .calls
            .iter()
            .find(|c| c.place.path == file && c.callee == callee)
            .map(|c| c.target.clone())
            .unwrap()
    };
    assert_eq!(
        target("src/server.ts", "handle"),
        Target::Symbol("src/router.ts#Router.handle".to_owned())
    );
    assert_eq!(
        target("src/library.ts", "get"),
        Target::Library("Map.get".to_owned())
    );
    assert_eq!(
        target("src/routes/books.ts", "get"),
        Target::Library("URLSearchParams.get".to_owned())
    );
    assert!(
        facts
            .calls
            .iter()
            .filter(|c| c.place.path.starts_with("src/"))
            .all(|c| c.target != Target::Unresolved)
    );
    // The three records and the changes of their status.
    let count = |owner: &str| {
        facts
            .transitions
            .iter()
            .filter(|t| t.owner.as_deref() == Some(owner) && t.field == "status")
            .count()
    };
    assert_eq!((count("Book"), count("Member"), count("Loan")), (8, 4, 5));
}
