//! How each field of the schema is spelled in XML (design 1, section "The XML spelling").
//!
//! The reader, the writer and the generator of the XSD all ask this table, so the three
//! cannot spell a field in two ways. The table reads the schema of
//! `schema/definition.rs` and adds only what XML needs that the schema does not say: the name
//! of the element of each part, and which texts are long enough to be elements of their own.

use crate::schema::definition::{self, ObjectSchema, Type};

/// How a value is written in an attribute.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Split {
    /// One value: `title="The OSI model"`.
    One,
    /// Names separated by white space, as `IDREFS` are: `covers="name-the-layers map"`.
    Words,
    /// A reference, or several separated by white space: `target="a"`, `target="a b"`.
    Targets,
    /// The numbers of a point, a size, a region, a range or lines, separated by commas:
    /// `at="760, 100"`. A comma inside parentheses belongs to its expression.
    Commas,
    /// Points, each `x,y`, separated by white space, as SVG writes the points of a polyline:
    /// `points="0,0 12,4 30,9"`.
    Pairs,
}

/// What a list holds, one element an item.
#[derive(Clone, Copy, Debug)]
pub(crate) enum Item {
    /// A part of the document, whose element is named by [`element_of`].
    Object(&'static ObjectSchema),
    /// A view: the element is named by its `kind`.
    View,
    /// A record of evidence: the element is named by its `kind`.
    Evidence,
    /// An action: the element is named by the action.
    Action,
    /// A text, in an element of this name.
    Text(&'static str),
}

/// How a field is spelled.
#[derive(Clone, Copy, Debug)]
pub(crate) enum Spelling {
    /// An attribute of its part.
    Attribute(Split),
    /// An element of its own that holds the text: `<description>...</description>`.
    Text,
    /// An element of its own that is a part: `<document id="..."/>`.
    Object(&'static ObjectSchema),
    /// An element of its own named by the field, holding one element an item.
    List(Item),
    /// `<ext>`: the data of plugins, each in its plugin's namespace.
    Extensions,
}

/// The texts written as elements of their own, because they are sentences that can grow
/// long or hold line breaks. Every other text is an attribute.
pub(crate) const PROSE: &[&str] = &["description", "statement", "note"];

/// How the field `name` of type `ty` is spelled.
pub(crate) fn spelling(name: &str, ty: &Type) -> Spelling {
    match ty {
        Type::Text if PROSE.contains(&name) => Spelling::Text,
        Type::Object(schema) => Spelling::Object(schema),
        Type::List(inner) => match inner {
            Type::Object(schema) => Spelling::List(Item::Object(schema)),
            Type::View => Spelling::List(Item::View),
            Type::Evidence => Spelling::List(Item::Evidence),
            Type::Action => Spelling::List(Item::Action),
            _ => Spelling::Attribute(Split::Words),
        },
        Type::TestNames => Spelling::List(Item::Text("name")),
        Type::Operations => Spelling::List(Item::Text("operation")),
        Type::Targets => Spelling::Attribute(Split::Targets),
        Type::Point | Type::Size | Type::Region | Type::Range | Type::Lines => {
            Spelling::Attribute(Split::Commas)
        }
        Type::Points | Type::Bends => Spelling::Attribute(Split::Pairs),
        Type::Extensions => Spelling::Extensions,
        _ => Spelling::Attribute(Split::One),
    }
}

/// The spelling of a field of `schema`, or `None` when the part has no such field.
pub(crate) fn field_spelling(schema: &ObjectSchema, name: &str) -> Option<Spelling> {
    schema
        .field(name)
        .map(|field| spelling(field.name, &field.ty))
}

/// Each part of a document: its schema, the name of its element in a list, and the name of
/// its type in the XSD. A test checks that every part the schema can reach is here.
pub(crate) static PARTS: &[(&ObjectSchema, &str, &str)] = &[
    (&definition::ROOT, "lcl", "File"),
    (&definition::DOCUMENT, "document", "Document"),
    (&definition::IMPORT, "import", "Import"),
    (&definition::GENERATED, "layer", "GeneratedLayer"),
    (&definition::OVERRIDES, "overrides", "Overrides"),
    (&definition::EVIDENCE_OVERRIDE, "record", "RecordOverride"),
    (&definition::MODEL_OVERRIDES, "model", "ModelOverrides"),
    (&definition::ENTITY_OVERRIDE, "entity", "EntityOverride"),
    (
        &definition::RELATION_OVERRIDE,
        "relation",
        "RelationOverride",
    ),
    (&definition::VIEW_OVERRIDE, "view", "ViewOverride"),
    (
        &definition::APPEARANCE_OVERRIDE,
        "appearance",
        "AppearanceOverride",
    ),
    (&definition::REPOSITORY, "repository", "Repository"),
    (&definition::SOURCE_EVIDENCE, "source", "SourceEvidence"),
    (
        &definition::INTERFACE_EVIDENCE,
        "interface",
        "InterfaceEvidence",
    ),
    (&definition::TEST_EVIDENCE, "test", "TestEvidence"),
    (
        &definition::DOCUMENT_EVIDENCE,
        "document",
        "DocumentEvidence",
    ),
    (&definition::CAPTURE_EVIDENCE, "capture", "CaptureEvidence"),
    (&definition::COMPONENT, "component", "Component"),
    (&definition::STATE, "state", "State"),
    (&definition::TRANSITION, "transition", "Transition"),
    (&definition::MODEL, "model", "Model"),
    (&definition::ENTITY, "entity", "Entity"),
    (&definition::RELATION, "relation", "Relation"),
    (&definition::SIGNAL, "signal", "Signal"),
    (&definition::CANVAS, "canvas", "CanvasView"),
    (
        &definition::CANVAS_APPEARANCE,
        "appearance",
        "CanvasAppearance",
    ),
    (&definition::MERMAID, "mermaid", "MermaidView"),
    (
        &definition::MERMAID_APPEARANCE,
        "appearance",
        "MermaidAppearance",
    ),
    (&definition::DRAWIO, "drawio", "DrawioView"),
    (&definition::EXCALIDRAW, "excalidraw", "ExcalidrawView"),
    (&definition::BPMN, "bpmn", "BpmnView"),
    (
        &definition::DRAWN_APPEARANCE,
        "appearance",
        "DrawnAppearance",
    ),
    (&definition::HOOK, "hook", "Hook"),
    (&definition::IMAGE, "image", "ImageView"),
    (
        &definition::IMAGE_APPEARANCE,
        "appearance",
        "ImageAppearance",
    ),
    (&definition::STORY, "story", "Story"),
    (&definition::OBJECTIVE, "objective", "Objective"),
    (&definition::SCENE, "scene", "Scene"),
    (&definition::CHOICE, "choice", "Choice"),
];

fn part(
    schema: &ObjectSchema,
) -> Option<&'static (&'static ObjectSchema, &'static str, &'static str)> {
    PARTS
        .iter()
        .find(|(known, _, _)| std::ptr::eq(*known, schema))
}

/// The name of the element of a part in a list, such as `entity`.
pub(crate) fn element_of(schema: &ObjectSchema) -> &'static str {
    part(schema).map_or("item", |(_, element, _)| element)
}

/// The name of the type of a part in the XSD, such as `Entity`.
pub(crate) fn type_of(schema: &ObjectSchema) -> String {
    part(schema).map_or_else(|| camel(schema.name), |(_, _, name)| (*name).to_owned())
}

/// The name of the type of an action in the XSD, such as `SetStateAction`.
pub(crate) fn action_type(name: &str) -> String {
    format!("{}Action", camel(name))
}

/// `set-state` as `SetState`.
pub(crate) fn camel(name: &str) -> String {
    name.split(['-', ' '])
        .filter(|word| !word.is_empty())
        .map(|word| {
            let mut characters = word.chars();
            characters.next().map_or_else(String::new, |first| {
                first.to_uppercase().chain(characters).collect()
            })
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::{PARTS, Spelling, element_of, field_spelling, spelling};
    use crate::schema::definition::{self, ObjectSchema, Type};

    fn reach(schema: &'static ObjectSchema, found: &mut Vec<&'static ObjectSchema>) {
        if found.iter().any(|known| std::ptr::eq(*known, schema)) {
            return;
        }
        found.push(schema);
        for field in schema.fields {
            visit(&field.ty, found);
        }
    }

    fn visit(ty: &'static Type, found: &mut Vec<&'static ObjectSchema>) {
        match ty {
            Type::Object(schema) => reach(schema, found),
            Type::List(inner) => visit(inner, found),
            Type::View => {
                for kind in definition::VIEW_KINDS {
                    reach(definition::view_schema(kind).expect("a kind"), found);
                }
            }
            Type::Evidence => {
                for kind in definition::EVIDENCE_KINDS {
                    reach(definition::evidence_schema(kind).expect("a kind"), found);
                }
            }
            // An action holds values and other actions, and no part.
            _ => {}
        }
    }

    #[test]
    fn every_part_of_the_schema_has_an_element_and_a_type() {
        let mut found = Vec::new();
        reach(&definition::ROOT, &mut found);
        for schema in found {
            assert!(
                PARTS
                    .iter()
                    .any(|(known, _, _)| std::ptr::eq(*known, schema)),
                "the part `{}` has no element in xml/spelling.rs",
                schema.name
            );
        }
        assert_eq!(element_of(&definition::ENTITY), "entity");
    }

    #[test]
    fn a_sentence_is_an_element_and_a_name_an_attribute() {
        assert!(matches!(
            field_spelling(&definition::ENTITY, "description"),
            Some(Spelling::Text)
        ));
        assert!(matches!(
            field_spelling(&definition::ENTITY, "title"),
            Some(Spelling::Attribute(_))
        ));
        assert!(matches!(
            spelling("covers", &Type::List(&Type::Reference)),
            Spelling::Attribute(super::Split::Words)
        ));
    }
}
