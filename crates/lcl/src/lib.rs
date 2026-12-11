//! The compiler of the Lonely Chart Language (LCL).
//!
//! The pipeline of design 1, contract 2, runs in stages, each with its own diagnostics:
//! parse ([`syntax`]), schema validation, resolution, semantic validation and lowering. A
//! stage runs only when the stages before it reported no error (design 3, decision 2).

pub mod diagnostic;
pub mod span;
pub mod syntax;

pub use diagnostic::{Diagnostic, Severity};
pub use span::{LineIndex, Position, Span};
pub use syntax::{SyntaxTree, parse};

/// Read bytes as a source text. Text that is not UTF-8 is read with replacement characters
/// and reported with `LCL-P015` at the first byte that is not valid.
#[must_use]
pub fn parse_bytes(bytes: &[u8]) -> SyntaxTree {
    match std::str::from_utf8(bytes) {
        Ok(text) => parse(text),
        Err(error) => {
            let at = error.valid_up_to();
            let text = String::from_utf8_lossy(bytes);
            let mut tree = parse(&text);
            tree.diagnostics.insert(
                0,
                Diagnostic::error(
                    "LCL-P015",
                    Span::new(at, at),
                    format!("The file is not UTF-8 from byte {at} on. Save it as UTF-8."),
                ),
            );
            tree
        }
    }
}

/// The stages of the pipeline that are built, in order. A fixture test compares only the
/// diagnostics of these stages.
pub const STAGES: &[&str] = &["parse"];

/// Run every built stage on a source text and return its diagnostics, in the order of their
/// spans. A stage runs only when the stages before it reported no error.
#[must_use]
pub fn check(source: &str) -> Vec<Diagnostic> {
    let tree = parse(source);
    tree.diagnostics
}
