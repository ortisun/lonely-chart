//! What a part of a document may hold, for the inspector of the studio and for an agent: the
//! keys its part of the schema allows, the type of each, which are required, which are basic,
//! and the value each has now (design 10, contract 1; design 2, decision 4).
//!
//! ```
//! let tree = lcl::parse("lcl: 1.0\nmodel:\n  entities:\n    - {id: pod, title: Pod}\n");
//! let pod = lcl::schema::describe(&tree, "model/entities/pod").expect("an entity is there");
//! assert_eq!(pod.part, "entity");
//! let title = pod.keys.iter().find(|key| key.name == "title").expect("an entity has a title");
//! assert_eq!((title.kind, title.basic, title.value.as_deref()), ("text", true, Some("Pod")));
//! ```

use schemars::JsonSchema;
use serde::Serialize;

use super::definition::{self, ObjectSchema, Type};
use crate::syntax::{Node, SyntaxTree};

/// What a part of a document may hold: the answer of [`describe`].
#[derive(Clone, Debug, Serialize, JsonSchema)]
pub struct Description {
    /// The name of the part, as a message says it: `entity`, `appearance`, `scene`.
    pub part: &'static str,
    /// The path of the part, as it was asked for.
    pub path: String,
    /// Every key the part allows, in the order of the canonical form.
    pub keys: Vec<KeyDescription>,
}

/// One key a part allows.
#[derive(Clone, Debug, Serialize, JsonSchema)]
pub struct KeyDescription {
    /// The key, as it is written.
    pub name: &'static str,
    /// The type of its value, in one word: `text`, `identifier`, `reference`, `number`,
    /// `length`, `angle`, `color`, `boolean`, `point`, `size`, `choice`, `list`, `object` and
    /// the others of the schema.
    pub kind: &'static str,
    /// The words a `choice` takes; empty for any other type.
    pub choices: Vec<&'static str>,
    /// Whether the part needs it.
    pub required: bool,
    /// Whether it is one of the few keys that matter first, shown before the others.
    pub basic: bool,
    /// Its value as the document writes it, or `null` when the part does not have it. A
    /// document of XML gives it as a transaction's `source` writes it, on one line of YAML,
    /// such as `[760, 490]`, so that the value shown is the value an edit sends back.
    pub value: Option<String>,
}

/// What the part at `path` may hold, or `None` when the path names nothing or names a single
/// value. Paths are written as a transaction writes them; an item of a list is named by its
/// `id`, its `entity`, its `relation` or `#n`.
///
/// A view takes the keys of its `kind`, an appearance with `members` the keys of a group, and
/// an action or a record of evidence is not described.
#[must_use]
pub fn describe(tree: &SyntaxTree, path: &str) -> Option<Description> {
    let mut node = &tree.root;
    let mut ty = Type::Object(&definition::ROOT);
    for segment in path.split('/').filter(|segment| !segment.is_empty()) {
        if let Type::List(inner) = ty {
            let items = node.items()?;
            node = &items[item_index(items, segment)?];
            ty = *inner;
        } else {
            let schema = object_schema(ty, node)?;
            let field = schema.field(segment)?;
            node = node.get(segment)?;
            ty = field.ty;
        }
    }
    let schema = object_schema(ty, node)?;
    node.entries()?;
    let group = schema.name == "appearance" && node.get("members").is_some();
    let keys = schema
        .fields
        .iter()
        .filter(|field| !group || definition::GROUP_KEYS.contains(&field.name))
        .map(|field| KeyDescription {
            name: field.name,
            kind: kind_of(field.ty),
            choices: match field.ty {
                Type::Choice(words) => words.to_vec(),
                _ => Vec::new(),
            },
            required: field.required,
            basic: field.basic,
            value: node.get(field.name).map(|value| match tree.syntax {
                crate::Syntax::Yaml => value.span.text(&tree.source).trim_end().to_owned(),
                crate::Syntax::Xml => crate::convert::yaml::inline(value),
            }),
        })
        .collect();
    Some(Description {
        part: if group { "group" } else { schema.name },
        path: path.to_owned(),
        keys,
    })
}

/// The part of the schema a node takes: an object's own, or a view's by its `kind`.
fn object_schema(ty: Type, node: &Node) -> Option<&'static ObjectSchema> {
    match ty {
        Type::Object(schema) => Some(schema),
        Type::View => node
            .get("kind")
            .and_then(Node::scalar)
            .and_then(|kind| definition::view_schema(&kind.value)),
        _ => None,
    }
}

