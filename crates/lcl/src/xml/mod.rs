//! LCL in XML, the primary spelling of the language ([decision record 39]): its namespace,
//! its reader, its writer and its XSD.
//!
//! A document of XML is read into the same tree as a document of YAML, so every pass after
//! the parse is shared. [`spelling`](self) decides how each field of the schema is written,
//! and the reader, the writer and the generator of the XSD all ask it, so they agree. The XSD
//! is generated from the schema of the compiler by [`xsd`], committed in
//! `packages/contracts/lcl-1.0.xsd`, and a test fails when the two differ.
//!
//! ```
//! let source = r#"<?xml version="1.0" encoding="UTF-8"?>
//! <lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
//!   <document id="x" title="A story"/>
//!   <model>
//!     <entities>
//!       <entity id="pod" title="Pod"/>
//!     </entities>
//!   </model>
//! </lcl>
//! "#;
//! let compilation = lcl::compile(source);
//! assert!(compilation.diagnostics.is_empty());
//! let plan = compilation.plan.expect("no error");
//! assert_eq!(plan.document.title, "A story");
//! assert!(lcl::xml::xsd().contains(r#"targetNamespace="https://github.com/ortisun/lonely-chart/lcl/1.0""#));
//! ```
//!
//! [decision record 39]: https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/decisions/0039-xml-is-the-primary-syntax-of-lcl-and-its-xsd-the-normative-contract.md

pub(crate) mod lines;
pub(crate) mod read;
pub(crate) mod spelling;
pub(crate) mod write;
mod xsd;

pub(crate) use read::read;
pub use xsd::xsd;

/// The namespace of LCL 1.0. It carries the version of the language: a document of another
/// version is in another namespace, and its XSD is another file.
pub const NAMESPACE: &str = "https://github.com/ortisun/lonely-chart/lcl/1.0";

/// The start of the namespace of a plugin's data under `<ext>`: the plugin `acme-review`
/// keeps its data in `https://github.com/ortisun/lonely-chart/lcl/plugin/acme-review`.
pub const PLUGIN_NAMESPACE: &str = "https://github.com/ortisun/lonely-chart/lcl/plugin/";

/// The namespace of the attributes of XML Schema in a document, such as `xsi:schemaLocation`.
pub const XSI: &str = "http://www.w3.org/2001/XMLSchema-instance";

/// The name of the file of the XSD of LCL 1.0, in `packages/contracts/`.
pub const SCHEMA_FILE: &str = "lcl-1.0.xsd";

/// Where a document written by a tool says its XSD is, when it does not say so itself: the
/// published copy on the branch `main` of the repository. A document inside the repository
/// names the committed file by a relative path instead, so an editor finds it offline.
pub const SCHEMA_LOCATION: &str =
    "https://raw.githubusercontent.com/ortisun/lonely-chart/main/packages/contracts/lcl-1.0.xsd";

/// The place of the XSD that a document of XML names in its `xsi:schemaLocation`, after the
/// namespace, when it names one.
pub(crate) fn schema_location_of(source: &str) -> Option<String> {
    let written = read::schema_location(source)?;
    let mut parts = written.split_ascii_whitespace();
    while let Some(namespace) = parts.next() {
        let location = parts.next()?;
        if namespace == NAMESPACE {
            return Some(location.to_owned());
        }
    }
    None
}

/// Rewrite a document of XML in the canonical form, keeping its comments and its
/// `xsi:schemaLocation`.
///
/// ```
/// let source = "<lcl version='1.0' xmlns='https://github.com/ortisun/lonely-chart/lcl/1.0'><document title='A' id='x'/></lcl>";
/// let formatted = lcl::xml::format(source).expect("it reads");
/// assert!(formatted.contains("  <document id=\"x\" title=\"A\"/>\n</lcl>\n"));
/// assert_eq!(lcl::xml::format(&formatted).as_deref(), Ok(formatted.as_str()));
/// ```
///
/// # Errors
///
/// The errors of the parse when the reader refuses the document, which is then not
/// rewritten.
pub fn format(source: &str) -> Result<String, Vec<crate::Diagnostic>> {
    let tree = read(source);
    if crate::diagnostic::has_error(&tree.diagnostics) {
        return Err(tree
            .diagnostics
            .into_iter()
            .filter(|d| d.severity == crate::Severity::Error)
            .collect());
    }
    crate::convert::write(&tree, crate::Syntax::Xml).map_err(|message| {
        vec![crate::Diagnostic::error(
            "LCL-P026",
            crate::Span::empty(0),
            message,
        )]
    })
}

/// Say the diagnostics of a document of XML in its own words: a fix written in YAML, such as
/// `lcl: 1.0` or a list in brackets, becomes the text an attribute holds, or goes when XML
/// has no such text.
pub(crate) fn adapt(diagnostics: &mut [crate::Diagnostic]) {
    for diagnostic in diagnostics {
        if diagnostic.code == "LCL-S001" {
            "`<lcl>` does not say its version of LCL. Add `version=\"1.0\"` to it."
                .clone_into(&mut diagnostic.message);
            diagnostic.fix = None;
            continue;
        }
        diagnostic.fix = diagnostic.fix.take().and_then(|fix| {
            if let Some(inner) = fix
                .strip_prefix('[')
                .and_then(|rest| rest.strip_suffix(']'))
            {
                return Some(inner.to_owned());
            }
            let yaml = fix.contains('\n') || fix.starts_with('"') || fix.starts_with('\'');
            (!yaml).then(|| write::escape_attribute(&fix))
        });
    }
}
