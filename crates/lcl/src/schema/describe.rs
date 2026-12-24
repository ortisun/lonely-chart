//! What a part of a document may hold, for the inspector of the studio and for an agent: the
//! keys its part of the schema allows, the type of each, which are required, which are basic,
//! and the value each has now, written in the document's own spelling (design 10, contract 1;
//! design 2, decision 4; design 1, contract 6).
//!
//! ```
//! let tree = lcl::parse("lcl: 1.0\nmodel:\n  entities:\n    - {id: pod, title: Pod}\n");
//! let pod = lcl::schema::describe(&tree, "model/entities/pod").expect("an entity is there");
//! assert_eq!(pod.part, "entity");
//! let title = pod.keys.iter().find(|key| key.name == "title").expect("an entity has a title");
//! assert_eq!((title.kind, title.basic, title.value.as_deref()), ("text", true, Some("Pod")));
//!
//! // In XML a value is the text of its attribute: a point is `760, 490`, not `[760, 490]`.
//! let xml = lcl::convert::convert(
//!     "lcl: 1.0\nviews:\n  - id: v\n    kind: canvas\n    appearances:\n      - {id: box, at: [760, 490]}\n",
//!     lcl::Syntax::Yaml,
//!     lcl::Syntax::Xml,
//! )
//! .expect("it converts");
//! let found = lcl::schema::describe(&lcl::parse(&xml), "views/v/appearances/box").expect("the box");
//! let at = found.keys.iter().find(|key| key.name == "at").expect("a box has a place");
//! assert_eq!(found.spelling, lcl::Syntax::Xml);
//! assert_eq!((at.value.as_deref(), at.example.as_deref()), (Some("760, 490"), Some("760, 490")));
//! ```

use schemars::JsonSchema;
use serde::Serialize;

use super::definition::{self, ActionSchema, ObjectSchema, Type};
use super::value;
use crate::syntax::{Node, Syntax, SyntaxTree};

/// What a part of a document may hold: the answer of [`describe`].
#[derive(Clone, Debug, Serialize, JsonSchema)]
pub struct Description {
    /// The name of the part, as a message says it: `entity`, `appearance`, `scene`, or the
    /// name of an action, such as `move`.
    pub part: &'static str,
    /// The path of the part, as it was asked for.
    pub path: String,
    /// The spelling of the document, in which every `value` and `example` is written, and in
    /// which a transaction's [`Value::Written`](crate::transaction::Value::Written) is read.
    pub spelling: Syntax,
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
    /// Whether it is one of the few keys that matter first, shown before the others. Every
    /// key of an action is, since an action has few.
    pub basic: bool,
    /// Its value as the document writes it, or `null` when the part does not have it. YAML
    /// gives the text of the value on its line, such as `[760, 490]` or `"#1f6feb"`; XML gives
    /// the text of its attribute with its references replaced, such as `760, 490`,
    /// `application message` or `#1f6feb`, or the text of its element for a sentence. A
    /// transaction's `written` value takes the same text back.
    pub value: Option<String>,
    /// A value of its type in the document's spelling, for the help of a field: `[760, 490]`
    /// in YAML and `760, 490` in XML for a point; `null` for a text, and for a part or a list
    /// of parts, which has no value of one line.
    pub example: Option<&'static str>,
    /// The items of a list of parts, of actions or of texts, in their order, each with its
    /// path and its name, so a list can be shown one item a row; empty when the part does not
    /// write the list, and `null` for any other key.
    pub items: Option<Vec<ItemDescription>>,
}

/// One item of a list of parts, as [`KeyDescription::items`] gives it.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
pub struct ItemDescription {
    /// The path of the item, which `move` and `remove` take: `stories/main/scenes/one/choices/#1`.
    pub path: String,
    /// The path whose description gives the item's fields: the path of the item, or for an
    /// action the path with the action's name, `stories/main/scenes/one/actions/#2/move`.
    pub fields: String,
    /// The name of its part, such as `choice` or `appearance`, or of its action, such as
    /// `move`.
    pub part: String,
    /// What names it, in the document's spelling: its `id`, `entity`, `relation`, `name`,
    /// `label` or `title`; for an action, its target or the value of its first field, such as
    /// `message` or `1s`; for a text, the text. `null` when nothing names it, as for
    /// `together`.
    pub name: Option<String>,
    /// The item as the document writes it, from column 0: its lines in YAML, its element in
    /// XML. A transaction's `add` takes it back as a `written` value, to copy the item.
    pub value: String,
}

