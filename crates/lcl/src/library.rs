//! The libraries of components, which a document imports by name.
//!
//! A library is an LCL document that holds only `document`, with its version, and
//! `components`. The official ones live in `libraries/components/` and are compiled into the
//! compiler, so that an import resolves the same way on the command line and in a browser,
//! and with no file to read. A library of the author's own is named `<owner>/<name>` with an
//! owner other than `lonely-chart`, and lives in the story's folder at
//! `libraries/<owner>/<name>/library.lcl.xml`, or `library.lcl` in YAML, read through the
//! package like a Mermaid file (decision record 31). A library is written in XML, the primary
//! spelling, and YAML stays accepted when read (decision record 43). A document imports
//! either kind under an alias and names its components with the alias, as
//! `networking.packet` (design 1, decision 3).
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
//! assert_eq!(library.version().as_deref(), Some("0.1.1"));
//! ```

use std::collections::BTreeMap;

use crate::diagnostic::{Diagnostic, Severity};
use crate::resolution::{Package, Text};
use crate::span::Span;
use crate::syntax::{Node, Syntax, SyntaxTree, parse, parse_as};

/// The owner of the official libraries. An import of a name with this owner is found only
/// among the libraries compiled into the compiler.
pub const OFFICIAL_OWNER: &str = "lonely-chart";

/// The name of the file of a library in XML, the primary spelling, in its folder and in its
/// bundle: the name a new library is written under.
pub const FILE: &str = "library.lcl.xml";

/// The names of the file of a library in either spelling, the primary one first: a story's
/// folder holds one of them (decision record 43).
///
/// ```
/// assert_eq!(lcl::library::FILES, ["library.lcl.xml", "library.lcl"]);
/// ```
pub const FILES: [&str; 2] = ["library.lcl.xml", "library.lcl"];

/// The largest text of a library of the author's own, in bytes. The official ones hold a
/// few kilobytes.
pub const MAX_BYTES: usize = 1024 * 1024;

/// The longest part of the name of a library, in bytes.
const MAX_PART: usize = 64;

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
        Self::components_of(self.source)
    }

    /// The identifiers of the components of the library whose text is `source`.
    pub(crate) fn components_of(source: &str) -> Vec<String> {
        let tree = parse(source);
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
        source: include_str!("../../../libraries/components/kubernetes/library.lcl.xml"),
    },
    Library {
        name: "lonely-chart/networking",
        source: include_str!("../../../libraries/components/networking/library.lcl.xml"),
    },
];

/// The official library of this name, if there is one.
#[must_use]
pub fn find(name: &str) -> Option<&'static Library> {
    OFFICIAL.iter().find(|library| library.name == name)
}

/// True when `name` is the name of a library of the author's own: an owner and a name joined
/// by `/`, each a lowercase letter followed by lowercase letters, digits and hyphens, of at
/// most 64 bytes, and an owner other than [`OFFICIAL_OWNER`].
///
/// ```
/// use lcl::library::is_own;
///
/// assert!(is_own("acme/billing"));
/// assert!(is_own("acme/billing-2"));
/// assert!(!is_own("lonely-chart/billing")); // the owner of the official libraries
/// assert!(!is_own("Acme/Billing")); // lowercase only
/// assert!(!is_own("billing")); // no owner
/// assert!(!is_own("acme/billing/v2")); // three parts
/// ```
#[must_use]
pub fn is_own(name: &str) -> bool {
    let Some((owner, own)) = name.split_once('/') else {
        return false;
    };
    owner != OFFICIAL_OWNER && is_part(owner) && is_part(own)
}

fn is_part(part: &str) -> bool {
    part.len() <= MAX_PART
        && part
            .bytes()
            .next()
            .is_some_and(|first| first.is_ascii_lowercase())
        && part
            .bytes()
            .all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit() || byte == b'-')
}

/// The path of a library of the author's own in a story's folder, in XML, the spelling a
/// new library is written in.
///
/// ```
/// assert_eq!(lcl::library::path_of("acme/billing"), "libraries/acme/billing/library.lcl.xml");
/// ```
#[must_use]
pub fn path_of(name: &str) -> String {
    format!("libraries/{name}/{FILE}")
}

