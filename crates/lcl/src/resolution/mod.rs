//! The resolution pass: identifiers, references and paths (codes `LCL-R...`).
//!
//! Every identifier of a document names one thing, across imports, entities, relations,
//! signals, components, views, appearances, stories, objectives, scenes and checkpoints
//! (design 3, decision 6). This pass collects them, finds each imported library among the
//! [official ones](crate::library) at a version that satisfies the import, reports an
//! identifier used twice, binds each reference to what it names, and refuses a path that
//! leaves the package before any file is read. It runs only on a document with no parse or
//! schema error.
//!
//! ```
//! let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nmodel:\n  entities:\n    - id: validation\n\
//!               stories:\n  - id: main\n    scenes:\n      - id: one\n        actions:\n          - reveal: validaton\n";
//! let diagnostics = lcl::check(source);
//! assert_eq!(diagnostics[0].code, "LCL-R001");
//! assert_eq!(diagnostics[0].fix.as_deref(), Some("validation"));
//! ```

use std::collections::HashMap;
use std::path::{Path, PathBuf};

pub(crate) mod drawing;
pub(crate) mod hooks;
pub(crate) mod mermaid;

use std::fmt::Write as _;

use crate::assets;
use crate::diagnostic::{Diagnostic, Severity};
use crate::library;
use crate::schema::nearest;
use crate::span::Span;
use crate::syntax::{Node, NodeKind, SyntaxTree};

/// The files of a package, as the compiler sees them. The compiler reads no file itself: a
/// command line gives it a folder, and a browser gives it the files it holds, so the same
/// compiler runs in both (decision record 2).
pub trait Package {
    /// True when the package holds a file at `path`, relative to the document's folder and
    /// already checked to stay inside the package.
    fn contains(&self, path: &str) -> bool;

    /// The text of the file at `path`, of at most `limit` bytes, for a foreign source the
    /// compiler reads, such as a Mermaid file (design 23). A package that holds only the
    /// paths of its files, as a browser that passes a list, gives [`Text::NotGiven`], which
    /// is what this method gives unless a package says otherwise.
    fn text(&self, path: &str, limit: usize) -> Text {
        let _ = (path, limit);
        Text::NotGiven
    }

    /// The bytes of the file at `path`, of at most `limit` bytes, for an image a hook shows
    /// (design 30, decision 17). A package that does not give them, as a browser that passes
    /// only a list of paths, gives [`Bytes::NotGiven`], which is what this method gives unless
    /// a package says otherwise.
    fn bytes(&self, path: &str, limit: usize) -> Bytes {
        let _ = (path, limit);
        Bytes::NotGiven
    }
}

/// What a [`Package`] gives for the bytes of a file.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Bytes {
    /// The bytes of the file, within the limit.
    Read(Vec<u8>),
    /// Why the file cannot be read, in words that finish the sentence "The file cannot be
    /// read: ", such as `it is not a regular file`.
    Refused(String),
    /// The package gives the paths of its files but not their bytes.
    NotGiven,
}

impl Bytes {
    /// The bytes of a file, refused when they pass `limit`.
    ///
    /// ```
    /// use lcl::resolution::Bytes;
    /// assert_eq!(Bytes::of(b"abc", 3), Bytes::Read(b"abc".to_vec()));
    /// assert!(matches!(Bytes::of(b"abcd", 3), Bytes::Refused(_)));
    /// ```
    #[must_use]
    pub fn of(bytes: &[u8], limit: usize) -> Self {
        if bytes.len() > limit {
            Self::Refused(format!(
                "it has {} bytes, more than the {limit} it may have",
                bytes.len()
            ))
        } else {
            Self::Read(bytes.to_vec())
        }
    }
}

/// What a [`Package`] gives for the text of a file.
#[derive(Clone, Debug, PartialEq, Eq)]
pub enum Text {
    /// The text of the file: UTF-8, with no NUL character, within the limit.
    Read(String),
    /// Why the file cannot be read as text, in words that finish the sentence "The file
    /// cannot be read: ", such as `it has 1048577 bytes, more than the 1048576 it may have`.
    Refused(String),
    /// The package gives the paths of its files but not their text.
    NotGiven,
}

impl Text {
    /// The text of `bytes`, refused when they pass `limit`, are not UTF-8 or hold a NUL.
    ///
    /// ```
    /// use lcl::resolution::Text;
    /// assert_eq!(Text::of(b"flowchart LR", 100), Text::Read("flowchart LR".to_owned()));
    /// assert!(matches!(Text::of(b"a\0b", 100), Text::Refused(_)));
    /// assert!(matches!(Text::of(&[0xff], 100), Text::Refused(_)));
    /// assert!(matches!(Text::of(b"abc", 2), Text::Refused(_)));
    /// ```
    #[must_use]
    pub fn of(bytes: &[u8], limit: usize) -> Self {
        if bytes.len() > limit {
            return Self::Refused(format!(
                "it has {} bytes, more than the {limit} it may have",
                bytes.len()
            ));
        }
        match std::str::from_utf8(bytes) {
            Err(error) => Self::Refused(format!(
                "it is not UTF-8 from byte {} on; save it as UTF-8",
                error.valid_up_to()
            )),
            Ok(text) => match text.find('\0') {
                Some(at) => Self::Refused(format!("it holds a NUL character at byte {at}")),
                None => Self::Read(text.to_owned()),
            },
        }
    }
}

/// A package that is a folder on disk: the folder of the document.
#[derive(Clone, Debug)]
pub struct Folder(pub PathBuf);

impl Package for Folder {
    fn contains(&self, path: &str) -> bool {
        self.0.join(Path::new(path)).is_file()
    }

