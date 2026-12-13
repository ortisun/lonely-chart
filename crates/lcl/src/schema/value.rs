//! A value of one field in the spelling of its document: how [`describe`](super::describe)
//! shows it, how a transaction reads it back, and the example each spelling gives of a type
//! (design 1, contract 6; design 10, contract 1).
//!
//! A field has one value and two spellings. YAML writes a point `[760, 490]`, a list of
//! targets `[application, message]` and a hexadecimal color `"#1f6feb"`, in quotes since `#`
//! starts a comment; XML writes the same values as the text of an attribute, `760, 490`,
//! `application message` and `#1f6feb`, split as the field's place in
//! [the table of spellings](crate::xml) says. The inspector of the studio shows the value as
//! the document writes it and sends back what was typed in the same spelling, so the two
//! functions here are inverses for every type: [`written`] after [`source`] gives the text
//! typed, in its canonical form.

use crate::convert::yaml::inline;
use crate::format::scalar_text;
use crate::schema::definition::Type;
use crate::span::Span;
use crate::syntax::{Node, NodeKind, Scalar, ScalarStyle, Syntax};
use crate::xml::read::{commas, decode, words};
use crate::xml::spelling::{Spelling, Split, spelling};

/// The value of the field `name`, of type `ty`, as its document writes it: in YAML the text
/// of its value on its line, `[760, 490]`; in XML the text of its attribute with its
/// references replaced, `760, 490`, or the text of its element for a sentence. A part or a
/// list of parts is given as the document writes it, the element of XML included.
pub(crate) fn written(node: &Node, name: &str, ty: &Type, syntax: Syntax, source: &str) -> String {
    let text = node.span.text(source);
    match syntax {
        Syntax::Yaml => text.trim_end().to_owned(),
        Syntax::Xml => match (spelling(name, ty), &node.kind) {
            (Spelling::Attribute(_) | Spelling::Text, NodeKind::Scalar(scalar)) => {
                scalar.value.clone()
            }
            (Spelling::Attribute(_), _) => decode(text, true).unwrap_or_else(|_| text.to_owned()),
            _ => text.to_owned(),
        },
    }
}

/// What a value typed in the spelling `syntax` for the field `name` is as LCL in YAML, the
/// form the editor of transactions writes: in YAML the text itself; in XML the text split as
/// the field's attribute splits it, so `560, 270` is `[560, 270]`, `application message` is
/// `[application, message]` and `#1f6feb` is `"#1f6feb"`. A value of one text is written as
/// it reads inside `{ }`, where the YAML of the document may hold it, so an expression such
/// as `=if(h < 5, 1, 0)` is quoted for its commas.
///
/// # Errors
///
/// In XML, a field that holds parts of the document, such as `appearances`, which no single
/// text can write.
pub(crate) fn source(text: &str, name: &str, ty: &Type, syntax: Syntax) -> Result<String, String> {
    if syntax == Syntax::Yaml {
        return Ok(text.to_owned());
    }
    let node = match spelling(name, ty) {
        Spelling::Attribute(split) => split_as(text, split),
        Spelling::Text => scalar(text, Span::new(0, text.len())),
        Spelling::Object(_) | Spelling::List(_) | Spelling::Extensions => {
            return Err(format!(
                "`{name}` holds parts of the document, so it is changed in the code, not as one value."
            ));
        }
    };
    Ok(match &node.kind {
        NodeKind::Scalar(scalar) => scalar_text(&scalar.value, true),
        _ => inline(&node),
    })
}

/// A text of an attribute split as its field splits it, as the reader of XML reads it.
fn split_as(text: &str, split: Split) -> Node {
    let pieces = match split {
        Split::One => return scalar(text, Span::new(0, text.len())),
        Split::Words | Split::Targets => words(text),
        Split::Commas => commas(text),
    };
    let mut items: Vec<Node> = pieces
        .into_iter()
        .map(|(start, end)| scalar(&text[start..end], Span::new(start, end)))
        .collect();
    if split == Split::Targets && items.len() == 1 {
        return items.pop().expect("one item");
    }
    Node {
        span: Span::new(0, text.len()),
        kind: NodeKind::Sequence { flow: true, items },
    }
}

fn scalar(value: &str, span: Span) -> Node {
    Node {
        span,
        kind: NodeKind::Scalar(Scalar {
            value: value.to_owned(),
            style: ScalarStyle::DoubleQuoted,
        }),
    }
}

