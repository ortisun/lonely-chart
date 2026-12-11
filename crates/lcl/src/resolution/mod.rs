//! The resolution stage: identifiers, references and paths (codes `LCL-R...`).
//!
//! Every identifier of a document names one thing, across entities, relations, signals,
//! components, views, appearances, stories, objectives, scenes and checkpoints (design 3,
//! decision 6). This stage collects them, reports an identifier used twice, binds each
//! reference to what it names, and refuses a path that leaves the package before any file is
//! read. It runs only on a document with no parse or schema error.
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

use crate::diagnostic::Diagnostic;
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
}

/// A package that is a folder on disk: the folder of the document.
#[derive(Clone, Debug)]
pub struct Folder(pub PathBuf);

impl Package for Folder {
    fn contains(&self, path: &str) -> bool {
        self.0.join(Path::new(path)).is_file()
    }
}

/// The kinds of thing an identifier can name.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Kind {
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
/// a file it holds (`LCL-R004`); without one, paths are checked only for their shape.
#[must_use]
pub fn check(tree: &SyntaxTree, package: Option<&dyn Package>) -> Vec<Diagnostic> {
    let mut resolver = Resolver::new(&tree.source);
    resolver.collect(&tree.root);
    resolver.references(&tree.root);
    resolver.paths(&tree.root, package);
    resolver.diagnostics
}

/// Every place an identifier is written: where it is declared, each reference to it, and
/// each expression that reads it, with the span of the name alone. A rename replaces them.
pub(crate) fn occurrences(tree: &SyntaxTree) -> Vec<(String, Span)> {
    let mut resolver = Resolver::new(&tree.source);
    resolver.collect(&tree.root);
    resolver.references(&tree.root);
    resolver.expressions(&tree.root);
    resolver.occurrences
}

struct Resolver<'a> {
    source: &'a str,
    names: HashMap<&'a str, (Kind, Span)>,
    duplicated: Vec<&'a str>,
    diagnostics: Vec<Diagnostic>,
    occurrences: Vec<(String, Span)>,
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
    fn new(source: &'a str) -> Self {
        Self {
            source,
            names: HashMap::new(),
            duplicated: Vec::new(),
            diagnostics: Vec::new(),
            occurrences: Vec::new(),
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

    fn references(&mut self, root: &Node) {
        if let Some(model) = root.get("model") {
            for entity in list(model, "entities") {
                if let Some(component) = entity.get("component") {
                    self.bind(component, &[Kind::Component], "component");
                }
            }
            for relation in list(model, "relations") {
                for end in ["from", "to"] {
                    if let Some(node) = relation.get(end) {
                        self.bind(node, &[Kind::Entity], end);
                    }
                }
            }
        }
        for view in list(root, "views") {
            for appearance in list(view, "appearances") {
                if let Some(entity) = appearance.get("entity") {
                    self.bind(entity, &[Kind::Entity], "entity");
                }
                if let Some(relation) = appearance.get("relation") {
                    self.bind(relation, &[Kind::Relation], "relation");
                }
            }
        }
        for story in list(root, "stories") {
            for scene in list(story, "scenes") {
                self.scene(scene);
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
                "reveal" | "hide" | "spotlight" | "fade" | "move" | "zoom" => {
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
        for view in list(root, "views") {
            for key in ["source", "asset"] {
                let Some((path, span)) = text(view, key) else {
                    continue;
                };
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
}

/// Why a path leaves the package, or None when it stays inside: an absolute path, or one
/// whose `..` climb above the document's folder.
fn leaves_package(path: &str) -> Option<&'static str> {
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
    match words {
        [] => String::new(),
        [one] => one.clone(),
        [rest @ .., last] => format!("{} or {last}", rest.join(", ")),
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
