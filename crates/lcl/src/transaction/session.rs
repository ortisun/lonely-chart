//! A document kept open for editing: its text, its tree and the last plan that compiled, so
//! that a transaction neither parses nor compiles the document before it again
//! ([design 10](https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/designs/10-the-studio.md),
//! decision 4).

use super::{Applied, Editor, Options, Place, Refusal, Transaction, apply_tree, value_end};
use crate::diagnostic::Diagnostic;
use crate::lowering::Plan;
use crate::resolution::Package;
use crate::span::Span;
use crate::syntax::{Node, NodeKind, SyntaxTree, parse};

/// A document open for editing.
///
/// ```
/// use lcl::transaction::{Operation, Options, Session, Transaction, Value};
///
/// let source = "lcl: 1.0\ndocument:\n  id: x\n  title: Old\n";
/// let mut session = Session::open(source, None);
/// assert!(session.diagnostics().is_empty());
/// let title = session.locate("document/title").expect("the title is there");
/// assert_eq!(&source[title.start..title.end], "title: Old");
/// assert_eq!(session.path_at(source.find("Old").unwrap()).as_deref(), Some("document/title"));
///
/// let edit = Transaction::new(vec![Operation::set("document/title", Value::text("New"))]);
/// let applied = session.apply(&edit, Options::default(), None).expect("it applies");
/// assert_eq!(session.source(), "lcl: 1.0\ndocument:\n  id: x\n  title: New\n");
/// session.apply(&applied.inverse, Options::default(), None).expect("undo applies");
/// assert_eq!(session.source(), source);
/// ```
#[derive(Clone, Debug)]
pub struct Session {
    tree: SyntaxTree,
    plan: Option<Plan>,
    diagnostics: Vec<Diagnostic>,
}

impl Session {
    /// Open a document: parse it and compile it once, with the files of `package`.
    #[must_use]
    pub fn open(source: &str, package: Option<&dyn Package>) -> Self {
        let tree = parse(source);
        let compilation = crate::run_tree(&tree, package);
        Self {
            tree,
            plan: compilation.plan,
            diagnostics: compilation.diagnostics,
        }
    }

    /// The text of the document as it is now.
    #[must_use]
    pub fn source(&self) -> &str {
        &self.tree.source
    }

    /// The last plan that compiled, kept while the text has an error, so that a canvas can
    /// go on showing it.
    #[must_use]
    pub const fn plan(&self) -> Option<&Plan> {
        self.plan.as_ref()
    }

    /// The diagnostics of the text as it is now.
    #[must_use]
    pub fn diagnostics(&self) -> &[Diagnostic] {
        &self.diagnostics
    }

    /// Apply a transaction. On success the session holds the new text; the patch compares the
    /// new plan with the last plan that compiled.
    ///
    /// # Errors
    ///
    /// The [`Refusal`] of [`super::apply_with`]; the session is unchanged then.
    pub fn apply(
        &mut self,
        transaction: &Transaction,
        options: Options,
        package: Option<&dyn Package>,
    ) -> Result<Applied, Refusal> {
        let (applied, tree) = apply_tree(
            self.tree.clone(),
            self.plan.as_ref(),
            transaction,
            options,
            package,
        )?;
        self.tree = tree;
        self.diagnostics.clone_from(&applied.diagnostics);
        if let Some(plan) = &applied.plan {
            self.plan = Some(plan.clone());
        }
        Ok(applied)
    }

    /// The span of what a path names: a key with its value, or an item. `None` when the path
    /// names nothing or the text does not parse.
    #[must_use]
    pub fn locate(&self, path: &str) -> Option<Span> {
        match (Editor { tree: &self.tree }).find(path).ok()? {
            Place::Entry { mapping, index } => {
                let entry = &mapping.entries()?[index];
                Some(Span::new(
                    entry.key.span.start,
                    value_end(&entry.value).max(entry.key.span.end),
                ))
            }
            Place::Item { list, index } => Some(list.items()?[index].span),
            Place::Missing { .. } => None,
        }
    }