    /// Reads the file following no symbolic link, at any part of its path, so a link inside
    /// the folder cannot bring the text of a file outside it into a plan; refuses anything
    /// that is not a regular file, and reads at most one byte past `limit`. Each part of the
    /// path must be written as the folder writes it, so that a story that a system blind to
    /// case reads, as macOS and Windows are, is read the same on one that is not.
    fn text(&self, path: &str, limit: usize) -> Text {
        match self.read(path, limit) {
            Ok(bytes) => Text::of(&bytes, limit),
            Err(refusal) => Text::Refused(refusal),
        }
    }

    /// Reads the file as [`Folder::text`] does, following no link, and gives its bytes.
    fn bytes(&self, path: &str, limit: usize) -> Bytes {
        match self.read(path, limit) {
            Ok(bytes) => Bytes::of(&bytes, limit),
            Err(refusal) => Bytes::Refused(refusal),
        }
    }
}

impl Folder {
    /// The bytes of the file at `path`, at most one past `limit`, or why it cannot be read.
    fn read(&self, path: &str, limit: usize) -> Result<Vec<u8>, String> {
        use std::io::Read as _;
        let mut at = self.0.clone();
        let parts: Vec<&str> = path.split('/').filter(|part| !part.is_empty()).collect();
        for (number, part) in parts.iter().enumerate() {
            if let Some(written) = written_otherwise(&at, part) {
                return Err(format!(
                    "the folder writes `{written}` where the path says `{part}`, and a system that tells case apart would not find it"
                ));
            }
            at.push(part);
            let metadata = match std::fs::symlink_metadata(&at) {
                Ok(metadata) => metadata,
                Err(error) => return Err(error.to_string()),
            };
            let last = number + 1 == parts.len();
            if metadata.file_type().is_symlink() {
                return Err(format!(
                    "`{}` is a symbolic link, and the compiler follows no link",
                    parts[..=number].join("/")
                ));
            }
            if last && !metadata.is_file() {
                return Err("it is not a regular file".to_owned());
            }
            if last && metadata.len() > limit as u64 {
                return Err(format!(
                    "it has {} bytes, more than the {limit} it may have",
                    metadata.len()
                ));
            }
        }
        let mut bytes = Vec::new();
        std::fs::File::open(&at)
            .and_then(|file| file.take(limit as u64 + 1).read_to_end(&mut bytes))
            .map_err(|error| error.to_string())?;
        Ok(bytes)
    }
}

/// The name an entry of `folder` has when it equals `part` except in case, or None when the
/// folder writes `part` exactly, or holds nothing of that name, or cannot be listed.
fn written_otherwise(folder: &Path, part: &str) -> Option<String> {
    let mut otherwise = None;
    for entry in std::fs::read_dir(folder).ok()?.flatten() {
        let name = entry.file_name();
        let name = name.to_string_lossy();
        if name == part {
            return None;
        }
        if name.eq_ignore_ascii_case(part) {
            otherwise = Some(name.into_owned());
        }
    }
    otherwise
}

/// The kinds of thing an identifier can name.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Kind {
    Import,
    Repository,
    Evidence,
    Component,
    Entity,
    Relation,
    Signal,
    View,
    Appearance,
    Story,
    Objective,
    Scene,
    Checkpoint,
}

impl Kind {
    const fn noun(self) -> &'static str {
        match self {
            Self::Import => "import",
            Self::Repository => "repository",
            Self::Evidence => "record of evidence",
            Self::Component => "component",
            Self::Entity => "entity",
            Self::Relation => "relation",
            Self::Signal => "signal",
            Self::View => "view",
            Self::Appearance => "appearance",
            Self::Story => "story",
            Self::Objective => "objective",
            Self::Scene => "scene",
            Self::Checkpoint => "checkpoint",
        }
    }

    fn with_article(self) -> String {
        let noun = self.noun();
        let article = if noun.starts_with(['a', 'e', 'i', 'o', 'u']) {
            "an"
        } else {
            "a"
        };
        format!("{article} {noun}")
    }
}

/// What a reference may name, for the words of a message.
const SHOWN: &[Kind] = &[Kind::Entity, Kind::Relation, Kind::Appearance];

/// Check identifiers, references and paths. With a package, also check that each path names
/// a file it holds (`LCL-R004`), and read the libraries of the author's own the document
/// imports (`LCL-R043`, `LCL-R044`); without one, paths are checked only for their shape, and
/// such a library cannot be read.
#[must_use]
pub fn check(tree: &SyntaxTree, package: Option<&dyn Package>) -> Vec<Diagnostic> {
    let (shelf, mut diagnostics) = library::shelve(tree, package);
    diagnostics.extend(check_with(tree, package, &shelf));
    diagnostics
}

/// Check as [`check`] does, with the libraries of the author's own already read.
pub(crate) fn check_with(
    tree: &SyntaxTree,
    package: Option<&dyn Package>,
    shelf: &library::Shelf,
) -> Vec<Diagnostic> {
    let mut resolver = Resolver::new(&tree.source, shelf);
    resolver.collect(&tree.root);
    resolver.references(&tree.root);
    resolver.paths(&tree.root, package);
    let mut diagnostics = resolver.diagnostics;
    diagnostics.extend(crate::expression::resolve(tree));
    diagnostics
}

/// Every place an identifier is written: where it is declared, each reference to it, and
/// each expression that reads it, with the span of the name alone. A rename replaces them.
pub(crate) fn occurrences(tree: &SyntaxTree) -> Vec<(String, Span)> {
    let shelf = library::Shelf::default();
    let mut resolver = Resolver::new(&tree.source, &shelf);
    resolver.collect(&tree.root);
    resolver.references(&tree.root);
    resolver.expressions(&tree.root);
    resolver.occurrences
}