/// The paths a library of the author's own may have in a story's folder, one a spelling, the
/// primary one first.
///
/// ```
/// assert_eq!(
///     lcl::library::paths_of("acme/billing"),
///     ["libraries/acme/billing/library.lcl.xml", "libraries/acme/billing/library.lcl"]
/// );
/// ```
#[must_use]
pub fn paths_of(name: &str) -> [String; 2] {
    FILES.map(|file| format!("libraries/{name}/{file}"))
}

/// The name of the library of the author's own whose file is at `path`: a path whose last
/// four parts are `libraries`, an owner, a name and `library.lcl.xml` or `library.lcl`.
/// Separators of Windows are read as `/`.
///
/// ```
/// use lcl::library::name_at;
///
/// assert_eq!(name_at("story/libraries/acme/billing/library.lcl.xml").as_deref(), Some("acme/billing"));
/// assert_eq!(name_at("libraries/acme/billing/library.lcl").as_deref(), Some("acme/billing"));
/// assert_eq!(name_at("libraries/acme/billing/other.lcl"), None);
/// assert_eq!(name_at("libraries/lonely-chart/networking/library.lcl.xml"), None);
/// ```
#[must_use]
pub fn name_at(path: &str) -> Option<String> {
    let path = path.replace('\\', "/");
    let mut parts = path.rsplit('/');
    let (file, own, owner, folder) = (parts.next()?, parts.next()?, parts.next()?, parts.next()?);
    let name = format!("{owner}/{own}");
    (FILES.contains(&file) && folder == "libraries" && is_own(&name)).then_some(name)
}

/// Check the text of a library of the author's own named `name`: the diagnostics the
/// compiler gives for it as a document, then `LCL-R044` for what a library may not be. A
/// library holds only `lcl`, `document` and `components`, its `document` has a `version`,
/// and its `document.id` is the part of its name after the `/`. The spans are in `source`.
///
/// ```
/// let library = "lcl: 1.0\ndocument: {id: billing, title: Billing, version: 0.1.0}\n\
///                components:\n  - {id: invoice, title: Invoice, states: [{name: draft}]}\n";
/// assert!(lcl::library::check("acme/billing", library).is_empty());
///
/// let codes: Vec<&str> = lcl::library::check("acme/payments", library)
///     .iter()
///     .map(|diagnostic| diagnostic.code)
///     .collect();
/// assert_eq!(codes, ["LCL-R044"]); // the id is not `payments`
/// ```
#[must_use]
pub fn check(name: &str, source: &str) -> Vec<Diagnostic> {
    check_as(name, source, Syntax::of_text(source))
}

