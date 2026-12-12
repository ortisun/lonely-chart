//! Conversion between the two spellings of LCL: a document of XML written in YAML, or the
//! reverse, with its comments and its blank lines ([decision record 39]).
//!
//! A conversion reads the document, writes it in the other spelling in its canonical form,
//! and checks that the result means what the source meant: both compile to the same
//! diagnostics and, when there is no error, to the same plan. A document that cannot be
//! written without changing its meaning is refused with `LCL-P026`.
//!
//! ```
//! use lcl::Syntax;
//!
//! let yaml = "lcl: 1.0\n# The story's name.\ndocument:\n  id: x\n  title: A story\n";
//! let xml = lcl::convert::convert(yaml, Syntax::Yaml, Syntax::Xml)?;
//! assert!(xml.contains("<!-- The story's name. -->\n  <document id=\"x\" title=\"A story\"/>"));
//! let back = lcl::convert::convert(&xml, Syntax::Xml, Syntax::Yaml)?;
//! assert_eq!(back, yaml);
//! # Ok::<(), Vec<lcl::Diagnostic>>(())
//! ```
//!
//! [decision record 39]: https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md

pub(crate) mod comments;
pub(crate) mod yaml;

use crate::diagnostic::{self, Diagnostic, Severity};
use crate::resolution::Package;
use crate::span::Span;
use crate::syntax::{Syntax, SyntaxTree, parse_as};

/// Write a document in another spelling, checking that it keeps its meaning.
///
/// # Errors
///
/// The errors of the parse when the document cannot be read in `from`, or `LCL-P026` when it
/// cannot be written in `to` without changing what it means.
pub fn convert(source: &str, from: Syntax, to: Syntax) -> Result<String, Vec<Diagnostic>> {
    convert_in(source, from, to, None)
}

/// Convert as [`convert`] does, comparing the two compilations with the files of `package`,
/// as the command line does with the folder of the document.
///
/// # Errors
///
/// As [`convert`].
pub fn convert_in(
    source: &str,
    from: Syntax,
    to: Syntax,
    package: Option<&dyn Package>,
) -> Result<String, Vec<Diagnostic>> {
    let tree = parse_as(source, from);
    if diagnostic::has_error(&tree.diagnostics) {
        return Err(tree
            .diagnostics
            .into_iter()
            .filter(|d| d.severity == Severity::Error)
            .collect());
    }
    let written = write(&tree, to).map_err(|message| vec![refusal(message)])?;
    let before = crate::run_tree(&tree, package);
    let after = crate::run_tree(&parse_as(&written, to), package);
    if let Some(difference) = difference(&before, &after) {
        return Err(vec![refusal(format!(
            "The document cannot be written in {} without changing what it means: {difference}. Correct the document first.",
            to.name()
        ))]);
    }
    Ok(written)
}

/// Write a tree in a spelling, in its canonical form: the formatter's form for YAML, the
/// canonical XML for XML, which keeps the `xsi:schemaLocation` of a document of XML.
pub(crate) fn write(tree: &SyntaxTree, to: Syntax) -> Result<String, String> {
    match to {
        Syntax::Yaml => Ok(yaml::document(tree)),
        Syntax::Xml => {
            let location = match tree.syntax {
                Syntax::Xml => crate::xml::schema_location_of(&tree.source),
                Syntax::Yaml => None,
            };
            crate::xml::write::document(
                tree,
                location.as_deref().unwrap_or(crate::xml::SCHEMA_LOCATION),
            )
        }
    }
}

/// A value of a tree of either spelling written on one line of YAML, as a transaction's
/// `source` writes it, for a tool that writes a document of YAML from the values of another.
///
/// ```
/// let tree = lcl::parse(r#"<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
///   <evidence><source id="a" lines="40, 56" claim="unverified"/></evidence>
/// </lcl>"#);
/// let record = &tree.root.get("evidence").and_then(lcl::syntax::Node::items).unwrap()[0];
/// assert_eq!(lcl::convert::inline(record.get("lines").unwrap()), "[40, 56]");
/// ```
#[must_use]
pub fn inline(node: &crate::syntax::Node) -> String {
    yaml::inline(node)
}

fn refusal(message: String) -> Diagnostic {
    Diagnostic::error("LCL-P026", Span::empty(0), message)
}

/// How two compilations differ, in words, or `None` when they mean the same.
fn difference(before: &crate::Compilation, after: &crate::Compilation) -> Option<String> {
    let codes = |compilation: &crate::Compilation| {
        let mut codes: Vec<&str> = compilation.diagnostics.iter().map(|d| d.code).collect();
        codes.sort_unstable();
        codes
    };
    let (was, is) = (codes(before), codes(after));
    if was != is {
        return Some(format!(
            "it gives the diagnostics {} and would give {}",
            listed(&was),
            listed(&is)
        ));
    }
    match (&before.plan, &after.plan) {
        (Some(was), Some(is)) if same_plan(&was.to_json(), &is.to_json()) => None,
        (None, None) => None,
        _ => Some("its plan would change".to_owned()),
    }
}

fn listed(codes: &[&str]) -> String {
    if codes.is_empty() {
        "none".to_owned()
    } else {
        codes.join(", ")
    }
}

/// True when two plans are the same, but for the path of a step inside `together` or `then`
/// written in full, `together/actions/#1`, which the other spelling writes short,
/// `together/#1`.
fn same_plan(was: &str, is: &str) -> bool {
    let short = |plan: &str| {
        plan.replace("/together/actions/", "/together/")
            .replace("/then/actions/", "/then/")
    };
    was == is || short(was) == short(is)
}
