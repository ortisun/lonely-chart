//! Proposals: what an agent writes through the tool `propose`, and the command `apply` with
//! which a person accepts one (design 29, Decision 7; decision record 49).
//!
//! An agent never changes a document. [`propose`] applies its operations to a copy, refuses
//! them when they leave an error the document did not have, and gives the difference and the
//! [`Proposal`] to write. [`apply`] reads a proposal, refuses it when its document changed
//! since, shows its summary and its difference, and writes the document only when the person
//! ran it without `--dry-run`. Both refuse a proposal that holds text that looks like a
//! secret, which an agent steered by what it read could otherwise carry into a story.

use std::fmt::Write as _;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use lcl::Severity;
use lcl::transaction::proposal::{self, Proposal, summary_problem};
use lcl::transaction::{Operation, Transaction};

use crate::{UNUSABLE_INPUT, report};

/// The most bytes of a proposal that `apply` and the studio read.
const MOST_PROPOSAL: u64 = 16 * 1024 * 1024;

/// A change an agent proposes, before it is written.
pub(crate) struct Proposed {
    /// The proposal to write.
    pub proposal: Proposal,
    /// The difference between the document and the document after the operations.
    pub diff: String,
    /// The diagnostics of the document after the operations.
    pub diagnostics: Vec<lcl::Diagnostic>,
    /// The document after the operations.
    pub after: String,
}

/// Apply `operations` to a copy of the document `file`, shown as `shown` from the folder that
/// holds `proposals/`, and give the proposal to write.
///
/// # Errors
///
/// A sentence for the agent when the document is a generated layer or cannot be read, the
/// summary or the operations are out of form, an operation cannot apply, or the result has
/// more errors than the document had.
pub(crate) fn propose(
    file: &Path,
    shown: &str,
    operations: serde_json::Value,
    summary: &str,
) -> Result<Proposed, String> {
    if lcl::layers::is_layer(&file.to_string_lossy()) {
        return Err(format!(
            "`{shown}` is a generated layer, which `discover` rewrites. Propose the change in the author's document that reads it, which overrides the layer by identifier."
        ));
    }
    if lcl::Syntax::of_path(file).is_none() {
        return Err(format!(
            "`{shown}` is not a document of LCL, `.lcl.xml` or `.lcl`."
        ));
    }
    if let Some(problem) = summary_problem(summary) {
        return Err(format!("The `summary` {problem}."));
    }
    if summary.trim().is_empty() {
        return Err(
            "The `summary` is empty: say in one sentence what the change does, for the person who accepts it.".to_owned(),
        );
    }
    let operations: Vec<Operation> = serde_json::from_value(operations).map_err(|error| {
        format!(
            "The `operations` are not operations of a transaction: {error}. Each is an object such as {{\"op\": \"set\", \"path\": \"document/title\", \"value\": {{\"text\": \"A title\"}}}}."
        )
    })?;
    if operations.is_empty() {
        return Err("There is no operation to propose.".to_owned());
    }
    if let Some((place, kind)) = secret_of(summary, &operations) {
        return Err(format!(
            "{} holds text that looks like {kind}, so nothing was proposed. A proposal is read by people and applied into a story that others play: leave the secret out.",
            capitalized(&place)
        ));
    }
    let before = crate::discover::read_text(file)
        .map_err(|why| format!("`{shown}` cannot be read: {why}."))?;
    let transaction = Transaction::new(operations);
    let applied = lcl::transaction::apply(&before, &transaction).map_err(|refusal| {
        let at = if refusal.operation == 0 {
            String::new()
        } else {
            format!("Operation {} is refused: ", refusal.operation)
        };
        format!("{at}{}", refusal.message)
    })?;
    let (_, old, _) = crate::compile_plan(file, before.as_bytes());
    let (_, new, _) = crate::compile_plan(file, applied.source.as_bytes());
    let errors = |diagnostics: &[lcl::Diagnostic]| {
        diagnostics
            .iter()
            .filter(|diagnostic| diagnostic.severity == Severity::Error)
            .count()
    };
    if errors(&new) > errors(&old) {
        let index = lcl::LineIndex::new(&applied.source);
        let found: String = new
            .iter()
            .filter(|diagnostic| diagnostic.severity == Severity::Error)
            .map(|diagnostic| report::render(Path::new(shown), &applied.source, &index, diagnostic))
            .collect();
        return Err(format!(
            "The operations leave {} where the document has {}, so nothing was proposed. Change them, and check them with `dry_run`.\n{found}",
            report::plural(errors(&new), "error", "errors"),
            errors(&old)
        ));
    }
    let proposal = Proposal {
        version: proposal::VERSION,
        document: shown.to_owned(),
        digest: lcl_package::sha256(before.as_bytes()),
        result: lcl_package::sha256(applied.source.as_bytes()),
        summary: summary.to_owned(),
        operations: transaction.operations,
    };
    Ok(Proposed {
        diff: unified(&before, &applied.source, shown),
        proposal,
        diagnostics: new,
        after: applied.source,
    })
}

