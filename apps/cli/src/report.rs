//! How a diagnostic is shown in a terminal: where it is, the line it is on with a mark under
//! the span, what is related, and the fix.

use std::fmt::Write as _;
use std::path::Path;

use lcl::{Diagnostic, LineIndex, Severity};

/// How many diagnostics of each severity the documents had.
#[derive(Default)]
pub struct Counts {
    pub errors: usize,
    pub warnings: usize,
    pub info: usize,
}

impl Counts {
    pub fn add(&mut self, severity: Severity) {
        match severity {
            Severity::Error => self.errors += 1,
            Severity::Warning => self.warnings += 1,
            Severity::Info => self.info += 1,
        }
    }

    /// The last line: how many files were checked and what was found.
    pub fn summary(&self, files: usize) -> String {
        let files = plural(files, "file", "files");
        if self.errors + self.warnings + self.info == 0 {
            return format!("Checked {files}: no problems.");
        }
        format!(
            "Checked {files}: {}, {}, {} info.",
            plural(self.errors, "error", "errors"),
            plural(self.warnings, "warning", "warnings"),
            self.info
        )
    }
}

pub fn plural(count: usize, one: &str, many: &str) -> String {
    format!("{count} {}", if count == 1 { one } else { many })
}

/// A diagnostic as a person reads it in a terminal. `index` is the [`LineIndex`] of `source`,
/// built once for the file: building it for each diagnostic made the report of a file take
/// time that grew with the square of its diagnostics.
///
/// ```text
/// error[LCL-R001]: Nothing in this document is named `validaton`. Did you mean `validation`?
///   --> story/document.lcl:13:21
///    |
/// 13 |           - reveal: validaton
///    |                     ^^^^^^^^^
///    = fix: replace it with `validation`
/// ```
pub fn render(file: &Path, source: &str, index: &LineIndex, diagnostic: &Diagnostic) -> String {
    let start = index.position(source, diagnostic.span.start);
    let mut out = String::new();
    let _ = writeln!(
        out,
        "{}[{}]: {}",
        diagnostic.severity.as_str(),
        diagnostic.code,
        diagnostic.message
    );
    let _ = writeln!(
        out,
        "  --> {}:{}:{}",
        file.display(),
        start.line,
        start.column
    );
    let (line_text, line_start) = line_of(source, diagnostic.span.start);
    let line_end = line_start + line_text.len();
    let shown = window(source, line_start, line_end, diagnostic.span.start);
    let number = start.line.to_string();
    let gutter = " ".repeat(number.len());
    let _ = writeln!(out, "{gutter} |");
    let opening = if shown.start > line_start { "… " } else { "" };
    let closing = if shown.end < line_end { " …" } else { "" };
    let _ = writeln!(
        out,
        "{number} | {opening}{}{closing}",
        &source[shown.clone()]
    );
    // The mark keeps the tabs of the line before it, so that it stays under the span.
    let before: String = " ".repeat(opening.chars().count())
        + &source[shown.start..diagnostic.span.start]
            .chars()
            .map(|character| if character == '\t' { '\t' } else { ' ' })
            .collect::<String>();
    let marked = source
        [diagnostic.span.start..diagnostic.span.end.clamp(diagnostic.span.start, shown.end)]
        .chars()
        .count()
        .max(1);
    let _ = writeln!(out, "{gutter} | {before}{}", "^".repeat(marked));
    for related in &diagnostic.related {
        let at = index.position(source, related.span.start);
        let _ = writeln!(
            out,
            "{gutter} = related at {}:{}: {}",
            at.line, at.column, related.message
        );
    }
    if let Some(fix) = &diagnostic.fix {
        if fix.is_empty() {
            let _ = writeln!(out, "{gutter} = fix: remove it");
        } else {
            let _ = writeln!(
                out,
                "{gutter} = fix: replace it with `{}`",
                fix.replace('\n', "\\n")
            );
        }
    }
    out.push('\n');
    out
}

/// The most characters of a line a diagnostic shows. A longer line is shown as a window of
/// this width around the mark, with `…` where it is cut, so that the report of a hostile
/// document of one long line does not repeat the whole line for every diagnostic.
const LINE_WIDTH: usize = 120;

/// How many characters of a long line are shown before the mark.
const BEFORE_MARK: usize = 40;

/// The bytes of the line from `line_start` to `line_end` that a diagnostic at `at` shows: the
/// whole line when it has at most [`LINE_WIDTH`] characters, else [`LINE_WIDTH`] characters
/// that start [`BEFORE_MARK`] characters before `at`, or at the start of the line.
fn window(source: &str, line_start: usize, line_end: usize, at: usize) -> std::ops::Range<usize> {
    let line = &source[line_start..line_end];
    if line.chars().nth(LINE_WIDTH).is_none() {
        return line_start..line_end;
    }
    let start = source[line_start..at]
        .char_indices()
        .rev()
        .nth(BEFORE_MARK - 1)
        .map_or(line_start, |(offset, _)| line_start + offset);
    let end = source[start..line_end]
        .char_indices()
        .nth(LINE_WIDTH)
        .map_or(line_end, |(offset, _)| start + offset);
    start..end
}

/// The line that holds the byte `at`, without its line break, and the offset where it starts.
fn line_of(source: &str, at: usize) -> (&str, usize) {
    let start = source[..at].rfind('\n').map_or(0, |newline| newline + 1);
    let end = source[at..]
        .find('\n')
        .map_or(source.len(), |newline| at + newline);
    (source[start..end].trim_end_matches('\r'), start)
}