struct Resolver<'a> {
    source: &'a str,
    /// The libraries of the author's own the document imports, read from its package.
    shelf: &'a library::Shelf,
    names: HashMap<&'a str, (Kind, Span)>,
    duplicated: Vec<&'a str>,
    /// The components of each imported library, by alias. An import whose library was not
    /// found has none, and references through it are not reported again.
    libraries: HashMap<&'a str, Option<Vec<String>>>,
    /// The asset sets imported, by alias, with the identifiers of their assets; `None` for an
    /// import already reported (decision record 35).
    sets: HashMap<&'a str, Option<Vec<String>>>,
    /// The asset sets found, by alias, to tell a product mark from a drawing of the theme.
    held: HashMap<&'a str, &'static assets::Set>,
    /// The alias of each library imported under another name than its own, by its own name.
    renamed: HashMap<&'a str, &'a str>,
    diagnostics: Vec<Diagnostic>,
    occurrences: Vec<(String, Span)>,
    /// The names of hooks a rename reaches, which `open` writes: an `id`, or the name of the
    /// appearance a hook hangs `on` (design 30, decision 11).
    hooked_on: Vec<&'a str>,
}

/// The items of a list under `key`, or none.
fn list<'a>(node: &'a Node, key: &str) -> &'a [Node] {
    node.get(key).and_then(Node::items).unwrap_or_default()
}

fn text<'a>(node: &'a Node, key: &str) -> Option<(&'a str, Span)> {
    let value = node.get(key)?;
    Some((value.scalar()?.value.as_str(), value.span))
}

impl<'a> Resolver<'a> {
    fn new(source: &'a str, shelf: &'a library::Shelf) -> Self {
        Self {
            source,
            shelf,
            names: HashMap::new(),
            duplicated: Vec::new(),
            libraries: HashMap::new(),
            sets: HashMap::new(),
            held: HashMap::new(),
            renamed: HashMap::new(),
            diagnostics: Vec::new(),
            occurrences: Vec::new(),
            hooked_on: Vec::new(),
        }
    }

    /// The span of the text of a scalar, inside its quotes when it has some.
    fn inside(&self, node: &Node) -> Span {
        let quoted = matches!(
            self.source.as_bytes().get(node.span.start),
            Some(b'\'' | b'"')
        );
        if quoted && node.span.end >= node.span.start + 2 {
            Span::new(node.span.start + 1, node.span.end - 1)
        } else {
            node.span
        }
    }

    /// The names that expressions read, such as `height` in `=height * 2`.
    fn expressions(&mut self, node: &Node) {
        match &node.kind {
            NodeKind::Mapping { entries, .. } => {
                for entry in entries {
                    self.expressions(&entry.value);
                }
            }
            NodeKind::Sequence { items, .. } => {
                for item in items {
                    self.expressions(item);
                }
            }
            NodeKind::Scalar(scalar) if scalar.value.starts_with('=') => {
                let span = self.inside(node);
                let written = &self.source[span.start..span.end];
                if written != scalar.value {
                    return;
                }
                for name in crate::semantic::names_in(written) {
                    let at = span.start + (name.as_ptr() as usize - written.as_ptr() as usize);
                    self.occurrences
                        .push((name.to_owned(), Span::new(at, at + name.len())));
                }
            }
            _ => {}
        }
    }

    // ------------------------------------------------------------------ identifiers

    fn define(&mut self, node: &'a Node, kind: Kind) {
        if let Some((name, span)) = text(node, "id") {
            self.name(name, span, kind);
        }
    }

    fn name(&mut self, name: &'a str, span: Span, kind: Kind) {
        self.occurrences.push((name.to_owned(), span));
        self.declare(name, span, kind);
    }

    /// Declare a name that is not written where it is declared, such as the alias an import
    /// takes from its library's name, so a rename has no text to replace there.
    fn declare(&mut self, name: &'a str, span: Span, kind: Kind) {
        if let Some(&(first_kind, first_span)) = self.names.get(name) {
            self.duplicated.push(name);
            let noun = kind.noun();
            self.diagnostics.push(
                Diagnostic::error(
                    "LCL-R002",
                    span,
                    format!(
                        "The identifier `{name}` already names {}. Give this {noun} another identifier.",
                        first_kind.with_article()
                    ),
                )
                .with_related(format!("The {} `{name}` is here.", first_kind.noun()), first_span),
            );
        } else {
            self.names.insert(name, (kind, span));
        }
    }

    fn collect(&mut self, root: &'a Node) {
        for import in list(root, "imports") {
            self.import(import);
        }
        for repository in list(root, "repositories") {
            self.define(repository, Kind::Repository);
        }
        for record in list(root, "evidence") {
            self.define(record, Kind::Evidence);
        }
        for component in list(root, "components") {
            self.define(component, Kind::Component);
        }
        if let Some(model) = root.get("model") {
            for (key, kind) in [
                ("entities", Kind::Entity),
                ("relations", Kind::Relation),
                ("signals", Kind::Signal),
            ] {
                for item in list(model, key) {
                    self.define(item, kind);
                }
            }
        }
        for view in list(root, "views") {
            self.define(view, Kind::View);
            for appearance in list(view, "appearances") {
                self.define(appearance, Kind::Appearance);
            }
        }
        for story in list(root, "stories") {
            self.define(story, Kind::Story);
            for objective in list(story, "objectives") {
                self.define(objective, Kind::Objective);
            }
            for scene in list(story, "scenes") {
                self.define(scene, Kind::Scene);
                self.checkpoints(list(scene, "actions"));
            }
        }
    }