/// Check the text of a library of the author's own, as [`check`] does, read in the spelling
/// its file's extension gives rather than the one its first character gives.
///
/// ```
/// use lcl::Syntax;
///
/// let library = r#"<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
///   <document id="billing" title="Billing" version="0.1.0"/>
///   <components>
///     <component id="invoice" title="Invoice">
///       <states>
///         <state name="draft"/>
///       </states>
///     </component>
///   </components>
/// </lcl>
/// "#;
/// assert!(lcl::library::check_as("acme/billing", library, Syntax::Xml).is_empty());
/// let codes: Vec<&str> = lcl::library::check_as("acme/billing", library, Syntax::Yaml)
///     .iter()
///     .map(|diagnostic| diagnostic.code)
///     .collect();
/// assert_eq!(codes, ["LCL-P009"]); // read as YAML, the text is a plain scalar of many lines
/// ```
#[must_use]
pub fn check_as(name: &str, source: &str, syntax: Syntax) -> Vec<Diagnostic> {
    let tree = parse_as(source, syntax);
    if crate::diagnostic::has_error(&tree.diagnostics) {
        return tree.diagnostics;
    }
    let xml = syntax == Syntax::Xml;
    let mut form = Vec::new();
    let mut keys = false;
    for entry in tree.root.entries().unwrap_or_default() {
        let key = entry.key.name.as_str();
        let message = match key {
            "lcl" | "document" | "components" => continue,
            "imports" => "A library imports no library, and this one holds `imports`. Declare the components it needs in it, or import both libraries in the story.".to_owned(),
            _ => format!("A library holds only `document` and `components`, and this one holds `{key}`. Move `{key}` into the story that imports the library."),
        };
        keys = true;
        form.push(Diagnostic::error("LCL-R044", entry.key.span, message));
    }
    let own = name.rsplit('/').next().unwrap_or(name);
    if let Some(document) = tree.root.get("document") {
        if document.get("version").is_none() {
            form.push(Diagnostic::error(
                "LCL-R044",
                document.span,
                if xml {
                    "A library has a `version` in its `document`, which an import asks for. Write `version=\"0.1.0\"` for its first one.".to_owned()
                } else {
                    "A library has a `version` in its `document`, which an import asks for. Write `version: 0.1.0` for its first one.".to_owned()
                },
            ));
        }
        if let Some((id, span)) = document
            .get("id")
            .and_then(|id| Some((id.scalar()?.value.as_str(), id.span)))
            && id != own
        {
            form.push(Diagnostic {
                fix: Some(own.to_owned()),
                ..Diagnostic::error(
                    "LCL-R044",
                    span,
                    format!("Its id is `{id}`, and a library named `{name}` has the id `{own}`, the part of its name after the `/`."),
                )
            });
        }
    }
    // A key a library may not hold is reported alone: compiling an import, a model or a story
    // of a library would report what it cannot read rather than what it may not hold.
    let mut diagnostics = if keys {
        Vec::new()
    } else {
        crate::run_tree(&tree, None).diagnostics
    };
    diagnostics.extend(form);
    crate::diagnostic::sort(&mut diagnostics);
    diagnostics
}

/// A library of the author's own, read from a story's folder.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Own {
    /// The name an import writes, such as `acme/billing`.
    pub name: String,
    /// Its text.
    pub source: String,
}

impl Own {
    /// The version of the library, from its `document.version`.
    #[must_use]
    pub fn version(&self) -> Option<String> {
        let tree = parse(&self.source);
        let version = tree.root.get("document")?.get("version")?.scalar()?;
        Some(version.value.clone())
    }
}

/// What reading a library of the author's own gave.
#[derive(Clone, Debug)]
pub(crate) enum Shelved {
    /// The library, read and checked.
    Read(Own),
    /// The story's folder does not hold it: the resolution pass reports `LCL-R005`.
    Missing,
    /// It could not be read or has a problem, already reported.
    Reported,
}

/// The libraries of the author's own that a document imports, read from its package, by
/// name.
#[derive(Clone, Debug, Default)]
pub(crate) struct Shelf {
    own: BTreeMap<String, Shelved>,
}

impl Shelf {
    /// What reading the library of this name gave, or None when it is not one of the
    /// author's own the document imports.
    pub fn get(&self, name: &str) -> Option<&Shelved> {
        self.own.get(name)
    }
}