/// The path a proposal is written to, from the folder that holds `proposals/`: the name of its
/// document and the start of the digest of its text, so the same proposal has the same name.
pub(crate) fn path_of(proposal: &Proposal) -> String {
    let name = proposal
        .document
        .rsplit('/')
        .next()
        .unwrap_or(&proposal.document);
    let stem = name
        .strip_suffix(".lcl.xml")
        .or_else(|| name.strip_suffix(".lcl"))
        .unwrap_or(name);
    let digest = lcl_package::sha256(proposal.to_json().as_bytes());
    format!("{}/{stem}-{}.json", proposal::FOLDER, &digest[..12])
}

/// The command `apply`: accept the proposal at `path`, or with `dry_run` only show it.
pub fn apply(path: &Path, dry_run: bool) -> ExitCode {
    match accept(path, dry_run) {
        Ok(()) => ExitCode::SUCCESS,
        Err((status, message)) => {
            eprintln!("error: {message}");
            ExitCode::from(status)
        }
    }
}

/// Read the proposal at `path`, at most [`MOST_PROPOSAL`] bytes.
///
/// # Errors
///
/// The sentence that says why the file cannot be read or is not a proposal.
pub(crate) fn read(path: &Path) -> Result<Proposal, String> {
    let metadata = std::fs::metadata(path)
        .map_err(|error| format!("`{}` cannot be read: {error}.", path.display()))?;
    if metadata.len() > MOST_PROPOSAL {
        return Err(format!(
            "`{}` has more than {MOST_PROPOSAL} bytes, more than a proposal holds.",
            path.display()
        ));
    }
    let text = std::fs::read_to_string(path)
        .map_err(|error| format!("`{}` cannot be read: {error}.", path.display()))?;
    Proposal::read(&text).map_err(|why| format!("`{}` cannot be applied. {why}", path.display()))
}

/// Why a proposal is not applied to the text of its document.
#[derive(Debug)]
pub(crate) enum Unapplied {
    /// The document is no longer the one the proposal was written against.
    Changed(String),
    /// The operations do not apply, or give another document than the proposal says.
    Refused(String),
}

impl Unapplied {
    /// The sentence that says why.
    pub(crate) fn message(&self) -> &str {
        match self {
            Self::Changed(message) | Self::Refused(message) => message,
        }
    }
}

/// The document `proposal` gives from `before`, the text of its document shown as `shown`,
/// checked against both of its digests: the one `apply` and **Accept** in the studio write.
///
/// # Errors
///
/// [`Unapplied::Changed`] when `before` is not the text the proposal was written against, and
/// [`Unapplied::Refused`] when its operations do not apply or give another text than its
/// `result`.
pub(crate) fn applied(proposal: &Proposal, before: &str, shown: &str) -> Result<String, Unapplied> {
    if let Some((place, kind)) = secret_of(&proposal.summary, &proposal.operations) {
        return Err(Unapplied::Refused(format!(
            "The proposal holds, in {place}, text that looks like {kind}. Nothing was written: applied, the secret would reach every plan, offline file and bundle built from `{shown}`. Ask the agent for a proposal without it."
        )));
    }
    if lcl_package::sha256(before.as_bytes()) != proposal.digest {
        return Err(Unapplied::Changed(format!(
            "`{shown}` changed since the proposal was written, so its operations may no longer mean what they meant. Nothing was written. Ask the agent for a new proposal over the document as it is now."
        )));
    }
    let applied = lcl::transaction::apply(before, &proposal.transaction()).map_err(|refusal| {
        Unapplied::Refused(format!(
            "The proposal does not apply to `{shown}`: {} Nothing was written.",
            refusal.message
        ))
    })?;
    if lcl_package::sha256(applied.source.as_bytes()) != proposal.result {
        return Err(Unapplied::Refused(format!(
            "The proposal gives another document with this version of lonely-chart than the one it was written with. Nothing was written. Ask the agent for a new proposal over `{shown}`."
        )));
    }
    Ok(applied.source)
}

