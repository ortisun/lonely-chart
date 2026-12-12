//! The command `explore`: a repository's own tests run inside the sandbox of the operating
//! system, and the records of the generated layer whose test passed become `test-backed`
//! (design 26, Build step 6; decision record 36).

use std::fmt::Write as _;
use std::path::Path;
use std::process::ExitCode;

use lcl_discover::explore::{self, Exploration, Limits, Outcome, Refusal};
use lcl_discover::sandbox::Kind;

use crate::UNUSABLE_INPUT;
use crate::discover::read_text;

/// Run the tests of the repository in `folder` in the sandbox and rewrite the claims of the
/// layer `out`; with `dry_run`, say what would run and run nothing.
pub fn explore(
    folder: &Path,
    out: Option<&Path>,
    revision: Option<&str>,
    dry_run: bool,
) -> ExitCode {
    let Some(target) = out else {
        eprintln!(
            "error: `explore` rewrites the claims of a generated layer: name it with `--out`."
        );
        return ExitCode::from(UNUSABLE_INPUT);
    };
    let layer = match read_text(target) {
        Ok(text) => text,
        Err(why) => {
            eprintln!("error: `{}` cannot be read: {why}.", target.display());
            return ExitCode::from(UNUSABLE_INPUT);
        }
    };
    let prepared = match explore::prepare(folder, &layer, revision) {
        Ok(prepared) => prepared,
        Err(refusal) => return refused(&refusal),
    };
    let short = &prepared.revision()[..7];
    if dry_run {
        print_plan(&prepared, target);
        return ExitCode::SUCCESS;
    }
    let exploration = match prepared.run(&Limits::default()) {
        Ok(exploration) => exploration,
        Err(refusal) => return refused(&refusal),
    };
    println!(
        "Ran the tests of `{}` at {short} in {}, with no network and nothing outside a copy of the folder: {}.",
        exploration.repository,
        exploration.sandbox.name(),
        counted(&exploration)
    );
    let raised: Vec<String> = exploration
        .checked
        .iter()
        .filter(|c| c.after == "test-backed" && c.before != "test-backed")
        .map(|c| c.id.clone())
        .collect();
    let changed = exploration.checked.iter().any(|c| c.before != c.after);
    if changed && let Err(error) = crate::replace_file(target, exploration.layer.as_bytes()) {
        eprintln!("error: `{}` cannot be written: {error}.", target.display());
        return ExitCode::FAILURE;
    }
    let mut line = String::new();
    match raised.len() {
        0 => {}
        1 => line.push_str("Raised 1 record of evidence to `test-backed`, by a test that passed. "),
        n => {
            let _ = write!(
                line,
                "Raised {n} records of evidence to `test-backed`, each by a test that passed. "
            );
        }
    }
    if changed {
        let _ = write!(line, "Rewrote `{}`.", target.display());
    } else {
        let _ = write!(
            line,
            "Every claim already says what the tests did: `{}` is unchanged.",
            target.display()
        );
    }
    println!("{line}");
    for checked in exploration
        .checked
        .iter()
        .filter(|c| c.outcome != Outcome::Passed)
    {
        let what = match checked.outcome {
            Outcome::Failed => "failed",
            Outcome::Skipped => "was skipped",
            Outcome::NotRun | Outcome::Passed => "did not run",
        };
        let test = format!("`{}` in `{}`", checked.names.join(" > "), checked.path);
        if checked.before == "test-backed" {
            println!(
                "warning: `{}` was `test-backed`, and its test {test} {what}: it is `unverified` again.",
                checked.id
            );
        } else {
            println!(
                "note: `{}` stays `unverified`: its test {test} {what}.",
                checked.id
            );
        }
    }
    if exploration.uncited > 0 {
        println!(
            "{} tests that ran are cited by no record of the layer, and change nothing.",
            exploration.uncited
        );
    }
    ExitCode::SUCCESS
}

/// Say what a run would do: the folder, the command, the variables and the sandbox.
fn print_plan(prepared: &explore::Prepared, target: &Path) {
    let short = &prepared.revision()[..7];
    let plan = prepared.plan();
    println!(
        "Would run the tests of `{}` at {short} in {} and rewrite the claims of `{}`. Nothing was run.",
        prepared.repository(),
        plan.sandbox.name(),
        target.display()
    );
    println!(
        "The folder is copied without `.git` into `{}`, removed after the run, and this runs there:",
        plan.scratch.display()
    );
    let confinement = match plan.sandbox {
        Kind::Seatbelt => "-p <the profile below>",
        Kind::Bubblewrap => "<the arguments below> --",
    };
    println!(
        "  {} {confinement} {}",
        plan.program.display(),
        plan.command.join(" ")
    );
    let variables: Vec<String> = plan
        .environment
        .iter()
        .map(|(name, value)| format!("{name}={value}"))
        .collect();
    println!(
        "The code sees only these variables: {}.",
        variables.join(", ")
    );
    println!("What the sandbox lets it reach:");
    for line in plan.confinement.lines() {
        println!("  {line}");
    }
}

/// "19 passed, 1 failed and 2 skipped", leaving out what is zero but the passed.
fn counted(exploration: &Exploration) -> String {
    let mut parts = vec![format!("{} passed", exploration.passed)];
    parts.push(format!("{} failed", exploration.failed));
    if exploration.skipped > 0 {
        parts.push(format!("{} skipped", exploration.skipped));
    }
    match parts.as_slice() {
        [a, b] => format!("{a} and {b}"),
        [a, b, c] => format!("{a}, {b} and {c}"),
        _ => parts.join(", "),
    }
}

/// Report a refusal: `2` when the input or the machine cannot be used, `1` when the
/// sandbox failed its check or the tests gave no result.
fn refused(refusal: &Refusal) -> ExitCode {
    eprintln!("error: {refusal}");
    match refusal {
        Refusal::Breached(_) | Refusal::Failed(_) => ExitCode::FAILURE,
        Refusal::Unreadable(_) | Refusal::NoSandbox(_) | Refusal::Revision { .. } => {
            ExitCode::from(UNUSABLE_INPUT)
        }
    }
}
