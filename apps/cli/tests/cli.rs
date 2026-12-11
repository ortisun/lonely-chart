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
    let file = folder.join("document.lcl");
    std::fs::write(&file, bytes).expect("the file is written");
    file.to_string_lossy().into_owned()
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
    assert!(help.contains("build and serve arrive"), "{help}");
}

#[test]
fn refuses_a_command_that_is_not_built() {
    let output = run(&["build"]);
    assert_eq!(output.status.code(), Some(2));
}

#[test]
fn validate_shows_an_error_where_it_is_and_ends_with_status_1() {
    let output = run(&[
        "validate",
        "tests/fixtures/invalid/26-dangling-reference/document.lcl",
    ]);
    assert_eq!(output.status.code(), Some(1));
    assert_eq!(
        stdout(&output),
        "error[LCL-R001]: Nothing in this document is named `validaton`. Did you mean `validation`?
  --> tests/fixtures/invalid/26-dangling-reference/document.lcl:28:21
   |
28 |           - reveal: validaton
   |                     ^^^^^^^^^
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
    assert!(
        text.ends_with("Checked 12 files: 0 errors, 1 warning, 1 info.\n"),
        "{text}"
    );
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
    assert!(stderr(&output).starts_with("There is no `.lcl` file in `docs/reference`."));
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
