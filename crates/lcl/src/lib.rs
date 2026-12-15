//! The compiler of the Lonely Chart Language (LCL).
//!
//! The pipeline of design 1, contract 2, runs in passes, each with its own diagnostics:
//! parse ([`syntax`]), schema validation, resolution, semantic validation and lowering. A
//! pass runs only when the passes before it reported no error (design 3, decision 2).
//! Every pass is built. [`compile`] gives the diagnostics and, for a document with no
//! error, the plan of [`lowering`].
//!
//! A document is written in XML, the primary spelling, or in YAML, which is also accepted
//! ([`Syntax`]); both are read into the same tree, so every pass after the parse is shared
//! ([`xml`], [`convert`]).
//!
//! ```
//! let tree = lcl::parse("lcl: 1.0\ndocument:\n\tid: x\n");
//! let codes: Vec<&str> = tree.diagnostics.iter().map(|d| d.code).collect();
//! assert_eq!(codes, ["LCL-P008"]); // a tab in the indentation
//! assert_eq!(tree.to_text(), tree.source); // nothing is lost
//! ```

pub mod assets;
pub mod convert;
pub mod diagnostic;
pub mod didactic;
pub mod drawing;
pub mod evidence;
pub mod expression;
pub mod format;
pub mod image;
pub mod layers;
pub mod layout;
pub mod library;
pub mod lowering;
pub mod mermaid;
pub mod resolution;
pub mod schema;
pub mod semantic;
pub mod span;
mod story;
pub mod syntax;
pub mod transaction;
pub mod xml;

pub use diagnostic::{Diagnostic, Severity};
pub use span::{LineIndex, Position, Span};
pub use syntax::{Syntax, SyntaxTree, parse};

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

/// The most diagnostics the compiler reports for one document. Past it, `MAX_DIAGNOSTICS` are
/// kept, errors first, then warnings, then infos, and one more, `LCL-P017`, says how many are
/// not shown. A hostile document can give one diagnostic for every few bytes, and
/// each reader of a diagnostic does work in proportion to its line, so without a limit a file
/// under the size limit took minutes to report.
///
/// ```
/// let mut source = String::from("lcl: 1.0\ndocument:\n  id: x\n  title: y\n");
/// for line in 0..150 {
///     source.extend(["\tk", &line.to_string(), ": v\n"]); // a line the parser refuses
/// }
/// let diagnostics = lcl::check(&source);
/// assert_eq!(diagnostics.len(), lcl::MAX_DIAGNOSTICS + 1);
/// assert_eq!(diagnostics.last().map(|diagnostic| diagnostic.code), Some("LCL-P017"));
/// ```
pub const MAX_DIAGNOSTICS: usize = 100;

/// The passes of the pipeline that are built, in order. A fixture test compares only the
/// diagnostics of these passes.
pub const PASSES: &[&str] = &[
    "parse",
    "schema",
    "resolution",
    "semantic",
    "didactic",
    "lowering",
];

/// Run every built pass on a source text and return its diagnostics, in the order of their
/// spans. A pass runs only when the passes before it reported no error.
#[must_use]
pub fn check(source: &str) -> Vec<Diagnostic> {
    run(source, None).diagnostics
}

/// Run every built pass, as [`check`] does, and also check that each path of the document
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
    run(source, Some(package)).diagnostics
}

/// What the compiler gives for one document.
#[derive(Clone, Debug)]
pub struct Compilation {
    /// The diagnostics of every pass that ran, in the order of their spans.
    pub diagnostics: Vec<Diagnostic>,
    /// The plan, when no pass reported an error.
    pub plan: Option<lowering::Plan>,
    /// The bytes of the images the plan's hooks show, with their metadata removed, by path:
    /// what travels beside the plan, never inside it (design 30, decision 18). Empty when
    /// there is no plan, or when the package gives no bytes.
    pub images: std::collections::BTreeMap<String, Vec<u8>>,
}

/// Run every pass on a source text and return its diagnostics and, when none is an error,
/// its plan.
///
/// ```
/// let compilation = lcl::compile("lcl: 1.0\ndocument:\n  id: x\n  title: y\n");
/// assert!(compilation.diagnostics.is_empty());
/// assert!(compilation.plan.is_some_and(|plan| plan.stories.is_empty()));
///
/// let compilation = lcl::compile("lcl: 1.0\n");
/// assert!(compilation.plan.is_none()); // `document` is missing
/// ```
#[must_use]
pub fn compile(source: &str) -> Compilation {
    run(source, None)
}

/// Run every pass, as [`compile`] does, with the files of `package`.
#[must_use]
pub fn compile_in(source: &str, package: &dyn resolution::Package) -> Compilation {
    run(source, Some(package))
}