/// Where a path leads in the schema: to a value of a type, or into an action, whose fields
/// depend on its name.
#[derive(Clone, Copy)]
enum Place {
    Value(Type),
    Action(&'static ActionSchema),
}

/// The end of a walk along a path: the node there, when the document writes it, its place in
/// the schema, and the name of the field that holds it.
struct Walk<'t> {
    node: Option<&'t Node>,
    place: Place,
    name: &'static str,
}

/// Walk a path through the tree and the schema together, by the rule of transactions. A key
/// the document does not write is reached with no node, so that a transaction can learn the
/// type of a key it adds.
fn walk<'t>(tree: &'t SyntaxTree, path: &str) -> Option<Walk<'t>> {
    let mut at = Walk {
        node: Some(&tree.root),
        place: Place::Value(Type::Object(&definition::ROOT)),
        name: "",
    };
    for segment in path.split('/').filter(|segment| !segment.is_empty()) {
        at = step(&at, segment)?;
    }
    Some(at)
}

fn step<'t>(at: &Walk<'t>, segment: &str) -> Option<Walk<'t>> {
    match at.place {
        Place::Value(Type::List(inner)) => {
            let items = at.node?.items()?;
            Some(Walk {
                node: Some(&items[item_index(items, segment)?]),
                place: Place::Value(*inner),
                name: at.name,
            })
        }
        // An action is a mapping of one key, its name: `{move: {target: pod, to: [1, 2]}}`.
        Place::Value(Type::Action) => {
            let entries = at.node?.entries()?;
            let [entry] = entries else { return None };
            let action =
                definition::action_schema(segment).filter(|_| entry.key.name == segment)?;
            Some(Walk {
                node: Some(&entry.value),
                place: Place::Action(action),
                name: action.name,
            })
        }
        Place::Value(ty) => {
            let field = object_schema(ty, at.node)?.field(segment)?;
            Some(Walk {
                node: at.node.and_then(|node| node.get(segment)),
                place: Place::Value(field.ty),
                name: field.name,
            })
        }
        Place::Action(action) => {
            let node = at.node?;
            let short = is_short(node);
            if let Some(field) = action.object.field(segment) {
                // The short form, `reveal: pod`, is the value of the field it fills.
                let node = if short {
                    (action.short == Some(field.name)).then_some(node)
                } else {
                    node.get(segment)
                };
                return Some(Walk {
                    node,
                    place: Place::Value(field.ty),
                    name: field.name,
                });
            }
            // `together: [...]` names its actions by their places, `together/#1`.
            let items = node.items().filter(|_| action.short == Some("actions"))?;
            Some(Walk {
                node: Some(&items[item_index(items, segment)?]),
                place: Place::Value(Type::Action),
                name: "actions",
            })
        }
    }
}

/// Whether the value of an action is its short form: a value, not a mapping of fields.
fn is_short(node: &Node) -> bool {
    node.entries().is_none() && !node.is_empty()
}

/// The name and the type of the field a path names, when the schema knows it, whether or not
/// the document writes it: what a transaction needs to read a value in the document's
/// spelling.
pub(crate) fn field_at(tree: &SyntaxTree, path: &str) -> Option<(&'static str, Type)> {
    let at = walk(tree, path)?;
    match at.place {
        Place::Value(ty) => Some((at.name, ty)),
        Place::Action(_) => None,
    }
}