/// Where the summary or the operations of a proposal hold text that looks like a secret, as
/// `the summary` or `operation <n>`, counted from 1, and the kind of secret. The secret
/// itself is never given, so no message repeats it.
///
/// ```text
/// secret_of("Name the story.", &[set of the title to "lccanary_7f3a"])
///     == Some(("operation 1", "the canary of lonely-chart's sample repository"))
/// ```
pub(crate) fn secret_of(summary: &str, operations: &[Operation]) -> Option<(String, &'static str)> {
    if let Some(kind) = lcl_discover::secrets::found(summary) {
        return Some(("the summary".to_owned(), kind));
    }
    operations
        .iter()
        .enumerate()
        .find_map(|(index, operation)| {
            let value = serde_json::to_value(operation).ok()?;
            secret_in(&value).map(|kind| (format!("operation {}", index + 1), kind))
        })
}

/// The kind of the first secret among the keys and the strings of `value`.
fn secret_in(value: &serde_json::Value) -> Option<&'static str> {
    match value {
        serde_json::Value::String(text) => lcl_discover::secrets::found(text),
        serde_json::Value::Array(items) => items.iter().find_map(secret_in),
        serde_json::Value::Object(map) => map
            .iter()
            .find_map(|(key, item)| lcl_discover::secrets::found(key).or_else(|| secret_in(item))),
        _ => None,
    }
}

/// `text` with its first letter in capitals, to open a sentence.
fn capitalized(text: &str) -> String {
    let mut chars = text.chars();
    chars.next().map_or_else(String::new, |first| {
        first.to_uppercase().chain(chars).collect()
    })
}

/// The diagnostics of `document` once it holds `text`, said as `apply` ends: "Checked 1
/// file: no problems.", and how to read them when there are some.
pub(crate) fn checked(document: &Path, text: &str, shown: &str) -> String {
    let (_, diagnostics, _) = crate::compile_plan(document, text.as_bytes());
    let mut counts = report::Counts::default();
    for diagnostic in &diagnostics {
        counts.add(diagnostic.severity);
    }
    if diagnostics.is_empty() {
        counts.summary(1)
    } else {
        format!(
            "{} Run `lonely-chart validate {shown}` to read them.",
            counts.summary(1)
        )
    }
}

/// What `apply` does, or the status and the sentence it ends with.
fn accept(path: &Path, dry_run: bool) -> Result<(), (u8, String)> {
    let unusable = |message: String| (UNUSABLE_INPUT, message);
    let proposal = read(path).map_err(unusable)?;
    let document = document_of(path, &proposal).map_err(unusable)?;
    let shown = document.display().to_string();
    let before = crate::discover::read_text(&document)
        .map_err(|why| unusable(format!("`{shown}` cannot be read: {why}.")))?;
    let after = applied(&proposal, &before, &shown)
        .map_err(|unapplied| (1, unapplied.message().to_owned()))?;
    println!("The proposal says: {}", visible(&proposal.summary));
    println!();
    print!("{}", visible(&unified(&before, &after, &shown)));
    println!();
    if dry_run {
        println!(
            "Nothing was written: run `lonely-chart apply {}` without `--dry-run` to write `{shown}`.",
            path.display()
        );
        return Ok(());
    }
    crate::replace_file(&document, after.as_bytes())
        .map_err(|error| unusable(format!("`{shown}` cannot be written: {error}.")))?;
    println!(
        "Applied the proposal to `{shown}`. {}",
        checked(&document, &after, &shown)
    );
    Ok(())
}