/// Run every pass, as [`compile_in`] does, on a text read in the spelling its file's
/// extension gives rather than the one its first character gives ([`Syntax::of_path`]).
///
/// ```
/// use lcl::Syntax;
///
/// let yaml = "lcl: 1.0\ndocument:\n  id: x\n  title: y\n";
/// let folder = lcl::resolution::Folder(".".into());
/// let compilation = lcl::compile_as(yaml, Syntax::Xml, &folder);
/// assert_eq!(compilation.diagnostics[0].code, "LCL-P018"); // not XML
/// ```
#[must_use]
pub fn compile_as(source: &str, syntax: Syntax, package: &dyn resolution::Package) -> Compilation {
    run_tree(&syntax::parse_as(source, syntax), Some(package))
}

fn run(source: &str, package: Option<&dyn resolution::Package>) -> Compilation {
    run_tree(&parse(source), package)
}

/// Run every pass after the parse on a tree already parsed.
pub(crate) fn run_tree(
    tree: &SyntaxTree,
    package: Option<&dyn resolution::Package>,
) -> Compilation {
    let mut diagnostics = tree.diagnostics.clone();
    if !diagnostic::has_error(&diagnostics) {
        diagnostics.extend(schema::check(tree));
    }
    // The generated layers the document names, composed with it and its overrides
    // (decision record 34); the passes after the schema check the composed document.
    let mut composed = None;
    if !diagnostic::has_error(&diagnostics)
        && (tree.root.get("generated").is_some() || tree.root.get("overrides").is_some())
    {
        let (layers, read) = layers::read(tree, package);
        diagnostics.extend(read);
        if !diagnostic::has_error(&diagnostics) {
            let (made, overridden) = layers::compose(tree, &layers);
            diagnostics.extend(overridden);
            composed = Some(made);
        }
    }
    let checked = composed.as_ref().map_or(tree, |made| &made.tree);
    let generated_from = composed
        .as_ref()
        .map_or(usize::MAX, |made| made.generated_from);
    let mut later = Vec::new();
    // The Mermaid files of the views, read by the resolution pass once its names hold.
    let sources = std::cell::RefCell::new(mermaid::Sources::default());
    // The libraries of the author's own, read from the package (decision record 31).
    let (shelf, shelved) = library::shelve(tree, package);
    let mut resolve = || {
        let mut found = shelved.clone();
        found.extend(resolution::check_with(checked, package, &shelf));
        if !diagnostic::has_error(&found) {
            let (read, more) = resolution::mermaid::read(checked, package);
            let mut sources = sources.borrow_mut();
            *sources = read;
            found.extend(more);
            found.extend(resolution::drawing::read(checked, package, &mut sources));
            found.extend(resolution::hooks::check(checked, package, &mut sources));
        }
        found
    };
    let passes: [&mut dyn FnMut() -> Vec<Diagnostic>; 3] = [
        &mut resolve,
        &mut || semantic::check_with(checked, &shelf, &sources.borrow()),
        &mut || didactic::check(checked),
    ];
    for pass in passes {
        if diagnostic::has_error(&diagnostics) || diagnostic::has_error(&later) {
            break;
        }
        later.extend(pass());
    }
    let sources = sources.into_inner();
    let plan =
        (!diagnostic::has_error(&diagnostics) && !diagnostic::has_error(&later)).then(|| {
            let (plan, lowered) = lowering::lower_in(checked, &sources, &shelf, generated_from);
            later.extend(lowered);
            plan
        });
    if let Some(made) = &composed {
        made.place(&mut later);
    }
    diagnostics.extend(later);
    if tree.syntax == Syntax::Xml {
        xml::adapt(&mut diagnostics);
    }
    diagnostic::sort(&mut diagnostics);
    limit(&mut diagnostics);
    let images = if plan.is_some() {
        sources
            .images()
            .map(|(path, image)| (path.to_owned(), image.bytes.clone()))
            .collect()
    } else {
        std::collections::BTreeMap::new()
    };
    Compilation {
        diagnostics,
        plan,
        images,
    }
}

/// Keep [`MAX_DIAGNOSTICS`] of sorted diagnostics, and say how many more there are with
/// `LCL-P017`. Errors are kept first, then warnings, then infos, each in the order of their
/// spans, so that an error is never hidden behind warnings: a reader that counts errors, such
/// as the exit code of `validate`, stays right. The kept ones go back into the order of their
/// spans, and `LCL-P017` comes last, at the start of the first one not shown.
fn limit(diagnostics: &mut Vec<Diagnostic>) {
    if diagnostics.len() <= MAX_DIAGNOSTICS {
        return;
    }
    let hidden = diagnostics.len() - MAX_DIAGNOSTICS;
    // A stable sort by severity keeps the order of the spans within each severity.
    diagnostics.sort_by_key(|diagnostic| diagnostic.severity);
    let first_hidden = diagnostics
        .iter()
        .skip(MAX_DIAGNOSTICS)
        .map(|diagnostic| diagnostic.span.start)
        .min()
        .unwrap_or_default();
    diagnostics.truncate(MAX_DIAGNOSTICS);
    diagnostic::sort(diagnostics);
    diagnostics.push(Diagnostic::new(
        "LCL-P017",
        Severity::Info,
        span::Span::empty(first_hidden),
        format!(
            "This document has {hidden} more problems that are not shown. Correct the ones above and check it again."
        ),
    ));
}