    /// Declare the alias of an import of a library, and find the library at a version that
    /// satisfies it (`LCL-R005`, `LCL-R006`).
    fn import(&mut self, import: &'a Node) {
        if import.get("library").is_none()
            && let Some((name, name_span)) = text(import, "assets")
        {
            self.import_set(import, name, name_span);
            return;
        }
        let Some((name, name_span)) = text(import, "library") else {
            return;
        };
        let alias = library::alias(import, name);
        let own = name.rsplit('/').next().unwrap_or(name);
        if own != alias {
            self.renamed.insert(own, alias);
        }
        match import.get("as") {
            Some(written) => self.name(alias, written.span, Kind::Import),
            None => self.declare(alias, name_span, Kind::Import),
        }
        if library::find(name).is_none() && library::is_own(name) {
            self.own(import, name, name_span, alias);
            return;
        }
        let Some(found) = library::find(name) else {
            let names = library::OFFICIAL.iter().map(|library| library.name);
            let suggestion = nearest(name, names);
            let mut message = format!("There is no library `{name}`.");
            if let Some(suggestion) = suggestion {
                message.push_str(" Did you mean `");
                message.push_str(suggestion);
                message.push_str("`?");
            } else {
                let names: Vec<String> = library::OFFICIAL
                    .iter()
                    .map(|library| format!("`{}`", library.name))
                    .collect();
                message.push_str(" The libraries are ");
                message.push_str(&join(&names, "and"));
                message.push('.');
            }
            let mut diagnostic = Diagnostic::error("LCL-R005", name_span, message);
            diagnostic.fix = suggestion.map(str::to_owned);
            self.diagnostics.push(diagnostic);
            self.libraries.insert(alias, None);
            // The references were likely written for the alias of the right name.
            if import.get("as").is_none()
                && let Some(suggestion) = suggestion
            {
                let meant = suggestion.rsplit('/').next().unwrap_or(suggestion);
                self.libraries.entry(meant).or_insert(None);
            }
            return;
        };
        if let (Some((asked, asked_span)), Some(held)) = (text(import, "version"), found.version())
            && !library::satisfies(&held, asked)
        {
            // No fix: an older version may lack what the document was written for.
            self.diagnostics.push(Diagnostic::error(
                "LCL-R006",
                asked_span,
                format!("`{name}` {asked} is not available: the library is at version {held}. Ask for `{held}`, and check the library's history for what changed."),
            ));
        }
        self.libraries.insert(alias, Some(found.components()));
    }

    /// Declare the alias of an import of an asset set, and find the set at a version that
    /// satisfies it (`LCL-R060` for a set the compiler does not hold, `LCL-R006` for the
    /// version, `LCL-R063` for a set whose drawings the page has not given the compiler yet).
    fn import_set(&mut self, import: &'a Node, name: &'a str, name_span: Span) {
        let alias = library::alias(import, name);
        match import.get("as") {
            Some(written) => self.name(alias, written.span, Kind::Import),
            None => self.declare(alias, name_span, Kind::Import),
        }
        let Some(set) = assets::find(name) else {
            let names = assets::OFFICIAL.iter().map(|set| set.name);
            let suggestion = nearest(name, names);
            let mut message = format!("There is no asset set `{name}`.");
            if let Some(suggestion) = suggestion {
                message.push_str(" Did you mean `");
                message.push_str(suggestion);
                message.push_str("`?");
            } else if !name.starts_with("lonely-chart/") {
                message.push_str(" The compiler holds only the asset sets of `lonely-chart`, and a set of your own cannot be imported yet.");
            } else {
                let names: Vec<String> = assets::OFFICIAL
                    .iter()
                    .map(|set| format!("`{}`", set.name))
                    .collect();
                message.push_str(" The asset sets are ");
                message.push_str(&join(&names, "and"));
                message.push('.');
            }
            let mut diagnostic = Diagnostic::error("LCL-R060", name_span, message);
            diagnostic.fix = suggestion.map(str::to_owned);
            self.diagnostics.push(diagnostic);
            self.sets.insert(alias, None);
            if import.get("as").is_none()
                && let Some(suggestion) = suggestion
            {
                let meant = suggestion.rsplit('/').next().unwrap_or(suggestion);
                self.sets.entry(meant).or_insert(None);
            }
            return;
        };
        let held = set.version();
        if let Some((asked, asked_span)) = text(import, "version")
            && !library::satisfies(&held, asked)
        {
            self.diagnostics.push(Diagnostic::error(
                "LCL-R006",
                asked_span,
                format!("`{name}` {asked} is not available: the asset set is at version {held}. Ask for `{held}`, and check the set's history for what changed."),
            ));
        }
        if !set.is_loaded() {
            // A page gives the WebAssembly module a set's drawings when a document imports it
            // (decision record 42); until then the names written after the alias are not checked.
            self.diagnostics.push(Diagnostic::error(
                "LCL-R063",
                name_span,
                format!("The drawings of the asset set `{name}` have not reached this compiler. The page that runs it gives them when a document imports the set: reload the page, and if this stays, start `lonely-chart serve` again."),
            ));
            self.sets.insert(alias, None);
            return;
        }
        self.sets.insert(
            alias,
            Some(set.assets().iter().map(|asset| asset.id.clone()).collect()),
        );
        self.held.insert(alias, set);
    }