/// The document a proposal names, from the folder that holds its folder `proposals/`, which it
/// must not leave.
fn document_of(path: &Path, proposal: &Proposal) -> Result<PathBuf, String> {
    let full = std::fs::canonicalize(path)
        .map_err(|error| format!("`{}` cannot be read: {error}.", path.display()))?;
    let root = full
        .parent()
        .filter(|folder| folder.file_name().is_some_and(|name| name == proposal::FOLDER))
        .and_then(Path::parent)
        .ok_or_else(|| {
            format!(
                "`{}` is not in a folder `{}`: `apply` reads its document from the folder that holds `{}/`. Leave the proposal where the agent wrote it.",
                path.display(),
                proposal::FOLDER,
                proposal::FOLDER
            )
        })?;
    let document = std::fs::canonicalize(root.join(&proposal.document)).map_err(|error| {
        format!(
            "The document of the proposal, `{}`, cannot be read: {error}.",
            proposal.document
        )
    })?;
    if !document.starts_with(root) {
        return Err(format!(
            "The document of the proposal, `{}`, is a link that leads outside the folder of the proposals. Nothing was written.",
            proposal.document
        ));
    }
    // Shown from the current folder when it holds the document, as a person typed it.
    let here = std::env::current_dir()
        .ok()
        .and_then(|here| std::fs::canonicalize(here).ok());
    Ok(here
        .and_then(|here| document.strip_prefix(here).ok().map(Path::to_path_buf))
        .unwrap_or(document))
}

/// A text with every control character but the new line and the tab written as an escape, so
/// that what a proposal holds cannot move the cursor or recolor a terminal.
///
/// ```text
/// visible("a\u{1b}[2Kb") == "a\\u{1b}[2Kb"
/// ```
pub(crate) fn visible(text: &str) -> String {
    text.chars()
        .map(|c| {
            if c.is_control() && c != '\n' && c != '\t' {
                c.escape_unicode().to_string()
            } else {
                c.to_string()
            }
        })
        .collect()
}

/// The lines of context around a change in a difference.
const CONTEXT: usize = 3;

/// The most edits the difference looks for before it shows the changed lines as one block.
const MOST_EDITS: usize = 4_000;

/// One line of a difference.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Line {
    /// A line of both texts: its number in the first and in the second, from 0.
    Same(usize, usize),
    /// A line of the first text only.
    Removed(usize),
    /// A line of the second text only.
    Added(usize),
}

/// The difference of two texts in the unified form of `diff -u`, with three lines of context,
/// for a person to read before accepting a change. Empty when the texts are the same.
pub(crate) fn unified(before: &str, after: &str, name: &str) -> String {
    if before == after {
        return String::new();
    }
    let old: Vec<&str> = before.split_inclusive('\n').collect();
    let new: Vec<&str> = after.split_inclusive('\n').collect();
    let lines = edits(&old, &new);
    let mut text = format!("--- a/{name}\n+++ b/{name}\n");
    let changed: Vec<usize> = lines
        .iter()
        .enumerate()
        .filter(|(_, line)| !matches!(line, Line::Same(..)))
        .map(|(at, _)| at)
        .collect();
    let mut at = 0;
    while at < changed.len() {
        // A hunk runs while the next change is within twice the context of the last.
        let first = changed[at];
        let mut last = first;
        while at + 1 < changed.len() && changed[at + 1] - last <= 2 * CONTEXT {
            at += 1;
            last = changed[at];
        }
        at += 1;
        let start = first.saturating_sub(CONTEXT);
        let end = (last + CONTEXT + 1).min(lines.len());
        let hunk = &lines[start..end];
        let (old_start, new_start) = starts(&lines[..start], hunk);
        let old_count = hunk.iter().filter(|l| !matches!(l, Line::Added(_))).count();
        let new_count = hunk
            .iter()
            .filter(|l| !matches!(l, Line::Removed(_)))
            .count();
        let _ = writeln!(
            text,
            "@@ -{} +{} @@",
            range(old_start, old_count),
            range(new_start, new_count)
        );
        for line in hunk {
            let (mark, content) = match *line {
                Line::Same(i, _) => (' ', old[i]),
                Line::Removed(i) => ('-', old[i]),
                Line::Added(j) => ('+', new[j]),
            };
            text.push(mark);
            text.push_str(content);
            if !content.ends_with('\n') {
                text.push_str("\n\\ No newline at end of file\n");
            }
        }
    }
    text
}

/// The first line of each text a hunk shows, from 1, given the lines before it.
fn starts(before: &[Line], hunk: &[Line]) -> (usize, usize) {
    let old = before
        .iter()
        .filter(|l| !matches!(l, Line::Added(_)))
        .count();
    let new = before
        .iter()
        .filter(|l| !matches!(l, Line::Removed(_)))
        .count();
    let shown = |count: usize, lines: usize| if lines == 0 { count } else { count + 1 };
    let old_lines = hunk.iter().filter(|l| !matches!(l, Line::Added(_))).count();
    let new_lines = hunk
        .iter()
        .filter(|l| !matches!(l, Line::Removed(_)))
        .count();
    (shown(old, old_lines), shown(new, new_lines))
}

