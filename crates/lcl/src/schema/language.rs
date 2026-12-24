//! The parts of the language and the keys each takes, read from the schema itself: what a
//! person or an agent who writes a document from nothing needs to know before a document
//! exists to [`describe`](super::describe). The tool `guide` of `lonely-chart mcp` gives it
//! to an agent, so what it teaches is what the compiler checks.
//!
//! ```
//! use lcl::schema::{actions, parts};
//!
//! let parts = parts(lcl::Syntax::Xml);
//! let scene = parts.iter().find(|part| part.at == "stories/scenes").expect("a story has scenes");
//! assert_eq!(scene.name, "scene");
//! let title = scene.keys.iter().find(|key| key.name == "title").expect("a scene has a title");
//! assert_eq!((title.kind, title.required, title.basic), ("text", false, true));
//!
//! // A view takes the keys of its kind, and so do its appearances.
//! let canvas = parts.iter().find(|part| part.at == "views" && part.kinds == ["canvas"]);
//! assert!(canvas.is_some_and(|view| view.keys.iter().any(|key| key.name == "size")));
//!
//! // An example is written in the spelling asked for.
//! let appearance = parts.iter().find(|part| part.at == "views/appearances").expect("a canvas");
//! let at = appearance.keys.iter().find(|key| key.name == "at").expect("a place");
//! assert_eq!(at.example, Some("760, 490"));
//!
//! let reveal = actions(lcl::Syntax::Xml).into_iter().find(|action| action.name == "reveal");
//! assert_eq!(reveal.expect("an action").short, Some("target"));
//! ```

use super::definition::{self, Field, ObjectSchema, Type};
use super::describe::kind_of;
use super::value;
use crate::syntax::Syntax;

/// One part of a document, as the schema defines it: [`parts`] gives every one.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Part {
    /// The name of the part, as a message says it: `entity`, `scene`, `view`.
    pub name: &'static str,
    /// Where the part is written, the keys from the top of the file joined by `/`:
    /// `model/entities`, `stories/scenes`; empty for the file itself.
    pub at: String,
    /// For a view, a part of a view and a record of evidence, the values of `kind` that give
    /// the part these keys, such as `canvas`; empty for any other part.
    pub kinds: Vec<&'static str>,
    /// Every key the part allows, in the order of the canonical form.
    pub keys: Vec<Key>,
}

/// One key of a [`Part`] or of an [`ActionPart`].
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Key {
    /// The key, as it is written.
    pub name: &'static str,
    /// The type of its value in one word, as [`KeyDescription::kind`](super::KeyDescription::kind)
    /// gives it: `text`, `identifier`, `reference`, `point`, `choice`, `list`, `object`.
    pub kind: &'static str,
    /// The words a `choice` takes; empty for any other type.
    pub choices: Vec<&'static str>,
    /// Whether the part needs it.
    pub required: bool,
    /// Whether it is one of the few keys that matter first (design 2, decision 4). Every key
    /// of an action is.
    pub basic: bool,
    /// A value of its type in the spelling asked for, or `None` for a text and for a part or
    /// a list of parts.
    pub example: Option<&'static str>,
}

/// One action of a scene, as the schema defines it: [`actions`] gives every one.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct ActionPart {
    /// The name of the action, as a document writes it: `reveal`, `set-state`.
    pub name: &'static str,
    /// The key its short form fills: `reveal: pod` fills `target`. `None` for an action with
    /// no short form.
    pub short: Option<&'static str>,
    /// Every key the action allows.
    pub keys: Vec<Key>,
}

fn key(field: &Field, basic: bool, spelling: Syntax) -> Key {
    Key {
        name: field.name,
        kind: kind_of(field.ty),
        choices: match field.ty {
            Type::Choice(words) => words.to_vec(),
            _ => Vec::new(),
        },
        required: field.required,
        basic,
        example: value::example(&field.ty, spelling),
    }
}

/// Every part of a document, from the file itself down, each once, in the order of the
/// canonical form, with examples written in `spelling`. A view is given once for each
/// `kind`, and so is a record of evidence; a part that several kinds share, as the views of
/// Draw.io, Excalidraw and BPMN share their appearances and every view its hooks, is given
/// once and names those kinds. The actions of a scene are not parts: [`actions`] gives them.
#[must_use]
pub fn parts(spelling: Syntax) -> Vec<Part> {
    let mut found = Vec::new();
    walk(&definition::ROOT, "", None, spelling, &mut found);
    found.into_iter().map(|(_, part)| part).collect()
}