    /// Refuse a `stroke` or a `stroke-width` on an appearance drawn by the mark of a product,
    /// which is drawn as its owner draws it, in its owner's color and never recolored
    /// (`LCL-R061`, decision record 38), or by a badge, which is drawn on its product's color
    /// (`LCL-R062`, decision record 41). An alias already reported as imported twice gives no
    /// second message.
    fn mark_stroke(&mut self, asset: &Node, key: &str, value: &Node) {
        let Some(name) = asset.scalar().map(|scalar| scalar.value.as_str()) else {
            return;
        };
        let Some((alias, id)) = name.split_once('.') else {
            return;
        };
        if self.duplicated.contains(&alias) {
            return;
        }
        let Some(found) = self.held.get(alias).and_then(|set| set.asset(id)) else {
            return;
        };
        if let Some(badge) = &found.badge {
            let drawn = badge.color.as_ref().map_or_else(
                || "written in the theme's colors".to_owned(),
                |color| {
                    format!(
                        "written on its color `{color}` in black or white, whichever reads on it"
                    )
                },
            );
            self.diagnostics.push(Diagnostic::error(
                "LCL-R062",
                value.span,
                format!(
                    "`{name}` is a badge, {product} {drawn}, so it takes no `{key}`. Remove the `{key}`: only a drawing of a concept takes a color or a width of line.",
                    product = badge.name,
                ),
            ));
            return;
        }
        let Some(mark) = found.mark.as_ref() else {
            return;
        };
        self.diagnostics.push(Diagnostic::error(
            "LCL-R061",
            value.span,
            format!(
                "`{name}` is {whose}, drawn as its owner draws it, in `{color}`, so it takes no `{key}`. Remove the `{key}`: only a drawing of a concept takes a color or a width of line.",
                whose = mark
                    .owner
                    .as_ref()
                    .map_or_else(|| "the mark of a product".to_owned(), |owner| format!("a mark of {owner}")),
                color = mark.color,
            ),
        ));
    }

    /// Bind the `asset` of an appearance: `alias.identifier`, an asset of an imported set
    /// (`LCL-R001` otherwise).
    fn bind_asset(&mut self, node: &Node) {
        let Some(scalar) = node.scalar() else { return };
        let inside = self.inside(node);
        let Some((alias, name)) = scalar.value.split_once('.') else {
            let mut message = format!("`{}` names no asset set.", scalar.value);
            let sets: Vec<&str> = self.sets.keys().copied().collect();
            if let [only] = sets[..] {
                let _ = write!(
                    message,
                    " Write it after the alias of its set, as `{only}.{}`.",
                    scalar.value
                );
            } else {
                message.push_str(" Write it after the alias of the asset set it comes from, as `shapes.cylinder`, and import the set under `imports`.");
            }
            let mut diagnostic = Diagnostic::error("LCL-R001", node.span, message);
            if let [only] = sets[..] {
                diagnostic.fix = Some(format!("{only}.{}", scalar.value));
            }
            self.diagnostics.push(diagnostic);
            return;
        };
        if inside.end - inside.start == scalar.value.len() {
            self.occurrences.push((
                alias.to_owned(),
                Span::new(inside.start, inside.start + alias.len()),
            ));
        }
        if self.duplicated.contains(&alias) {
            return;
        }
        let assets = match self.sets.get(alias) {
            Some(Some(assets)) => assets,
            Some(None) => return,
            None => {
                let message = if self.libraries.contains_key(alias) {
                    format!(
                        "`{alias}` is a library of components, and `asset` takes an asset of a set. Import the set with `assets:`, or give the entity the component."
                    )
                } else {
                    let aliases = self.sets.keys().copied();
                    match nearest(alias, aliases) {
                        Some(suggestion) => format!(
                            "No asset set of this document is imported as `{alias}`. Did you mean `{suggestion}`?"
                        ),
                        None => format!(
                            "No asset set of this document is imported as `{alias}`. Import it under `imports`, as `- {{assets: lonely-chart/{alias}, version: 0.1.0}}`."
                        ),
                    }
                };
                let suggestion = nearest(alias, self.sets.keys().copied());
                let mut diagnostic = Diagnostic::error("LCL-R001", node.span, message);
                diagnostic.fix = suggestion.map(|suggestion| format!("{suggestion}.{name}"));
                self.diagnostics.push(diagnostic);
                return;
            }
        };
        if assets.iter().any(|asset| asset == name) {
            return;
        }
        let suggestion = nearest(name, assets.iter().map(String::as_str));
        let mut message = format!("The asset set imported as `{alias}` has no asset `{name}`.");
        if let Some(suggestion) = suggestion {
            message.push_str(" Did you mean `");
            message.push_str(suggestion);
            message.push_str("`?");
        } else {
            message.push_str(" Its assets are `");
            message.push_str(&assets.join("`, `"));
            message.push_str("`.");
        }
        let mut diagnostic = Diagnostic::error("LCL-R001", node.span, message);
        diagnostic.fix = suggestion.map(|suggestion| format!("{alias}.{suggestion}"));
        self.diagnostics.push(diagnostic);
    }

    /// Find a library of the author's own among those read from the package (`LCL-R005`
    /// when the folder does not hold it, `LCL-R006` for a version that does not satisfy the
    /// import).
    fn own(&mut self, import: &'a Node, name: &str, name_span: Span, alias: &'a str) {
        let own = match self.shelf.get(name) {
            Some(library::Shelved::Read(own)) => own,
            Some(library::Shelved::Missing) => {
                let [xml, yaml] = library::paths_of(name);
                self.diagnostics.push(Diagnostic::error(
                    "LCL-R005",
                    name_span,
                    format!("There is no library `{name}`: the story's folder holds no `{xml}`, nor `{yaml}` in YAML. Unpack the library's bundle into the folder with `lonely-chart unpack`, or write the library there."),
                ));
                self.libraries.insert(alias, None);
                return;
            }
            // Reported when it was read, or not read at all, as for the occurrences.
            Some(library::Shelved::Reported) | None => {
                self.libraries.insert(alias, None);
                return;
            }
        };
        let components = library::Library::components_of(&own.source);
        if let (Some((asked, asked_span)), Some(held)) = (text(import, "version"), own.version())
            && !library::satisfies(&held, asked)
        {
            self.diagnostics.push(Diagnostic::error(
                "LCL-R006",
                asked_span,
                format!("`{name}` {asked} is not available: the library in the story's folder is at version {held}. Ask for `{held}`, or unpack the version the story was written for."),
            ));
        }
        self.libraries.insert(alias, Some(components));
    }