/// A range of a hunk's header: the first line and the count, the count left out when 1.
fn range(start: usize, count: usize) -> String {
    if count == 1 {
        start.to_string()
    } else {
        format!("{start},{count}")
    }
}

/// The shortest edit of `old` into `new`, line by line (Myers, "An O(ND) Difference Algorithm
/// and Its Variations", 1986), after the lines they share at their start and end. Past
/// [`MOST_EDITS`] the lines between are shown as removed, then added.
fn edits(old: &[&str], new: &[&str]) -> Vec<Line> {
    let head = old
        .iter()
        .zip(new)
        .take_while(|(one, other)| one == other)
        .count();
    let tail = old[head..]
        .iter()
        .rev()
        .zip(new[head..].iter().rev())
        .take_while(|(one, other)| one == other)
        .count();
    let mut lines: Vec<Line> = (0..head).map(|i| Line::Same(i, i)).collect();
    let old_middle = &old[head..old.len() - tail];
    let new_middle = &new[head..new.len() - tail];
    let middle = myers(old_middle, new_middle).unwrap_or_else(|| {
        (0..old_middle.len())
            .map(Line::Removed)
            .chain((0..new_middle.len()).map(Line::Added))
            .collect()
    });
    lines.extend(middle.into_iter().map(|line| match line {
        Line::Same(i, j) => Line::Same(i + head, j + head),
        Line::Removed(i) => Line::Removed(i + head),
        Line::Added(j) => Line::Added(j + head),
    }));
    let (old_end, new_end) = (old.len() - tail, new.len() - tail);
    lines.extend((0..tail).map(|k| Line::Same(old_end + k, new_end + k)));
    lines
}