    /// The text of what a path names, as the value of a transaction writes it: the text of
    /// the key and its value, or of the item, in a document of YAML; the same on one line of
    /// YAML in a document of XML, such as `{entity: pod, at: [760, 490]}`, so that a copy
    /// pastes into either spelling. `None` when the path names nothing.
    ///
    /// ```
    /// use lcl::transaction::Session;
    ///
    /// let xml = format!(
    ///     "<lcl xmlns='{}' version='1.0'><document id='x' title='X'/><model><entities><entity id='pod' title='Pod'/></entities></model></lcl>",
    ///     lcl::xml::NAMESPACE
    /// );
    /// let session = Session::open(&xml, None);
    /// assert_eq!(session.text_of("model/entities/pod").as_deref(), Some("{id: pod, title: Pod}"));
    /// ```
    #[must_use]
    pub fn text_of(&self, path: &str) -> Option<String> {
        if self.tree.syntax == crate::Syntax::Yaml {
            return self
                .locate(path)
                .map(|span| span.text(&self.tree.source).to_owned());
        }
        match (Editor { tree: &self.tree }).find(path).ok()? {
            Place::Entry { mapping, index } => {
                let entry = &mapping.entries()?[index];
                Some(format!(
                    "{}: {}",
                    entry.key.name,
                    crate::convert::yaml::inline(&entry.value)
                ))
            }
            Place::Item { list, index } => {
                Some(crate::convert::yaml::inline(&list.items()?[index]))
            }
            Place::Missing { .. } => None,
        }
    }

    /// The path of the innermost key or item that holds a byte, named as a transaction names
    /// it: `views/cluster/appearances/web-1/at`. `None` outside every key.
    #[must_use]
    pub fn path_at(&self, offset: usize) -> Option<String> {
        path_at(&self.tree, offset)
    }

    /// What the part at `path` may hold: its keys, their types, which are basic and their
    /// values, as [`crate::schema::describe`] gives them. `None` when the path names no part.
    #[must_use]
    pub fn describe(&self, path: &str) -> Option<crate::schema::Description> {
        crate::schema::describe(&self.tree, path)
    }

    /// The tree of the text as it is now.
    #[must_use]
    pub const fn tree(&self) -> &SyntaxTree {
        &self.tree
    }
}

/// The path of the innermost key or item of a tree that holds a byte, as
/// [`Session::path_at`] gives it.
///
/// ```
/// let tree = lcl::syntax::parse("lcl: 1.0\nmodel:\n  entities:\n    - {id: pod, title: Pod}\n");
/// assert_eq!(lcl::transaction::path_at(&tree, 50).as_deref(), Some("model/entities/pod/title"));
/// assert_eq!(lcl::transaction::path_at(&tree, 0).as_deref(), Some("lcl"));
/// ```
#[must_use]
pub fn path_at(tree: &SyntaxTree, offset: usize) -> Option<String> {
    let mut segments: Vec<String> = Vec::new();
    let mut node = &tree.root;
    loop {
        let next = match &node.kind {
            NodeKind::Mapping { entries, .. } => entries.iter().find_map(|entry| {
                let end = value_end(&entry.value).max(entry.key.span.end);
                (entry.key.span.start <= offset && offset <= end)
                    .then(|| (entry.key.name.clone(), &entry.value))
            }),
            NodeKind::Sequence { items, .. } => {
                items.iter().enumerate().find_map(|(index, item)| {
                    (item.span.start <= offset && offset <= item.span.end)
                        .then(|| (segment_of(item, index), item))
                })
            }
            NodeKind::Scalar(_) | NodeKind::Empty => None,
        };
        match next {
            Some((segment, child)) => {
                segments.push(segment);
                node = child;
            }
            None => break,
        }
    }
    (!segments.is_empty()).then(|| segments.join("/"))
}

/// The segment that names an item, by the rule of design 5, decision 2: its `id`, its
/// `entity` or its `relation`, the name itself in a list of names, or `#n` counted from 1.
pub(crate) fn segment_of(item: &Node, index: usize) -> String {
    let name = |key: &str| {
        item.get(key)
            .and_then(Node::scalar)
            .map(|scalar| scalar.value.clone())
    };
    name("id")
        .or_else(|| name("entity"))
        .or_else(|| name("relation"))
        .or_else(|| item.scalar().map(|scalar| scalar.value.clone()))
        .unwrap_or_else(|| format!("#{}", index + 1))
}