fn walk(
    schema: &'static ObjectSchema,
    at: &str,
    kind: Option<&'static str>,
    spelling: Syntax,
    found: &mut Vec<(&'static ObjectSchema, Part)>,
) {
    if let Some((_, part)) = found
        .iter_mut()
        .find(|(known, part)| std::ptr::eq(*known, schema) && part.at == at)
    {
        // The same part under another kind: one entry, with both kinds. What is under it
        // was walked with the first.
        if let Some(kind) = kind
            && !part.kinds.contains(&kind)
        {
            part.kinds.push(kind);
        }
    } else {
        found.push((
            schema,
            Part {
                name: schema.name,
                at: at.to_owned(),
                kinds: kind.into_iter().collect(),
                keys: schema
                    .fields
                    .iter()
                    .map(|field| key(field, field.basic, spelling))
                    .collect(),
            },
        ));
    }
    for field in schema.fields {
        let below = if at.is_empty() {
            field.name.to_owned()
        } else {
            format!("{at}/{}", field.name)
        };
        let inner = match field.ty {
            Type::List(inner) => *inner,
            other => other,
        };
        match inner {
            Type::Object(object) => walk(object, &below, kind, spelling, found),
            Type::View => {
                for kind in definition::VIEW_KINDS {
                    if let Some(view) = definition::view_schema(kind) {
                        walk(view, &below, Some(kind), spelling, found);
                    }
                }
            }
            Type::Evidence => {
                for kind in definition::EVIDENCE_KINDS {
                    if let Some(record) = definition::evidence_schema(kind) {
                        walk(record, &below, Some(kind), spelling, found);
                    }
                }
            }
            _ => {}
        }
    }
}

/// Every action a scene may run, in the order of the schema, with examples written in
/// `spelling`.
#[must_use]
pub fn actions(spelling: Syntax) -> Vec<ActionPart> {
    definition::ACTIONS
        .iter()
        .map(|action| ActionPart {
            name: action.name,
            short: action.short,
            keys: action
                .object
                .fields
                .iter()
                .map(|field| key(field, true, spelling))
                .collect(),
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_part_is_given_once_with_the_kinds_that_share_it() {
        let parts = parts(Syntax::Yaml);
        assert_eq!(parts[0].name, "the file");
        assert_eq!(parts[0].at, "");
        for part in &parts {
            let same = parts
                .iter()
                .filter(|other| other.at == part.at && other.kinds == part.kinds)
                .count();
            assert_eq!(same, 1, "{} at {}", part.name, part.at);
        }
        let views: Vec<&[&str]> = parts
            .iter()
            .filter(|part| part.at == "views")
            .map(|part| part.kinds.as_slice())
            .collect();
        let kinds: Vec<&str> = views
            .iter()
            .flat_map(|kinds| kinds.iter().copied())
            .collect();
        assert_eq!(kinds, definition::VIEW_KINDS);
        // The views of Draw.io, Excalidraw and BPMN share one kind of appearance.
        let drawn = parts
            .iter()
            .find(|part| part.at == "views/appearances" && part.kinds.contains(&"drawio"))
            .expect("the appearance of a drawing");
        assert_eq!(drawn.kinds, ["drawio", "excalidraw", "bpmn"]);
        let hook = parts
            .iter()
            .find(|part| part.at == "views/hooks")
            .expect("a hook");
        assert!(hook.kinds.len() > 1, "{:?}", hook.kinds);
        let records: Vec<&str> = parts
            .iter()
            .filter(|part| part.at == "evidence")
            .flat_map(|part| part.kinds.iter().copied())
            .collect();
        assert_eq!(records, definition::EVIDENCE_KINDS);
        assert!(
            parts
                .iter()
                .any(|part| part.at == "overrides/model/entities")
        );
        let point = parts
            .iter()
            .find(|part| part.at == "views/appearances")
            .and_then(|part| part.keys.iter().find(|key| key.name == "at"))
            .expect("a place");
        assert_eq!(point.example, Some("[760, 490]"));
    }

    #[test]
    fn every_action_of_the_schema_is_given() {
        let actions = actions(Syntax::Xml);
        assert_eq!(actions.len(), definition::ACTIONS.len());
        assert!(
            actions
                .iter()
                .all(|action| action.keys.iter().all(|key| key.basic))
        );
        let wait = actions
            .iter()
            .find(|action| action.name == "wait")
            .expect("wait");
        assert_eq!(
            (wait.short, wait.keys[0].example),
            (Some("duration"), Some("400ms"))
        );
    }
}
