//! The command `explore`: a repository's own tests run inside the sandbox of the operating
//! system, and the records of the generated layer whose test passed become `test-backed`
//! (design 26, Build step 6; decision record 36). With `--capture`, the running application
//! is captured by a headless Chromium in the same sandbox, and what it was seen doing becomes
//! records of kind `capture`, `observed`, with a picture of each page (decision record 48).

use std::fmt::Write as _;
use std::io::{self, BufRead, IsTerminal};
use std::path::Path;
use std::process::ExitCode;

use lcl_discover::explore::capture::{self, Browser};
use lcl_discover::explore::{self, Exploration, Limits, Outcome, Refusal};
use lcl_discover::sandbox::Kind;

use crate::UNUSABLE_INPUT;
use crate::discover::read_text;

/// What `--capture` asks for: the browser named with `--browser`, and the pages.
pub struct Capture<'a> {
    /// The browser `--browser` names.
    pub browser: Option<&'a Path>,
    /// The paths `--page` gives, `/` when none.
    pub pages: Vec<String>,
}

/// How `explore` may run the repository's code: by the person's answer, without a question,
/// or not at all.
#[derive(Clone, Copy, PartialEq, Eq, Debug)]
pub enum Consent {
    /// Say what would run, ask on the terminal, and run only on `y` or `yes`.
    Ask,
    /// `--yes`: run without a question, as a script or continuous integration does.
    Given,
    /// `--dry-run`: say what would run, and run nothing.
    DryRun,
}

