//! Discovery on the sample repository and on small repositories made by each test.

use std::path::{Path, PathBuf};

use lcl_discover::regenerate::Previous;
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
    if std::env::var_os("LCL_WRITE_DISCOVERY").is_some() {
        std::fs::write(&kept, &found.document).unwrap();
    }
    let expected = std::fs::read_to_string(&kept).unwrap();
    assert_eq!(
        found.document, expected,
        "run with LCL_WRITE_DISCOVERY=1 to write it again"
    );
    assert_eq!(
        (found.files, found.entities, found.relations, found.records),
        (11, 15, 18, 35)
    );
    assert!(found.skipped.is_empty() && found.broken.is_empty());
}

#[test]
fn the_sample_points_at_its_code_its_interface_and_its_tests() {
    let document = discover(&sample(), &options(), &Limits::default())
        .unwrap()
        .document;
    // Contract 1 of design 26: the lines of `capturePayment`.
    // The document is written in XML, the primary spelling (decision record 42).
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
fn links_tools_folders_and_large_files_are_not_read() {
    let folder = repository(
        "skipped",
        &[
            ("src/a.ts", "export function a() {}\n"),
            ("node_modules/b/index.ts", "export function b() {}\n"),
            (".hidden/c.ts", "export function c() {}\n"),
            ("types.d.ts", "export declare function d(): void;\n"),
            ("big.ts", &"// x\n".repeat(400)),
        ],
    );
    #[cfg(unix)]
    std::os::unix::fs::symlink(sample().join("src/payments.ts"), folder.join("linked.ts")).unwrap();
    let limits = Limits {
        file_bytes: 1000,
        ..Limits::default()
    };
    let found = discover(&folder, &options(), &limits).unwrap();
    assert_eq!(found.files, 1);
    assert_eq!(found.skipped.len(), 1);
    assert_eq!(found.skipped[0].path, "big.ts");
    assert!(
        !found.document.contains("capturePayment"),
        "a link is never followed"
    );
}

#[test]
fn a_repository_past_a_limit_is_refused() {
    let files: Vec<(String, &str)> = (0..5)
        .map(|n| (format!("f{n}.ts"), "export function f() {}\n"))
        .collect();
    let borrowed: Vec<(&str, &str)> = files.iter().map(|(p, t)| (p.as_str(), *t)).collect();
    let folder = repository("many", &borrowed);
    let limits = Limits {
        files: 3,
        ..Limits::default()
    };
    assert!(matches!(
        discover(&folder, &options(), &limits),
        Err(Refusal::Limit(_))
    ));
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
