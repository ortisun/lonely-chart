//! The command line as a person runs it: the binary, its arguments and its output.

use std::process::{Command, Output};

fn run(arguments: &[&str]) -> Output {
    Command::new(env!("CARGO_BIN_EXE_lonely-chart"))
        .args(arguments)
        .output()
        .expect("the binary runs")
}

#[test]
fn prints_the_version_of_the_workspace() {
    let output = run(&["--version"]);
    assert!(output.status.success());
    assert_eq!(
        String::from_utf8_lossy(&output.stdout),
        format!("lonely-chart {}\n", env!("CARGO_PKG_VERSION"))
    );
}

#[test]
fn without_arguments_shows_the_help_and_says_no_command_is_built() {
    let output = run(&[]);
    assert_eq!(output.status.code(), Some(2));
    let help = String::from_utf8_lossy(&output.stderr);
    assert!(help.contains("Usage: lonely-chart"), "{help}");
    assert!(help.contains("No command is built yet"), "{help}");
}

#[test]
fn refuses_an_unknown_command() {
    let output = run(&["validate"]);
    assert_eq!(output.status.code(), Some(2));
}