/// The item of a list a segment names, by the rule of transactions (design 5, decision 2).
fn item_index(items: &[Node], segment: &str) -> Option<usize> {
    if let Some(number) = segment.strip_prefix('#') {
        let position: usize = number.parse().ok()?;
        return (1..=items.len()).contains(&position).then(|| position - 1);
    }
    items.iter().position(|item| {
        let name = |key: &str| {
            item.get(key)
                .and_then(Node::scalar)
                .map(|scalar| scalar.value.as_str())
        };
        let named = name("id")
            .or_else(|| name("entity"))
            .or_else(|| name("relation"));
        named == Some(segment) || item.scalar().is_some_and(|scalar| scalar.value == segment)
    })
}

/// The type of a field in one word.
const fn kind_of(ty: Type) -> &'static str {
    match ty {
        Type::Text => "text",
        Type::Identifier => "identifier",
        Type::Name => "name",
        Type::Reference => "reference",
        Type::Qualified => "qualified",
        Type::Version => "version",
        Type::Number => "number",
        Type::Length => "length",
        Type::Duration => "duration",
        Type::Angle => "angle",
        Type::Color => "color",
        Type::Boolean => "boolean",
        Type::Path => "path",
        Type::Expression => "expression",
        Type::NumberOrExpression => "number-or-expression",
        Type::Point => "point",
        Type::Size => "size",
        Type::Region => "region",
        Type::Range => "range",
        Type::Choice(_) => "choice",
        Type::Targets => "targets",
        Type::List(_) => "list",
        Type::Object(_) | Type::View | Type::Evidence => "object",
        Type::Action => "action",
        Type::Extensions => "extensions",
        Type::RepositoryPath => "repository-path",
        Type::Revision => "revision",
        Type::Lines => "lines",
        Type::Operation => "operation",
        Type::Url => "url",
        Type::Symbol => "symbol",
        Type::TestNames => "test-names",
    }
}

#[cfg(test)]
mod tests {
    use super::describe;

    const OSI: &str = include_str!("../../../../examples/golden/osi-model/document.lcl.xml");

    #[test]
    fn an_appearance_gives_its_keys_its_basic_ones_and_their_values() {
        let tree = crate::parse(OSI);
        let transport =
            describe(&tree, "views/stack/appearances/transport").expect("Transport is there");
        assert_eq!(transport.part, "appearance");
        let basic: Vec<&str> = transport
            .keys
            .iter()
            .filter(|key| key.basic)
            .map(|key| key.name)
            .collect();
        assert_eq!(basic, ["shape", "at", "size", "text", "fill", "stroke"]);
        let at = transport
            .keys
            .iter()
            .find(|key| key.name == "at")
            .expect("an appearance has at");
        assert_eq!(
            (at.kind, at.value.as_deref()),
            ("point", Some("[760, 490]"))
        );
        let shape = transport
            .keys
            .iter()
            .find(|key| key.name == "shape")
            .expect("and a shape");
        assert_eq!(shape.choices, ["rectangle", "ellipse", "text", "line"]);
        let fill = transport
            .keys
            .iter()
            .find(|key| key.name == "fill")
            .expect("and a fill");
        assert_eq!(fill.value, None);
    }

    #[test]
    fn a_group_gives_the_keys_of_a_group_and_a_view_the_keys_of_its_kind() {
        let tree = crate::parse(OSI);
        let group =
            describe(&tree, "views/hosts/appearances/sender-stack").expect("the group is there");
        assert_eq!(group.part, "group");
        let names: Vec<&str> = group.keys.iter().map(|key| key.name).collect();
        assert_eq!(
            names,
            ["id", "members", "shape", "fill", "stroke", "stroke-width"]
        );
        let view = describe(&tree, "views/stack").expect("the view is there");
        assert_eq!(view.part, "view");
        assert!(view.keys.iter().any(|key| key.name == "appearances"));
    }

    #[test]
    fn names_nothing_for_a_single_value_a_missing_part_or_an_action() {
        let tree = crate::parse(OSI);
        assert!(describe(&tree, "document/title").is_none());
        assert!(describe(&tree, "model/entities/nothing").is_none());
        assert!(describe(&tree, "stories/#1/scenes/#1/actions/#1").is_none());
        assert_eq!(
            describe(&tree, "document").map(|document| document.part),
            Some("document")
        );
    }
}