    fn checkpoints(&mut self, actions: &'a [Node]) {
        for action in actions {
            let Some(entry) = action.entries().and_then(<[_]>::first) else {
                continue;
            };
            match entry.key.name.as_str() {
                "checkpoint" => {
                    let id = entry.value.get("id").unwrap_or(&entry.value);
                    if let Some(scalar) = id.scalar() {
                        self.name(&scalar.value, id.span, Kind::Checkpoint);
                    }
                }
                "together" | "then" => {
                    let inner = entry.value.get("actions").unwrap_or(&entry.value);
                    self.checkpoints(inner.items().unwrap_or_default());
                }
                _ => {}
            }
        }
    }

    // ------------------------------------------------------------------ references

    /// Bind a reference to what it names. `allowed` is what the field may name, and `field`
    /// is how the message calls the field.
    /// Note a name written in `node` as an occurrence, when it names something of the
    /// document, without reporting one that does not.
    fn note(&mut self, node: &Node) {
        let Some(scalar) = node.scalar() else { return };
        let name = scalar.value.as_str();
        if !self.names.contains_key(name) {
            return;
        }
        let inside = self.inside(node);
        if inside.end - inside.start == name.len() {
            self.occurrences.push((name.to_owned(), inside));
        }
    }

    /// Note the name written in `node` as an occurrence, whatever it names.
    fn occur(&mut self, node: &Node) {
        let Some(scalar) = node.scalar() else { return };
        let inside = self.inside(node);
        if inside.end - inside.start == scalar.value.len() {
            self.occurrences.push((scalar.value.clone(), inside));
        }
    }

    fn bind(&mut self, node: &Node, allowed: &[Kind], field: &str) {
        let Some(scalar) = node.scalar() else { return };
        let reference = scalar.value.as_str();
        let (view, name) = match reference.split_once('/') {
            Some((view, name)) => (Some(view), name),
            None => (None, reference),
        };
        let inside = self.inside(node);
        if inside.end - inside.start == reference.len() {
            let name_start = inside.end - name.len();
            if let Some(view) = view {
                self.occurrences.push((
                    view.to_owned(),
                    Span::new(inside.start, inside.start + view.len()),
                ));
            }
            self.occurrences
                .push((name.to_owned(), Span::new(name_start, inside.end)));
        }
        if let Some(view) = view {
            self.bind_name(view, node.span, &[Kind::View], field);
        }
        self.bind_name(name, node.span, allowed, field);
    }

    /// Bind the component of an entity: one of the document, or `alias.name`, one of an
    /// imported library.
    fn bind_component(&mut self, node: &Node) {
        let Some(scalar) = node.scalar() else { return };
        let Some((alias, name)) = scalar.value.split_once('.') else {
            self.bind(node, &[Kind::Component], "component");
            return;
        };
        let inside = self.inside(node);
        if inside.end - inside.start == scalar.value.len() {
            self.occurrences.push((
                alias.to_owned(),
                Span::new(inside.start, inside.start + alias.len()),
            ));
        }
        if self.duplicated.contains(&alias) {
            return;
        }
        let components = match self.libraries.get(alias) {
            Some(Some(components)) => components,
            Some(None) => return,
            None if self.sets.contains_key(alias) => {
                self.diagnostics.push(Diagnostic::error(
                    "LCL-R001",
                    node.span,
                    format!("`{alias}` is an asset set, and `component` takes a component of a library. Draw the entity with the asset in its appearance, as `asset: {alias}.{name}`."),
                ));
                return;
            }
            None => {
                let aliases = self.libraries.keys().copied();
                let suggestion = self
                    .renamed
                    .get(alias)
                    .copied()
                    .or_else(|| nearest(alias, aliases));
                let mut message = format!("No import of this document is named `{alias}`.");
                match suggestion {
                    Some(suggestion) => {
                        message.push_str(" Did you mean `");
                        message.push_str(suggestion);
                        message.push_str("`?");
                    }
                    None => message.push_str(
                        " Import the library under `imports`, with `as` to give it this name.",
                    ),
                }
                let mut diagnostic = Diagnostic::error("LCL-R001", node.span, message);
                diagnostic.fix = suggestion.map(|suggestion| format!("{suggestion}.{name}"));
                self.diagnostics.push(diagnostic);
                return;
            }
        };
        if components.iter().any(|component| component == name) {
            return;
        }
        let suggestion = nearest(name, components.iter().map(String::as_str));
        let mut message = format!("The library imported as `{alias}` has no component `{name}`.");
        if let Some(suggestion) = suggestion {
            message.push_str(" Did you mean `");
            message.push_str(suggestion);
            message.push_str("`?");
        } else {
            message.push_str(" Its components are `");
            message.push_str(&components.join("`, `"));
            message.push_str("`.");
        }
        let mut diagnostic = Diagnostic::error("LCL-R001", node.span, message);
        diagnostic.fix = suggestion.map(|suggestion| format!("{alias}.{suggestion}"));
        self.diagnostics.push(diagnostic);
    }

