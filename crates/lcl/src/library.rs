//! The official libraries of components, which a document imports by name.
//!
//! A library is an LCL document that holds only `document`, with its version, and
//! `components`. The official ones live in `libraries/components/` and are compiled into the
//! compiler, so that an import resolves the same way on the command line and in a browser,
//! and with no file to read. A document imports one under an alias and names its components
//! with the alias, as `networking.packet` (design 1, decision 3).
//!
//! ```
//! let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\n\
//!               imports:\n  - library: lonely-chart/networking\n    version: 0.1.0\n\
//!               model:\n  entities:\n    - {id: message, component: networking.packet}\n";
//! let compilation = lcl::compile(source);
//! assert!(compilation.diagnostics.is_empty());
//! let plan = compilation.plan.expect("no error");
//! assert_eq!(plan.model.components[0].id, "networking.packet");
//!
//! let library = lcl::library::find("lonely-chart/networking").expect("an official library");
//! assert_eq!(library.version().as_deref(), Some("0.1.0"));
//! ```

use crate::span::Span;
use crate::syntax::{Node, SyntaxTree, parse};

/// An official library: its name and its source text.
#[derive(Debug)]
pub struct Library {
    /// The name an import writes, such as `lonely-chart/networking`.
    pub name: &'static str,
    /// The LCL source of the library.
    pub source: &'static str,
}

impl Library {
    /// The version of the library, from its `document.version`.
    #[must_use]
    pub fn version(&self) -> Option<String> {
        let tree = parse(self.source);
        let version = tree.root.get("document")?.get("version")?.scalar()?;
        Some(version.value.clone())
    }

    /// The identifiers of its components, in the order written.
    #[must_use]
    pub fn components(&self) -> Vec<String> {
        let tree = parse(self.source);
        tree.root
            .get("components")
            .and_then(Node::items)
            .unwrap_or_default()
            .iter()
            .filter_map(|component| Some(component.get("id")?.scalar()?.value.clone()))
            .collect()
    }
}

/// The official libraries, by name.
pub static OFFICIAL: &[Library] = &[
    Library {
        name: "lonely-chart/kubernetes",
        source: include_str!("../../../libraries/components/kubernetes/library.lcl"),
    },
    Library {
        name: "lonely-chart/networking",
        source: include_str!("../../../libraries/components/networking/library.lcl"),
    },
];

/// The official library of this name, if there is one.
#[must_use]
pub fn find(name: &str) -> Option<&'static Library> {
    OFFICIAL.iter().find(|library| library.name == name)
}

/// True when a library at version `held` gives what an import that asks for `asked` needs:
/// the same major version, the same minor version while the major is 0, and nothing older
/// than what is asked. These are the rules of Semantic Versioning for a caret requirement.
///
/// ```
/// use lcl::library::satisfies;
///
/// assert!(satisfies("1.4.2", "1.2.0"));
/// assert!(!satisfies("2.0.0", "1.2.0")); // a new major version may break the document
/// assert!(satisfies("0.1.3", "0.1.0"));
/// assert!(!satisfies("0.2.0", "0.1.0")); // while the major is 0, the minor breaks
/// assert!(!satisfies("0.1.0", "0.1.2")); // older than asked
/// ```
#[must_use]
pub fn satisfies(held: &str, asked: &str) -> bool {
    let (Some(held), Some(asked)) = (numbers(held), numbers(asked)) else {
        return false;
    };
    let same_line = if asked[0] == 0 {
        held[0] == 0 && held[1] == asked[1]
    } else {
        held[0] == asked[0]
    };
    same_line && held >= asked
}

fn numbers(version: &str) -> Option<[u64; 3]> {
    let mut parts = version.split('.').map(str::parse::<u64>);
    let numbers = [
        parts.next()?.ok()?,
        parts.next()?.ok()?,
        parts.next()?.ok()?,
    ];
    parts.next().is_none().then_some(numbers)
}

/// A library a document imports, found among the official ones.
pub(crate) struct Imported {
    /// The alias its components are named with: `as`, otherwise the last part of the name.
    pub alias: String,
    /// The library.
    pub library: &'static Library,
    /// The parsed source of the library.
    pub tree: SyntaxTree,
    /// The span of the library's name in the document.
    pub at: Span,
}

impl Imported {
    /// The components of the library.
    pub fn components(&self) -> &[Node] {
        self.tree
            .root
            .get("components")
            .and_then(Node::items)
            .unwrap_or_default()
    }
}

/// The alias of an import: its `as`, otherwise the part of the library's name after the last
/// `/`.
pub(crate) fn alias<'a>(import: &'a Node, name: &'a str) -> &'a str {
    import.get("as").and_then(Node::scalar).map_or_else(
        || name.rsplit('/').next().unwrap_or(name),
        |alias| alias.value.as_str(),
    )
}

/// The libraries a document imports that are official ones. An import of a library that does
/// not exist is left out; the resolution pass reports it.
pub(crate) fn imported(root: &Node) -> Vec<Imported> {
    root.get("imports")
        .and_then(Node::items)
        .unwrap_or_default()
        .iter()
        .filter_map(|import| {
            let name = import.get("library")?;
            let library = find(&name.scalar()?.value)?;
            Some(Imported {
                alias: alias(import, &name.scalar()?.value).to_owned(),
                library,
                tree: parse(library.source),
                at: name.span,
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::{OFFICIAL, satisfies};

    #[test]
    fn every_official_library_compiles_and_holds_only_its_document_and_components() {
        for library in OFFICIAL {
            let compilation = crate::compile(library.source);
            assert!(
                compilation.diagnostics.is_empty(),
                "{}: {:?}",
                library.name,
                compilation.diagnostics
            );
            let tree = crate::parse(library.source);
            let keys: Vec<&str> = tree
                .root
                .entries()
                .unwrap_or_default()
                .iter()
                .map(|entry| entry.key.name.as_str())
                .collect();
            assert_eq!(keys, ["lcl", "document", "components"], "{}", library.name);
            let id = tree.root.get("document").and_then(|d| d.get("id"));
            let last = library.name.rsplit('/').next();
            assert_eq!(
                id.and_then(|id| id.scalar()).map(|s| s.value.as_str()),
                last
            );
            assert!(
                library.version().is_some(),
                "{} has no version",
                library.name
            );
        }
    }

    #[test]
    fn a_version_with_another_shape_satisfies_nothing() {
        assert!(!satisfies("1.0", "1.0.0"));
        assert!(!satisfies("1.0.0.0", "1.0.0"));
        assert!(satisfies("1.0.0", "1.0.0"));
    }
}