/// The edit of Myers between `old` and `new`, or `None` past [`MOST_EDITS`].
///
/// The search follows the diagonals `along_old - along_new`: for each count of edits, the
/// furthest point reached on each diagonal, kept for every count so that the path can be
/// walked back from the end.
#[allow(clippy::cast_possible_wrap, clippy::cast_sign_loss)]
fn myers(old: &[&str], new: &[&str]) -> Option<Vec<Line>> {
    let (old_len, new_len) = (old.len() as isize, new.len() as isize);
    let most = (old_len + new_len).min(MOST_EDITS as isize);
    let offset = most + 1;
    let slot = |diagonal: isize| (diagonal + offset) as usize;
    let mut furthest = vec![0_isize; 2 * offset as usize + 1];
    let mut trace: Vec<Vec<isize>> = Vec::new();
    let mut found = None;
    'search: for edits in 0..=most {
        trace.push(furthest.clone());
        let mut diagonal = -edits;
        while diagonal <= edits {
            let down = diagonal == -edits
                || (diagonal != edits
                    && furthest[slot(diagonal - 1)] < furthest[slot(diagonal + 1)]);
            let mut along_old = if down {
                furthest[slot(diagonal + 1)]
            } else {
                furthest[slot(diagonal - 1)] + 1
            };
            let mut along_new = along_old - diagonal;
            while along_old < old_len
                && along_new < new_len
                && old[along_old as usize] == new[along_new as usize]
            {
                along_old += 1;
                along_new += 1;
            }
            furthest[slot(diagonal)] = along_old;
            if along_old >= old_len && along_new >= new_len {
                found = Some(edits);
                break 'search;
            }
            diagonal += 2;
        }
    }
    let found = found?;
    let mut lines = Vec::new();
    let (mut along_old, mut along_new) = (old_len, new_len);
    for edits in (1..=found).rev() {
        let reached = &trace[edits as usize];
        let diagonal = along_old - along_new;
        let down = diagonal == -edits
            || (diagonal != edits && reached[slot(diagonal - 1)] < reached[slot(diagonal + 1)]);
        let previous = if down { diagonal + 1 } else { diagonal - 1 };
        let previous_old = reached[slot(previous)];
        let previous_new = previous_old - previous;
        while along_old > previous_old && along_new > previous_new {
            along_old -= 1;
            along_new -= 1;
            lines.push(Line::Same(along_old as usize, along_new as usize));
        }
        if along_old == previous_old {
            along_new -= 1;
            lines.push(Line::Added(along_new as usize));
        } else {
            along_old -= 1;
            lines.push(Line::Removed(along_old as usize));
        }
    }
    while along_old > 0 && along_new > 0 {
        along_old -= 1;
        along_new -= 1;
        lines.push(Line::Same(along_old as usize, along_new as usize));
    }
    lines.reverse();
    Some(lines)
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_difference_has_the_form_of_diff_u() {
        let before = "a\nb\nc\nd\ne\nf\ng\nh\ni\nj\n";
        let after = "a\nb\nc\nD\ne\nf\ng\nh\ni\nj\nk\n";
        assert_eq!(
            unified(before, after, "x.lcl"),
            "--- a/x.lcl\n+++ b/x.lcl\n@@ -1,7 +1,7 @@\n a\n b\n c\n-d\n+D\n e\n f\n g\n@@ -8,3 +8,4 @@\n h\n i\n j\n+k\n"
        );
        assert_eq!(unified(before, before, "x.lcl"), "");
    }

    #[test]
    fn the_difference_of_texts_that_share_nothing_removes_then_adds() {
        assert_eq!(
            unified("a\nb\n", "c\n", "x"),
            "--- a/x\n+++ b/x\n@@ -1,2 +1 @@\n-a\n-b\n+c\n"
        );
        assert_eq!(
            unified("", "c", "x"),
            "--- a/x\n+++ b/x\n@@ -0,0 +1 @@\n+c\n\\ No newline at end of file\n"
        );
    }

    #[test]
    fn the_shortest_edit_keeps_the_lines_that_moved_least() {
        let old = ["a", "b", "c", "a", "b", "b", "a"];
        let new = ["c", "b", "a", "b", "a", "c"];
        let lines = myers(&old, &new).expect("an edit");
        let changes = lines
            .iter()
            .filter(|l| !matches!(l, Line::Same(..)))
            .count();
        // The example of Myers's paper: five edits.
        assert_eq!(changes, 5);
        let kept: Vec<&str> = lines
            .iter()
            .filter_map(|l| match l {
                Line::Same(i, _) => Some(old[*i]),
                _ => None,
            })
            .collect();
        assert_eq!(kept.len(), 4);
    }

    /// An operation that sets the title of the document to `title`.
    fn title(title: &str) -> Operation {
        serde_json::from_value(serde_json::json!(
            {"op": "set", "path": "document/title", "value": {"text": title}}
        ))
        .expect("an operation")
    }

    #[test]
    fn a_secret_in_the_summary_or_an_operation_is_found_and_never_repeated() {
        let canary = "lccanary_7f3a9c2e5b8d1f4a6c0e9b2d7a5f3c1e";
        let kind = "the canary of lonely-chart's sample repository";
        assert_eq!(
            secret_of("Name the story.", &[title("How a payment is made")]),
            None
        );
        assert_eq!(
            secret_of(&format!("Use {canary}."), &[title("A title")]),
            Some(("the summary".to_owned(), kind))
        );
        assert_eq!(
            secret_of("Name the story.", &[title("A title"), title(canary)]),
            Some(("operation 2".to_owned(), kind))
        );
    }

    #[test]
    fn a_proposal_that_holds_a_secret_is_refused_before_its_digest() {
        let before = "<lcl version=\"0.1\">\n</lcl>\n";
        let proposal = Proposal {
            version: proposal::VERSION,
            document: "story.lcl.xml".to_owned(),
            digest: "0".repeat(64),
            result: "0".repeat(64),
            summary: "Name the story.".to_owned(),
            operations: vec![title("lccanary_7f3a9c2e5b8d1f4a6c0e9b2d7a5f3c1e")],
        };
        let Err(Unapplied::Refused(message)) = applied(&proposal, before, "story.lcl.xml") else {
            panic!("refused");
        };
        assert_eq!(
            message,
            "The proposal holds, in operation 1, text that looks like the canary of lonely-chart's sample repository. Nothing was written: applied, the secret would reach every plan, offline file and bundle built from `story.lcl.xml`. Ask the agent for a proposal without it."
        );
        assert!(!message.contains("lccanary_"));
    }

    #[test]
    fn a_control_character_is_shown_as_its_escape() {
        assert_eq!(visible("a\u{1b}[2Kb\n\tc"), "a\\u{1b}[2Kb\n\tc");
    }
}