    fn bind_name(&mut self, name: &str, span: Span, allowed: &[Kind], field: &str) {
        if self.duplicated.contains(&name) {
            return;
        }
        match self.names.get(name) {
            Some(&(kind, _)) if allowed.contains(&kind) => {}
            Some(&(kind, _)) => {
                let wanted: Vec<String> = allowed.iter().map(|kind| kind.with_article()).collect();
                let wanted = join_or(&wanted);
                self.diagnostics.push(Diagnostic::error(
                    "LCL-R001",
                    span,
                    format!(
                        "`{name}` names {}, and `{field}` takes {wanted}.",
                        kind.with_article()
                    ),
                ));
            }
            None => {
                let candidates = self
                    .names
                    .iter()
                    .filter(|(_, (kind, _))| allowed.contains(kind))
                    .map(|(candidate, _)| *candidate);
                let suggestion = nearest(name, candidates);
                let mut message = format!("Nothing in this document is named `{name}`.");
                if let Some(suggestion) = suggestion {
                    message.push_str(" Did you mean `");
                    message.push_str(suggestion);
                    message.push_str("`?");
                }
                let mut diagnostic = Diagnostic::error("LCL-R001", span, message);
                diagnostic.fix = suggestion.map(str::to_owned);
                self.diagnostics.push(diagnostic);
            }
        }
    }

    fn references(&mut self, root: &'a Node) {
        for record in list(root, "evidence") {
            if let Some(repository) = record.get("repository") {
                self.bind(repository, &[Kind::Repository], "repository");
            }
        }
        let mut cited: Vec<&str> = Vec::new();
        if let Some(model) = root.get("model") {
            for entity in list(model, "entities") {
                if let Some(component) = entity.get("component") {
                    self.bind_component(component);
                }
                self.cite(entity, &mut cited);
            }
            for relation in list(model, "relations") {
                for end in ["from", "to"] {
                    if let Some(node) = relation.get(end) {
                        self.bind(node, &[Kind::Entity], end);
                    }
                }
                self.cite(relation, &mut cited);
            }
        }
        self.uncited(root, &cited);
        for view in list(root, "views") {
            for appearance in list(view, "appearances") {
                if let Some(entity) = appearance.get("entity") {
                    self.bind(entity, &[Kind::Entity], "entity");
                }
                if let Some(relation) = appearance.get("relation") {
                    self.bind(relation, &[Kind::Relation], "relation");
                }
                if let Some(asset) = appearance.get("asset") {
                    self.bind_asset(asset);
                    for key in ["stroke", "stroke-width"] {
                        if let Some(value) = appearance.get(key) {
                            self.mark_stroke(asset, key, value);
                        }
                    }
                }
            }
            self.members(view);
            for hook in list(view, "hooks") {
                // The checks of hooks report a view or an appearance that does not exist;
                // here they are only noted, so that a rename reaches them.
                for key in ["view", "dive", "on"] {
                    if let Some(node) = hook.get(key) {
                        self.note(node);
                    }
                }
                if let Some(id) = hook.get("id") {
                    self.occur(id);
                }
            }
        }
        let named_otherwise: Vec<&str> = list(root, "views")
            .iter()
            .flat_map(|view| list(view, "hooks"))
            .filter(|hook| hook.get("on").is_none() && hook.get("id").is_none())
            .filter_map(hooks::name_of)
            .collect();
        self.hooked_on = list(root, "views")
            .iter()
            .flat_map(|view| list(view, "hooks"))
            .filter_map(|hook| text(hook, "id").or_else(|| text(hook, "on")))
            .map(|(name, _)| name)
            .filter(|name| !named_otherwise.contains(name))
            .collect();
        for story in list(root, "stories") {
            for scene in list(story, "scenes") {
                self.scene(scene);
            }
        }
    }