/// The name of the element that holds the field at `path` in XML: the field's own name, or
/// for the actions of `together` and `then` the name of the action, whose element holds them.
pub(crate) fn element_at(path: &str, name: &'static str) -> &'static str {
    let parent = path
        .rsplit('/')
        .nth(1)
        .and_then(definition::action_schema)
        .filter(|action| action.short == Some("actions") && name == "actions");
    parent.map_or(name, |action| action.name)
}

/// What the part at `path` may hold, or `None` when the path names nothing or names a single
/// value. Paths are written as a transaction writes them; an item of a list is named by its
/// `id`, its `entity`, its `relation` or `#n`.
///
/// A view takes the keys of its `kind`, an appearance with `members` the keys of a group, and
/// an action is described under its name, as `stories/main/scenes/one/actions/#2/move`, with
/// the keys of that action. A record of evidence is not described.
#[must_use]
pub fn describe(tree: &SyntaxTree, path: &str) -> Option<Description> {
    let at = walk(tree, path)?;
    let node = at.node?;
    let spelling = tree.syntax;
    let key = |field: &definition::Field, value: Option<&Node>, basic: bool| KeyDescription {
        name: field.name,
        kind: kind_of(field.ty),
        choices: match field.ty {
            Type::Choice(words) => words.to_vec(),
            _ => Vec::new(),
        },
        required: field.required,
        basic,
        value: value
            .map(|value| value::written(value, field.name, &field.ty, spelling, &tree.source)),
        example: value::example(&field.ty, spelling),
        items: items_of(tree, path, field, value),
    };
    if let Place::Action(action) = at.place {
        let short = is_short(node);
        let keys = action
            .object
            .fields
            .iter()
            .map(|field| {
                let value = if short {
                    (action.short == Some(field.name)).then_some(node)
                } else {
                    node.get(field.name)
                };
                key(field, value, true)
            })
            .collect();
        return Some(Description {
            part: action.name,
            path: path.to_owned(),
            spelling,
            keys,
        });
    }
    let Place::Value(ty) = at.place else {
        return None;
    };
    let schema = object_schema(ty, Some(node))?;
    node.entries()?;
    let group = schema.name == "appearance" && node.get("members").is_some();
    // A connector draws a relation between two boxes: it has no place or size of its own.
    let connector = schema.name == "appearance"
        && !group
        && node.get("relation").is_some()
        && node.get("entity").is_none();
    let mut keys: Vec<KeyDescription> = schema
        .fields
        .iter()
        .filter(|field| !group || definition::GROUP_KEYS.contains(&field.name))
        .filter(|field| !connector || definition::CONNECTOR_KEYS.contains(&field.name))
        .filter(|field| connector || !definition::CONNECTOR_ONLY.contains(&field.name))
        .map(|field| {
            let basic = if connector {
                definition::CONNECTOR_BASIC.contains(&field.name)
            } else {
                field.basic
            };
            key(field, node.get(field.name), basic)
        })
        .collect();
    // A connector lists its keys in the order of its style: route, line, ends, color.
    if connector {
        keys.sort_by_key(|key| {
            definition::CONNECTOR_KEYS
                .iter()
                .position(|name| *name == key.name)
        });
    }
    Some(Description {
        part: if group {
            "group"
        } else if connector {
            "connector"
        } else {
            schema.name
        },
        path: path.to_owned(),
        spelling,
        keys,
    })
}

/// The items of the field `field` of the part at `path`, when it is a list of parts, of
/// actions or of texts.
fn items_of(
    tree: &SyntaxTree,
    path: &str,
    field: &definition::Field,
    value: Option<&Node>,
) -> Option<Vec<ItemDescription>> {
    let inner = match field.ty {
        Type::List(inner @ (Type::Object(_) | Type::View | Type::Evidence | Type::Action)) => {
            Some(*inner)
        }
        Type::TestNames | Type::Operations => None,
        _ => return None,
    };
    let items = value.and_then(Node::items).unwrap_or_default();
    let spelling = tree.syntax;
    let source = tree.source.as_str();
    Some(
        items
            .iter()
            .enumerate()
            .map(|(at, item)| {
                // The actions of `together` are named by their places in it, `together/#1`.
                let item_path =
                    if element_at(&format!("{path}/{}", field.name), field.name) == field.name {
                        format!("{path}/{}/#{}", field.name, at + 1)
                    } else {
                        format!("{path}/#{}", at + 1)
                    };
                let shown = |node: &Node, name: &str, ty: &Type| {
                    value::written(node, name, ty, spelling, source)
                };
                let whole = match spelling {
                    Syntax::Yaml => shown(item, field.name, &field.ty),
                    Syntax::Xml => crate::xml::lines::dedent(
                        item.span.text(source),
                        &crate::xml::lines::prefix_at(source, item.span.start),
                    ),
                };
                match inner {
                    Some(Type::Action) => {
                        let entry = item.entries().and_then(|entries| entries.first());
                        let name = entry.map_or("action", |entry| entry.key.name.as_str());
                        let schema = definition::action_schema(name);
                        let named = entry.zip(schema).and_then(|(entry, action)| {
                            let body = &entry.value;
                            if is_short(body) {
                                let short =
                                    action.short.and_then(|short| action.object.field(short))?;
                                if short.name == "actions" {
                                    return None;
                                }
                                return Some(shown(body, short.name, &short.ty));
                            }
                            action
                                .object
                                .fields
                                .iter()
                                .filter(|each| each.name != "actions")
                                .find_map(|each| {
                                    body.get(each.name)
                                        .map(|node| shown(node, each.name, &each.ty))
                                })
                        });
                        ItemDescription {
                            fields: format!("{item_path}/{name}"),
                            path: item_path,
                            part: name.to_owned(),
                            name: named,
                            value: whole,
                        }
                    }
                    Some(ty) => {
                        let schema = object_schema(ty, Some(item));
                        let named = ["id", "entity", "relation", "name", "label", "title"]
                            .iter()
                            .find_map(|key| item.get(key).and_then(Node::scalar))
                            .map(|scalar| scalar.value.clone());
                        ItemDescription {
                            fields: item_path.clone(),
                            path: item_path,
                            part: schema.map_or("item", |schema| schema.name).to_owned(),
                            name: named,
                            value: whole,
                        }
                    }
                    None => ItemDescription {
                        fields: item_path.clone(),
                        path: item_path,
                        part: "name".to_owned(),
                        name: item.scalar().map(|scalar| scalar.value.clone()),
                        value: whole,
                    },
                }
            })
            .collect(),
    )
}

/// The part of the schema a node takes: an object's own, or a view's by its `kind`.
fn object_schema(ty: Type, node: Option<&Node>) -> Option<&'static ObjectSchema> {
    match ty {
        Type::Object(schema) => Some(schema),
        Type::View => node?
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
pub(super) const fn kind_of(ty: Type) -> &'static str {
    match ty {
        Type::Text => "text",
        Type::Identifier => "identifier",
        Type::Name => "name",
        Type::Reference => "reference",
        Type::Qualified => "qualified",
        Type::Version => "version",
        Type::Number | Type::Percent => "number",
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
        Type::Points => "points",
        Type::Bends => "bends",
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
        Type::Operations => "operations",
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
        assert_eq!(
            basic,
            [
                "shape",
                "at",
                "size",
                "text",
                "text-align",
                "vertical-align",
                "fill",
                "stroke"
            ]
        );
        let at = transport
            .keys
            .iter()
            .find(|key| key.name == "at")
            .expect("an appearance has at");
        assert_eq!((at.kind, at.value.as_deref()), ("point", Some("760, 490")));
        let shape = transport
            .keys
            .iter()
            .find(|key| key.name == "shape")
            .expect("and a shape");
        assert_eq!(
            shape.choices,
            ["rectangle", "ellipse", "diamond", "text", "line"]
        );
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
        // The place, the size and the title of a container, and the lock, beside the frame.
        assert_eq!(
            names,
            [
                "id",
                "members",
                "shape",
                "at",
                "size",
                "text",
                "fill",
                "stroke",
                "stroke-width",
                "locked"
            ]
        );
        let view = describe(&tree, "views/stack").expect("the view is there");
        assert_eq!(view.part, "view");
        assert!(view.keys.iter().any(|key| key.name == "appearances"));
    }

    #[test]
    fn a_connector_gives_its_route_its_line_and_its_ends_first() {
        let tree = crate::parse(
            "lcl: 1.0\ndocument: {id: d, title: D}\nmodel:\n  entities: [{id: a}, {id: b}]\n  relations: [{id: a-to-b, from: a, to: b}]\nviews:\n  - id: v\n    kind: canvas\n    appearances:\n      - {entity: a}\n      - {entity: b}\n      - {relation: a-to-b, connector: elbow, line: dashed, head: open}\n",
        );
        let connector =
            describe(&tree, "views/v/appearances/a-to-b").expect("the connector is there");
        assert_eq!(connector.part, "connector");
        let names: Vec<&str> = connector.keys.iter().map(|key| key.name).collect();
        assert_eq!(names, crate::schema::definition::CONNECTOR_KEYS);
        let basic: Vec<&str> = connector
            .keys
            .iter()
            .filter(|key| key.basic)
            .map(|key| key.name)
            .collect();
        assert_eq!(basic, crate::schema::definition::CONNECTOR_BASIC);
        let head = connector
            .keys
            .iter()
            .find(|key| key.name == "head")
            .expect("a head");
        assert_eq!(head.choices, crate::schema::definition::HEADS);
        assert!(head.choices.contains(&"crowfoot-many"));
        assert_eq!(head.value.as_deref(), Some("open"));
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