/// Run the tests of the repository in `folder` in the sandbox and rewrite the claims of the
/// layer `out`, then, with `capture`, capture the running application. `consent` says
/// whether to ask first, to run without asking, or only to say what would run.
pub fn explore(
    folder: &Path,
    out: Option<&Path>,
    revision: Option<&str>,
    consent: Consent,
    capture: Option<Capture>,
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
    let capturing = match capture.map(|capture| check_capture(&prepared, capture)) {
        None => None,
        Some(Ok(checked)) => Some(checked),
        Some(Err(refusal)) => return refused(&refusal),
    };
    if let Some(stop) = consented(&prepared, target, capturing.as_ref(), consent) {
        return stop;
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
    if let Some((browser, pages)) = &capturing {
        report_tests(&exploration);
        // The tests' claims and the captures are written together, after both ran.
        return captured(
            &prepared,
            &exploration,
            browser,
            pages,
            target,
            &raised,
            changed,
        );
    }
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
    report_tests(&exploration);
    ExitCode::SUCCESS
}

/// Say which records the tests left `unverified`, and how many tests no record cites.
fn report_tests(exploration: &Exploration) {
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
}

/// The browser and the pages of a capture, checked before anything runs: the browser is
/// found, the repository starts with `node <file>`, and each page is a path.
fn check_capture(
    prepared: &explore::Prepared,
    capture: Capture,
) -> Result<(Browser, Vec<String>), Refusal> {
    let browser = Browser::find(capture.browser)?;
    capture::entry(prepared.folder())?;
    let pages = if capture.pages.is_empty() {
        vec!["/".to_owned()]
    } else {
        capture.pages
    };
    for page in &pages {
        let operation = format!("GET {page}");
        if !lcl::evidence::is_operation(&operation)
            || page.contains(['?', '#'])
            || page.contains("/../")
            || page.ends_with("/..")
        {
            return Err(Refusal::Unreadable(format!(
                "`--page` takes a path of the application from `/`, with no query, such as `/checkout`, and `{page}` is not one."
            )));
        }
    }
    Ok((browser, pages))
}

/// The folder of the story the layer `target` is read from, and the folder under it that
/// the pictures go to, as the records name it: `generated/captures` beside a layer of
/// `generated/`, `captures` beside a document of its own.
fn pictures_of(target: &Path) -> (std::path::PathBuf, String) {
    let folder = target
        .parent()
        .filter(|parent| !parent.as_os_str().is_empty())
        .unwrap_or(Path::new("."));
    if lcl::layers::is_layer(&target.to_string_lossy()) {
        let story = folder
            .parent()
            .filter(|parent| !parent.as_os_str().is_empty())
            .unwrap_or(Path::new("."));
        (
            story.to_path_buf(),
            format!("{}/captures", lcl::layers::FOLDER),
        )
    } else {
        (folder.to_path_buf(), "captures".to_owned())
    }
}

/// The path of `path` in the story's folder `story` as the report prints it: without `./`
/// when the story is the current folder.
fn shown(story: &Path, path: impl AsRef<Path>) -> std::path::PathBuf {
    if story == Path::new(".") {
        path.as_ref().to_path_buf()
    } else {
        story.join(path)
    }
}

/// Capture the application, then write the pictures and the layer with the tests' claims
/// and the captures.
fn captured(
    prepared: &explore::Prepared,
    exploration: &Exploration,
    browser: &Browser,
    pages: &[String],
    target: &Path,
    raised: &[String],
    changed: bool,
) -> ExitCode {
    let short = &prepared.revision()[..7];
    let (story, pictures) = pictures_of(target);
    let request = capture::Request {
        browser,
        pages: pages.to_vec(),
        pictures,
        time: std::time::Duration::from_secs(180),
    };
    let captured = match prepared.capture(&exploration.layer, &request, &Limits::default()) {
        Ok(captured) => captured,
        Err(refusal) => {
            if changed {
                eprintln!(
                    "note: nothing was written, the claims of the tests either: run `explore` without `--capture` to write them alone."
                );
            }
            return refused(&refusal);
        }
    };
    for picture in &captured.pictures {
        let file = story.join(&picture.path);
        let written = file
            .parent()
            .map_or(Ok(()), std::fs::create_dir_all)
            .and_then(|()| crate::replace_file(&file, &picture.bytes));
        if let Err(error) = written {
            eprintln!("error: `{}` cannot be written: {error}.", file.display());
            return ExitCode::FAILURE;
        }
    }
    let layer_changed = captured.layer != exploration.layer || changed;
    if layer_changed && let Err(error) = crate::replace_file(target, captured.layer.as_bytes()) {
        eprintln!("error: `{}` cannot be written: {error}.", target.display());
        return ExitCode::FAILURE;
    }
    for removed in &captured.removed {
        let file = story.join(removed);
        if std::fs::symlink_metadata(&file).is_ok_and(|metadata| metadata.is_file()) {
            let _ = std::fs::remove_file(&file);
        }
    }
    report_capture(
        &captured,
        pages,
        &exploration.repository,
        short,
        &story,
        raised,
        layer_changed,
        target,
    );
    ExitCode::SUCCESS
}

/// Say what a capture saw and wrote, what it left out, and to look at each picture.
#[allow(clippy::too_many_arguments)]
fn report_capture(
    captured: &capture::Captured,
    pages: &[String],
    repository: &str,
    short: &str,
    story: &Path,
    raised: &[String],
    layer_changed: bool,
    target: &Path,
) {
    let operations: usize = captured.seen.iter().map(|seen| seen.requests.len()).sum();
    let elements = captured
        .seen
        .iter()
        .filter(|seen| seen.selector.is_some())
        .count();
    println!(
        "Captured {} of `{}` at {short} with {} in {}, reaching only the application: {}.",
        pages
            .iter()
            .map(|page| format!("`GET {page}`"))
            .collect::<Vec<_>>()
            .join(", "),
        repository,
        captured.browser,
        captured.sandbox.name(),
        match (elements, operations) {
            (0, _) => "no element was seen sending an operation of the layer".to_owned(),
            (1, 1) => "1 element seen sending 1 operation".to_owned(),
            (1, n) => format!("1 element seen sending {n} operations"),
            (e, n) => format!("{e} elements seen sending {n} operations"),
        }
    );
    let mut line = String::new();
    if !raised.is_empty() {
        let _ = write!(
            line,
            "Raised {} to `test-backed`. ",
            if raised.len() == 1 {
                "1 record".to_owned()
            } else {
                format!("{} records", raised.len())
            }
        );
    }
    if !captured.seen.is_empty() {
        let _ = write!(
            line,
            "{} {} of kind `capture`, `observed`, and {}{}. ",
            if layer_changed {
                "Wrote"
            } else {
                "Found the same"
            },
            if captured.seen.len() == 1 {
                "1 record".to_owned()
            } else {
                format!("{} records", captured.seen.len())
            },
            captured
                .pictures
                .iter()
                .map(|picture| format!("`{}`", shown(story, &picture.path).display()))
                .collect::<Vec<_>>()
                .join(", "),
            if layer_changed { "" } else { " again" },
        );
    }
    if layer_changed {
        let _ = write!(line, "Rewrote `{}`.", target.display());
    } else {
        let _ = write!(line, "`{}` is unchanged.", target.display());
    }
    println!("{line}");
    for skipped in &captured.skipped {
        println!("note: `{}` was left out: {}.", skipped.name, skipped.why);
    }
    if captured.unmatched > 0 {
        println!(
            "{} requests that got an answer match no operation of the layer, and are not written.",
            captured.unmatched
        );
    }
    if captured.blocked > 0 {
        println!(
            "The browser refused {} requests to another address than the application's.",
            captured.blocked
        );
    }
    if !captured.pictures.is_empty() {
        println!(
            "Look at each picture before you share the story: no scan reads what a picture shows, and a page can show a secret."
        );
    }
}

/// Say what a capture would do, after what the tests would.
fn print_capture_plan(
    prepared: &explore::Prepared,
    browser: &Browser,
    pages: &[String],
    target: &Path,
    asking: bool,
) {
    let entry = capture::entry(prepared.folder()).unwrap_or_default();
    let (story, pictures) = pictures_of(target);
    println!(
        "Then a new copy is made, and in the same sandbox `node {entry}` starts with `PORT` set to one free port of localhost, beside `{}` with the Chrome DevTools Protocol on a pipe and no port of its own.",
        browser.program.display()
    );
    println!(
        "The sandbox lets them reach that port only and, on macOS, the service `{}` through which Chromium's processes meet, and read the browser's folder `{}`.",
        capture::SERVICE,
        browser.folder().display()
    );
    println!(
        "The browser loads {} at {} by {} pixels, and clicks each button and link with a `data-test` name, each on a fresh load: a click can change the copy's data.",
        pages
            .iter()
            .map(|page| format!("`GET {page}`"))
            .collect::<Vec<_>>()
            .join(", "),
        capture::WIDTH,
        capture::HEIGHT
    );
    println!(
        "It {} a picture of each page into `{}` and the records of kind `capture` of `{}`.",
        if asking { "writes" } else { "would write" },
        shown(&story, pictures).display(),
        target.display()
    );
}

/// Say what would run and, unless `consent` is [`Consent::Given`], stop: after a dry run with
/// success, without a terminal with a refusal, after any answer but yes with a failure.
/// `None` means run.
fn consented(
    prepared: &explore::Prepared,
    target: &Path,
    capturing: Option<&(Browser, Vec<String>)>,
    consent: Consent,
) -> Option<ExitCode> {
    if consent == Consent::Given {
        return None;
    }
    let asking = consent == Consent::Ask;
    if asking && !io::stdin().is_terminal() {
        eprintln!(
            "error: `explore` runs the code of `{}`, and asks you first, but the standard input is not a terminal. Read what would run with `--dry-run`, then give `--yes` to run it without the question.",
            prepared.repository()
        );
        return Some(ExitCode::from(UNUSABLE_INPUT));
    }
    print_plan(prepared, target, asking);
    if let Some((browser, pages)) = capturing {
        print_capture_plan(prepared, browser, pages, target, asking);
    }
    if !asking {
        return Some(ExitCode::SUCCESS);
    }
    let question = format!(
        "Run the code of `{}` at {} in {}? [y/N] ",
        prepared.repository(),
        &prepared.revision()[..7],
        prepared.plan().sandbox.name()
    );
    if agreed(&question, &mut io::stdin().lock(), &mut io::stderr()) {
        return None;
    }
    println!("Nothing was run, and `{}` is unchanged.", target.display());
    Some(ExitCode::FAILURE)
}

/// Ask `question` on `prompt` and read one line of `input`: only `y` or `yes`, in any case,
/// agrees. An empty line, any other word, the end of the input or an error that stops the
/// reading is a no, so that nothing runs by default.
fn agreed(question: &str, input: &mut impl BufRead, prompt: &mut impl io::Write) -> bool {
    if write!(prompt, "{question}")
        .and_then(|()| prompt.flush())
        .is_err()
    {
        return false;
    }
    let mut line = String::new();
    match input.read_line(&mut line) {
        Ok(0) | Err(_) => {
            let _ = writeln!(prompt);
            false
        }
        Ok(_) => matches!(line.trim().to_ascii_lowercase().as_str(), "y" | "yes"),
    }
}

/// Say what a run would do: the folder, the command, the variables and the sandbox.
fn print_plan(prepared: &explore::Prepared, target: &Path, asking: bool) {
    let short = &prepared.revision()[..7];
    let plan = prepared.plan();
    let (verb, rewrite, after) = if asking {
        ("This runs", "rewrites", "")
    } else {
        ("Would run", "rewrite", " Nothing was run.")
    };
    println!(
        "{verb} the tests of `{}` at {short} in {} and {rewrite} the claims of `{}`.{after}",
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

#[cfg(test)]
mod tests {
    use super::agreed;

    fn answer(typed: &str) -> (bool, String) {
        let mut prompt = Vec::new();
        let agreed = agreed("Run? [y/N] ", &mut typed.as_bytes(), &mut prompt);
        (agreed, String::from_utf8(prompt).unwrap())
    }

    #[test]
    fn only_y_or_yes_runs_the_code() {
        for typed in ["y\n", "Y\n", "yes\n", " YES \r\n", "y"] {
            assert!(answer(typed).0, "{typed:?}");
        }
        for typed in ["\n", "n\n", "no\n", "yep\n", "y es\n", "sim\n", "1\n"] {
            assert!(!answer(typed).0, "{typed:?}");
        }
    }

    #[test]
    fn the_end_of_the_input_is_a_no_on_a_line_of_its_own() {
        assert_eq!(answer(""), (false, "Run? [y/N] \n".to_owned()));
        assert_eq!(answer("y\n"), (true, "Run? [y/N] ".to_owned()));
    }
}