    /// Bind the records of evidence an entity or a relation cites, and note them as cited.
    fn cite<'n>(&mut self, node: &'n Node, cited: &mut Vec<&'n str>) {
        for record in list(node, "evidence") {
            self.bind(record, &[Kind::Evidence], "evidence");
            if let Some(scalar) = record.scalar() {
                cited.push(scalar.value.as_str());
            }
        }
    }

    /// Warn of each record of evidence that no entity and no relation cites (`LCL-R046`).
    fn uncited(&mut self, root: &Node, cited: &[&str]) {
        for record in list(root, "evidence") {
            let Some((id, span)) = text(record, "id") else {
                continue;
            };
            if cited.contains(&id) || self.duplicated.contains(&id) {
                continue;
            }
            self.diagnostics.push(Diagnostic::new(
                "LCL-R046",
                Severity::Warning,
                span,
                format!(
                    "No entity and no relation cites the evidence `{id}`. Name it in the `evidence` of what it backs, or remove it."
                ),
            ));
        }
    }

    /// Bind the members of each group of a view. A member names an appearance of the same
    /// view: its own `id`, or the entity or the relation it shows (`LCL-R007` otherwise).
    fn members(&mut self, view: &Node) {
        let appearances = list(view, "appearances");
        let view_id = text(view, "id").map(|(id, _)| id);
        let shown: Vec<&str> = appearances
            .iter()
            .flat_map(|appearance| ["id", "entity", "relation"].map(|key| text(appearance, key)))
            .flatten()
            .map(|(name, _)| name)
            .collect();
        for appearance in appearances {
            let Some(group) = text(appearance, "id").map(|(id, _)| id) else {
                continue;
            };
            for member in list(appearance, "members") {
                self.bind(member, SHOWN, "members");
                let Some(scalar) = member.scalar() else {
                    continue;
                };
                let reference = scalar.value.as_str();
                let (other_view, name) = match reference.split_once('/') {
                    Some((view, name)) => (Some(view), name),
                    None => (None, reference),
                };
                let known = self.names.contains_key(name) && !self.duplicated.contains(&name);
                let elsewhere = other_view.is_some_and(|other| Some(other) != view_id);
                if known && (elsewhere || !shown.contains(&name)) {
                    let view_name = view_id.unwrap_or("this view");
                    self.diagnostics.push(Diagnostic::error(
                        "LCL-R007",
                        member.span,
                        format!(
                            "The view `{view_name}` does not show `{name}`, so its group `{group}` cannot hold it. A group holds appearances of its own view."
                        ),
                    ));
                }
            }
        }
    }

    fn scene(&mut self, scene: &Node) {
        if let Some(view) = scene.get("view") {
            self.bind(view, &[Kind::View], "view");
        }
        for objective in list(scene, "covers") {
            self.bind(objective, &[Kind::Objective], "covers");
        }
        if let Some(next) = scene.get("next") {
            self.bind(next, &[Kind::Scene], "next");
        }
        if let Some(from) = scene.get("from-checkpoint") {
            self.bind(from, &[Kind::Scene, Kind::Checkpoint], "from-checkpoint");
        }
        for choice in list(scene, "choices") {
            if let Some(target) = choice.get("scene") {
                self.bind(target, &[Kind::Scene], "scene");
            }
        }
        self.actions(list(scene, "actions"));
    }

    fn actions(&mut self, actions: &[Node]) {
        for action in actions {
            let Some(entry) = action.entries().and_then(<[_]>::first) else {
                continue;
            };
            let name = entry.key.name.as_str();
            let value = &entry.value;
            let full = matches!(value.kind, NodeKind::Mapping { .. });
            match name {
                "reveal" | "hide" | "spotlight" | "fade" | "move" | "zoom" | "pan" => {
                    let target = if full {
                        value.get("target")
                    } else {
                        Some(value)
                    };
                    if let Some(target) = target {
                        self.targets(target, name);
                    }
                }
                "set-state" => {
                    if let Some(target) = value.get("target") {
                        self.bind(target, &[Kind::Entity], "target");
                    }
                }
                "set" => {
                    if let Some(signal) = value.get("signal") {
                        self.bind(signal, &[Kind::Signal], "signal");
                    }
                }
                "transition" => {
                    if let Some(to) = value.get("to") {
                        self.bind(to, &[Kind::View], "to");
                    }
                }
                "open" => {
                    let hook = if full { value.get("hook") } else { Some(value) };
                    if let Some(hook) = hook
                        && hook
                            .scalar()
                            .is_some_and(|name| self.hooked_on.contains(&name.value.as_str()))
                    {
                        self.occur(hook);
                    }
                }
                "together" | "then" => {
                    let inner = if full {
                        value.get("actions")
                    } else {
                        Some(value)
                    };
                    self.actions(inner.and_then(Node::items).unwrap_or_default());
                }
                _ => {}
            }
        }
    }

    fn targets(&mut self, target: &Node, field: &str) {
        match target.items() {
            Some(items) => {
                for item in items {
                    self.bind(item, SHOWN, field);
                }
            }
            None => self.bind(target, SHOWN, field),
        }
    }

    // ------------------------------------------------------------------ paths

    fn paths(&mut self, root: &Node, package: Option<&dyn Package>) {
        // Every view backed by a file names it with `source`, a hook that shows an image names
        // it with `image` (design 30, decision 17), and so does every capture its picture
        // (decision record 48).
        let written = list(root, "views").iter().flat_map(|view| {
            text(view, "source").into_iter().chain(
                list(view, "hooks")
                    .iter()
                    .filter_map(|hook| text(hook, "image")),
            )
        });
        let captures = list(root, "evidence")
            .iter()
            .filter_map(|record| text(record, "image"));
        let named: Vec<_> = written.chain(captures).collect();
        for (path, span) in named {
            if let Some(problem) = leaves_package(path) {
                self.diagnostics.push(Diagnostic::error(
                    "LCL-R003",
                    span,
                    format!("`{path}` {problem}. A path is relative to the document's folder and stays inside it."),
                ));
            } else if let Some(package) = package
                && !package.contains(path)
            {
                self.diagnostics.push(Diagnostic::error(
                    "LCL-R004",
                    span,
                    format!("The package has no file `{path}`. Check the path, which is relative to the document's folder."),
                ));
            }
        }
    }
}

/// Why a path leaves the package, or None when it stays inside: an absolute path, or one
/// whose `..` climb above the document's folder.
pub(crate) fn leaves_package(path: &str) -> Option<&'static str> {
    let bytes = path.as_bytes();
    let drive = bytes.len() >= 2 && bytes[0].is_ascii_alphabetic() && bytes[1] == b':';
    if path.starts_with('/') || path.starts_with('\\') || drive {
        return Some("is an absolute path");
    }
    let mut depth = 0usize;
    for part in path.split(['/', '\\']) {
        match part {
            "" | "." => {}
            ".." => {
                if depth == 0 {
                    return Some("leaves the package");
                }
                depth -= 1;
            }
            _ => depth += 1,
        }
    }
    None
}

/// `a`, `a or b`, `a, b or c`.
fn join_or(words: &[String]) -> String {
    join(words, "or")
}

/// The words joined by commas, and the last one by `conjunction`.
pub(crate) fn join(words: &[String], conjunction: &str) -> String {
    match words {
        [] => String::new(),
        [one] => one.clone(),
        [rest @ .., last] => format!("{} {conjunction} {last}", rest.join(", ")),
    }
}

#[cfg(test)]
mod tests {
    use super::leaves_package;

    #[test]
    fn a_path_stays_inside_the_package_or_is_refused() {
        assert_eq!(leaves_package("diagrams/payment.mmd"), None);
        assert_eq!(leaves_package("a/../b.png"), None);
        assert_eq!(leaves_package("../b.png"), Some("leaves the package"));
        assert_eq!(leaves_package("a/../../b.png"), Some("leaves the package"));
        assert_eq!(leaves_package("/etc/hosts"), Some("is an absolute path"));
        assert_eq!(leaves_package("C:\\Windows"), Some("is an absolute path"));
    }
}