/// Read every library of the author's own that the document imports from `package`, with
/// `LCL-R043` for one that cannot be read and `LCL-R044` for one that has a problem, at the
/// import's name, and `LCL-R045` for one this compiler was not given. Without a package, none
/// can be read.
pub(crate) fn shelve(tree: &SyntaxTree, package: Option<&dyn Package>) -> (Shelf, Vec<Diagnostic>) {
    let mut shelf = Shelf::default();
    let mut diagnostics = Vec::new();
    for import in tree
        .root
        .get("imports")
        .and_then(Node::items)
        .unwrap_or_default()
    {
        let Some(written) = import.get("library") else {
            continue;
        };
        let Some(name) = written.scalar().map(|scalar| scalar.value.as_str()) else {
            continue;
        };
        if !is_own(name) || shelf.own.contains_key(name) {
            continue;
        }
        let path = match held(package, &paths_of(name)) {
            Held::One(path) => path,
            Held::None => path_of(name),
            Held::Both(xml, yaml) => {
                diagnostics.push(Diagnostic::error(
                    "LCL-R044",
                    written.span,
                    format!("The story's folder holds the library `{name}` twice, as `{xml}` and as `{yaml}`. Keep one of them: the XML one is the primary spelling."),
                ));
                shelf.own.insert(name.to_owned(), Shelved::Reported);
                continue;
            }
        };
        let not_read = |why: String| {
            Diagnostic::error(
                "LCL-R043",
                written.span,
                format!("The file `{path}` of the library `{name}` cannot be read: {why}."),
            )
        };
        let shelved = match package {
            None => {
                diagnostics.push(Diagnostic::error(
                    "LCL-R045",
                    written.span,
                    format!("The library `{name}` was not read: this compiler was given the document without its folder, which holds `{path}`. `lonely-chart validate` reads it."),
                ));
                Shelved::Reported
            }
            Some(package) if !package.contains(&path) => Shelved::Missing,
            Some(package) => match package.text(&path, MAX_BYTES) {
                Text::Refused(why) => {
                    diagnostics.push(not_read(why));
                    Shelved::Reported
                }
                Text::NotGiven => {
                    diagnostics.push(Diagnostic::error(
                        "LCL-R045",
                        written.span,
                        format!("The library `{name}` was not read here: this compiler was given the path of `{path}` and not its text. `lonely-chart validate` reads it."),
                    ));
                    Shelved::Reported
                }
                Text::Read(source) => match check_as(name, &source, spelling_of(&path))
                    .into_iter()
                    .find(|diagnostic| diagnostic.severity == Severity::Error)
                {
                    Some(problem) => {
                        let line = crate::span::LineIndex::new(&source)
                            .position(&source, problem.span.start)
                            .line;
                        diagnostics.push(Diagnostic::error(
                            "LCL-R044",
                            written.span,
                            format!("The library `{name}` has a problem at line {line} of `{path}`, {}: {} Run `lonely-chart validate {path}`.", problem.code, problem.message),
                        ));
                        Shelved::Reported
                    }
                    None => Shelved::Read(Own {
                        name: name.to_owned(),
                        source,
                    }),
                },
            },
        };
        shelf.own.insert(name.to_owned(), shelved);
    }
    (shelf, diagnostics)
}

/// Which of the paths of one file, one a spelling, a package holds.
pub(crate) enum Held {
    /// It holds none of them.
    None,
    /// It holds this one.
    One(String),
    /// It holds the first two: the file is written twice, once in each spelling.
    Both(String, String),
}

/// Which of `paths`, the same file in each spelling with the primary one first, `package`
/// holds. Without a package, none.
pub(crate) fn held(package: Option<&dyn Package>, paths: &[String; 2]) -> Held {
    let Some(package) = package else {
        return Held::None;
    };
    match paths.clone().map(|path| package.contains(&path)) {
        [true, true] => {
            let [xml, yaml] = paths.clone();
            Held::Both(xml, yaml)
        }
        [true, false] => Held::One(paths[0].clone()),
        [false, true] => Held::One(paths[1].clone()),
        [false, false] => Held::None,
    }
}

/// The spelling of a file by its extension, YAML for a name with no extension of LCL.
pub(crate) fn spelling_of(path: &str) -> Syntax {
    Syntax::of_path(std::path::Path::new(path)).unwrap_or_default()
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

/// A library a document imports, found among the official ones or read from its folder.
pub(crate) struct Imported {
    /// The alias its components are named with: `as`, otherwise the last part of the name.
    pub alias: String,
    /// The name of the library, such as `lonely-chart/networking`.
    pub name: String,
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

/// The libraries a document imports: the official ones, and those of the author's own that
/// `shelf` read. An import of a library that does not exist or was not read is left out; the
/// resolution pass reports it.
pub(crate) fn imported(root: &Node, shelf: &Shelf) -> Vec<Imported> {
    root.get("imports")
        .and_then(Node::items)
        .unwrap_or_default()
        .iter()
        .filter_map(|import| {
            let written = import.get("library")?;
            let name = written.scalar()?.value.as_str();
            let source = match (find(name), shelf.get(name)) {
                (Some(library), _) => library.source,
                (None, Some(Shelved::Read(own))) => own.source.as_str(),
                _ => return None,
            };
            Some(Imported {
                alias: alias(import, name).to_owned(),
                name: name.to_owned(),
                tree: parse(source),
                at: written.span,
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
