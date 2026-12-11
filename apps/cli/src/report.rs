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

/// A diagnostic as a person reads it in a terminal.
///
/// ```text
/// error[LCL-R001]: Nothing in this document is named `validaton`. Did you mean `validation`?
///   --> story/document.lcl:13:21
///    |
/// 13 |           - reveal: validaton
///    |                     ^^^^^^^^^
///    = fix: replace it with `validation`
/// ```
pub fn render(file: &Path, source: &str, diagnostic: &Diagnostic) -> String {
    let index = LineIndex::new(source);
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
    let number = start.line.to_string();
    let gutter = " ".repeat(number.len());
    let _ = writeln!(out, "{gutter} |");
    let _ = writeln!(out, "{number} | {line_text}");
    // The mark keeps the tabs of the line before it, so that it stays under the span.
    let before: String = source[line_start..diagnostic.span.start]
        .chars()
        .map(|character| if character == '\t' { '\t' } else { ' ' })
        .collect();
    let line_end = line_start + line_text.len();
    let marked = source
        [diagnostic.span.start..diagnostic.span.end.clamp(diagnostic.span.start, line_end)]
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

/// The line that holds the byte `at`, without its line break, and the offset where it starts.
fn line_of(source: &str, at: usize) -> (&str, usize) {
    let start = source[..at].rfind('\n').map_or(0, |newline| newline + 1);
    let end = source[at..]
        .find('\n')
        .map_or(source.len(), |newline| at + newline);
    (source[start..end].trim_end_matches('\r'), start)
}
