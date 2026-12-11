//! The compiler of the Lonely Chart Language (LCL).
//!
//! The pipeline of design 1, contract 2, runs in stages, each with its own diagnostics:
//! parse ([`syntax`]), schema validation, resolution, semantic validation and lowering. A
//! stage runs only when the stages before it reported no error (design 3, decision 2).
//! The parse, schema, resolution and semantic stages are built.
//!
//! ```
//! let tree = lcl::parse("lcl: 1.0\ndocument:\n\tid: x\n");
//! let codes: Vec<&str> = tree.diagnostics.iter().map(|d| d.code).collect();
//! assert_eq!(codes, ["LCL-P008"]); // a tab in the indentation
//! assert_eq!(tree.to_text(), tree.source); // nothing is lost
//! ```

pub mod diagnostic;
pub mod resolution;
pub mod schema;
pub mod semantic;
pub mod span;
pub mod syntax;

pub use diagnostic::{Diagnostic, Severity};
pub use span::{LineIndex, Position, Span};
pub use syntax::{SyntaxTree, parse};

/// Read bytes as a source text. Text that is not UTF-8 is read with replacement characters
/// and reported with `LCL-P015` at the first byte that is not valid.
///
/// After a byte that is not valid, the spans count the bytes of [`SyntaxTree::source`], the
/// text with its replacement characters.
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
pub const STAGES: &[&str] = &["parse", "schema", "resolution", "semantic"];

/// Run every built stage on a source text and return its diagnostics, in the order of their
/// spans. A stage runs only when the stages before it reported no error.
#[must_use]
pub fn check(source: &str) -> Vec<Diagnostic> {
    run(source, None)
}

/// Run every built stage, as [`check`] does, and also check that each path of the document
/// names a file of `package` (`LCL-R004`).
///
/// ```no_run
/// use lcl::resolution::Folder;
///
/// let source = std::fs::read_to_string("story/document.lcl")?;
/// let diagnostics = lcl::check_in(&source, &Folder("story".into()));
/// # Ok::<(), std::io::Error>(())
/// ```
#[must_use]
pub fn check_in(source: &str, package: &dyn resolution::Package) -> Vec<Diagnostic> {
    run(source, Some(package))
}

fn run(source: &str, package: Option<&dyn resolution::Package>) -> Vec<Diagnostic> {
    let tree = parse(source);
    let mut diagnostics = tree.diagnostics.clone();
    let stages: [&dyn Fn() -> Vec<Diagnostic>; 3] = [
        &|| schema::check(&tree),
        &|| resolution::check(&tree, package),
        &|| semantic::check(&tree),
    ];
    for stage in stages {
        if diagnostic::has_error(&diagnostics) {
            break;
        }
        diagnostics.extend(stage());
    }
    diagnostic::sort(&mut diagnostics);
    diagnostics
}