/// A value of the type `ty` in the spelling `syntax`, for the help of a field and the hint
/// of a diagnostic: `[760, 490]` in YAML and `760, 490` in XML for a point. `None` for a
/// text, which any words are, and for a part or a list of parts, which the code changes.
pub(crate) fn example(ty: &Type, syntax: Syntax) -> Option<&'static str> {
    let xml = syntax == Syntax::Xml;
    let pick = |yaml: &'static str, in_xml: &'static str| Some(if xml { in_xml } else { yaml });
    match ty {
        Type::Point => pick("[760, 490]", "760, 490"),
        Type::Size => pick("[400, 100]", "400, 100"),
        Type::Region => pick("[0, 0, 400, 300]", "0, 0, 400, 300"),
        Type::Range => pick("[0, 100]", "0, 100"),
        Type::Lines => pick("[12, 40]", "12, 40"),
        Type::Targets => pick("[application, message]", "application message"),
        Type::List(Type::Reference | Type::Identifier | Type::Name) => {
            pick("[web, database]", "web database")
        }
        Type::Color => pick("\"#1f6feb\"", "#1f6feb"),
        Type::Duration => Some("400ms"),
        Type::Angle => Some("15deg"),
        Type::Number | Type::Length => Some("120"),
        Type::NumberOrExpression => Some("0.5"),
        Type::Expression => Some("=width / 2"),
        Type::Boolean => Some("true"),
        Type::Choice(words) => words.first().copied(),
        Type::Identifier | Type::Name | Type::Reference => Some("transport"),
        Type::Qualified => Some("networking.packet"),
        Type::Version => Some("1.0.0"),
        Type::Path => Some("diagram.mmd"),
        Type::Operation => Some("POST /payments"),
        Type::Symbol => Some("PaymentStore.save"),
        Type::Url => Some("https://example.com/payments"),
        Type::Revision => Some("4f2c9e1a7b3d5f6e8091a2b3c4d5e6f708192a3b"),
        Type::RepositoryPath => Some("src/payments.ts"),
        Type::Text
        | Type::List(_)
        | Type::Object(_)
        | Type::View
        | Type::Action
        | Type::Extensions
        | Type::Evidence
        | Type::TestNames => None,
    }
}

#[cfg(test)]
mod tests {
    use super::{example, source, split_as, written};
    use crate::schema::definition::{EASINGS, Type};
    use crate::syntax::{Syntax, parse_as};
    use crate::xml::spelling::{Spelling, Split, spelling};
    use crate::xml::write::attribute_text;

    /// Every type a field of one value takes, with a value in each spelling.
    const TYPES: &[(&str, Type, &str, &str)] = &[
        ("at", Type::Point, "[760, 490]", "760, 490"),
        ("at", Type::Point, "[=x + 10, 490]", "=x + 10, 490"),
        (
            "at",
            Type::Point,
            "[\"=max(w, 10)\", 490]",
            "=max(w, 10), 490",
        ),
        ("size", Type::Size, "[400, 100]", "400, 100"),
        ("region", Type::Region, "[0, 0, 400, 300]", "0, 0, 400, 300"),
        ("range", Type::Range, "[0.5, 4]", "0.5, 4"),
        ("lines", Type::Lines, "[12, 40]", "12, 40"),
        (
            "target",
            Type::Targets,
            "[application, message]",
            "application message",
        ),
        ("target", Type::Targets, "message", "message"),
        ("covers", Type::List(&Type::Reference), "[a, b]", "a b"),
        ("covers", Type::List(&Type::Reference), "[a]", "a"),
        ("duration", Type::Duration, "400ms", "400ms"),
        ("fill", Type::Color, "\"#1f6feb\"", "#1f6feb"),
        ("fill", Type::Color, "accent", "accent"),
        ("easing", Type::Choice(EASINGS), "ease-in", "ease-in"),
        ("loop", Type::Boolean, "true", "true"),
        ("value", Type::Expression, "=h * 100", "=h * 100"),
        (
            "value",
            Type::Expression,
            "\"=if(h < 0.5, 1, 0)\"",
            "=if(h < 0.5, 1, 0)",
        ),
        ("to", Type::NumberOrExpression, "=h / 4", "=h / 4"),
        ("to", Type::NumberOrExpression, "0.05", "0.05"),
        ("title", Type::Text, "\"A: B\"", "A: B"),
    ];

    #[test]
    fn a_value_written_and_read_again_is_the_same_in_both_spellings() {
        for (name, ty, yaml, xml) in TYPES {
            // YAML: the text is the source, and the document shows it as it was written.
            assert_eq!(source(yaml, name, ty, Syntax::Yaml).as_deref(), Ok(*yaml));
            let text = format!("lcl: 1.0\n{name}: {yaml}\n");
            let tree = parse_as(&text, Syntax::Yaml);
            let node = tree.root.get(name).expect("the value is read");
            assert_eq!(written(node, name, ty, Syntax::Yaml, &text), *yaml);
            // XML: the attribute reads as the YAML of the same value, the writer of XML
            // gives the attribute back from that value, and it is shown as it was typed.
            assert_eq!(
                source(xml, name, ty, Syntax::Xml).as_deref(),
                Ok(*yaml),
                "{name} = {xml}"
            );
            let split = match spelling(name, ty) {
                Spelling::Attribute(split) => split,
                _ => Split::One,
            };
            assert_eq!(attribute_text(node, split), *xml, "{name} = {yaml}");
            let read = split_as(xml, split);
            assert_eq!(written(&read, name, ty, Syntax::Xml, xml), *xml);
        }
    }

    #[test]
    fn a_part_has_no_single_value_in_xml_and_each_type_an_example_in_its_spelling() {
        static ITEM: Type = Type::Object(&crate::schema::definition::CANVAS_APPEARANCE);
        let appearances = Type::List(&ITEM);
        assert!(source("{entity: a}", "appearances", &appearances, Syntax::Xml).is_err());
        assert_eq!(example(&Type::Point, Syntax::Xml), Some("760, 490"));
        assert_eq!(example(&Type::Point, Syntax::Yaml), Some("[760, 490]"));
        assert_eq!(
            example(&Type::Targets, Syntax::Xml),
            Some("application message")
        );
        assert_eq!(example(&appearances, Syntax::Xml), None);
        assert_eq!(example(&Type::Text, Syntax::Yaml), None);
    }
}
