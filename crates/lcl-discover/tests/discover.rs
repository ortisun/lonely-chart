//! Discovery on the sample repository and on small repositories made by each test.

use std::path::{Path, PathBuf};

use lcl_discover::{Limits, Options, Refusal, discover};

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
    let kept = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/payment-platform/document.lcl");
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
    assert!(
        document.contains(
            "    path: src/payments.ts\n    symbol: capturePayment\n    lines: [58, 65]\n"
        )
    );
    assert!(document.contains("    kind: interface\n    claim: documented\n    repository: payment-platform\n    path: openapi.json\n    operation: POST /payments/{id}/capture\n"));
    assert!(document.contains("    test:\n      - a captured payment cannot be captured again\n"));
    assert!(document.contains("root: examples/repositories/payment-platform"));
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
    assert!(found.document.contains("root: src"));
    assert!(found.document.contains("path: a.ts"));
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
    assert!(found.document.contains("- id: a-start"));
    assert!(found.document.contains("- id: b-start"));
}
