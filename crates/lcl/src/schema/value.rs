//! A value of one field in the spelling of its document: how [`describe`](super::describe)
//! shows it, how a transaction reads it back, and the example each spelling gives of a type
//! (design 1, contract 6; design 10, contract 1).
//!
//! A field has one value and two spellings. YAML writes a point `[760, 490]`, a list of
//! targets `[application, message]` and a hexadecimal color `"#1f6feb"`, in quotes since `#`
//! starts a comment; XML writes the same values as the text of an attribute, `760, 490`,
//! `application message` and `#1f6feb`, split as the field's place in
//! [the table of spellings](crate::xml) says. A field that holds parts, such as the
//! `choices` of a scene, is its lines in YAML and its element in XML,
//! `<choices><choice label="Again" scene="one"/></choices>`, shown from column 0. The
//! inspector of the studio shows the value as the document writes it and sends back what was
//! typed in the same spelling, so the two functions here are inverses for every type:
//! [`written`] after [`source`] gives the text typed, in its canonical form.

use crate::convert::yaml::inline;
use crate::format::scalar_text;
use crate::schema::definition::Type;
use crate::span::Span;
use crate::syntax::{Node, NodeKind, Scalar, ScalarStyle, Syntax};
use crate::xml::read::{commas, pairs, words};
use crate::xml::spelling::{Spelling, Split, spelling};
use crate::xml::write::attribute_text;

/// Whether the field `name` of type `ty` holds parts of the document, which XML writes as
/// elements of their own: a part, a list of parts or of actions, the data of plugins.
pub(crate) fn holds_parts(name: &str, ty: &Type) -> bool {
    matches!(
        spelling(name, ty),
        Spelling::Object(_) | Spelling::List(_) | Spelling::Extensions
    )
}

/// The value of the field `name`, of type `ty`, as its document writes it: in YAML the text
/// of its value on its line, `[760, 490]`; in XML the text of its attribute with its
/// references replaced, `760, 490`, or the text of its element for a sentence. An attribute
/// written over several lines reads as its canonical text, `application message`. A part or
/// a list of parts is given as the document writes it, the element of XML included, its
/// lines moved to start at column 0.
pub(crate) fn written(node: &Node, name: &str, ty: &Type, syntax: Syntax, source: &str) -> String {
    let text = node.span.text(source);
    let parts = holds_parts(name, ty);
    match syntax {
        Syntax::Yaml if parts => {
            let start = comments_before(source, node.span.start);
            yaml_from_column_zero(source[start..node.span.end].trim_end())
        }
        Syntax::Yaml if text.trim_end().contains('\n') => {
            // A text over several lines, such as a block `|`, is shown from column 0, its
            // lines two spaces in when a block holds them, as a block alone in a file writes it.
            let shown = yaml_from_column_zero(text.trim_end());
            if shown.starts_with(['|', '>']) {
                shown.replace('\n', "\n  ").replace("\n  \n", "\n\n")
            } else {
                shown
            }
        }
        Syntax::Yaml => text.trim_end().to_owned(),
        Syntax::Xml => match (spelling(name, ty), &node.kind) {
            (Spelling::Attribute(_) | Spelling::Text, NodeKind::Scalar(scalar)) => {
                scalar.value.clone()
            }
            (Spelling::Attribute(split), _) => attribute_text(node, split),
            _ => crate::xml::lines::dedent(
                text,
                &crate::xml::lines::prefix_at(source, node.span.start),
            ),
        },
    }
}

/// Where the comments on the lines just above a value of YAML that starts its own line
/// begin, so a list shown with them gives back what an edit of it replaces; `at` itself when
/// there are none.
fn comments_before(source: &str, at: usize) -> usize {
    let line_start = source[..at].rfind('\n').map_or(0, |newline| newline + 1);
    if !source[line_start..at].trim().is_empty() {
        return at;
    }
    let mut start = at;
    let mut end = line_start;
    while end > 0 {
        let previous = source[..end - 1]
            .rfind('\n')
            .map_or(0, |newline| newline + 1);
        let line = &source[previous..end - 1];
        let trimmed = line.trim_start();
        if !trimmed.starts_with('#') {
            break;
        }
        start = previous + (line.len() - trimmed.len());
        end = previous;
    }
    start
}

/// The lines of a value of YAML after the first, without the indentation they share, so a
/// list written under its key reads from column 0; the editor of transactions indents it
/// again where it goes.
fn yaml_from_column_zero(text: &str) -> String {
    let mut lines = text.lines();
    let Some(first) = lines.next() else {
        return String::new();
    };
    let rest: Vec<&str> = lines.collect();
    let shared = rest
        .iter()
        .filter(|line| !line.trim().is_empty())
        .map(|line| line.len() - line.trim_start_matches(' ').len())
        .min()
        .unwrap_or(0);
    let mut out = first.to_owned();
    for line in rest {
        out.push('\n');
        out.push_str(line.get(shared..).unwrap_or_default().trim_end());
    }
    out
}

/// What a value typed in the spelling `syntax` for the field `name` is as LCL in YAML, the
/// form the editor of transactions writes: in YAML the text itself; in XML the text split as
/// the field's attribute splits it, so `560, 270` is `[560, 270]`, `application message` is
/// `[application, message]` and `#1f6feb` is `"#1f6feb"`; and the element of a field that
/// holds parts read as the reader of a document reads it, so `<choices><choice label="Again"
/// scene="one"/></choices>` is `[{label: Again, scene: one}]`. A value of one text is written
/// as it reads inside `{ }`, where the YAML of the document may hold it, so an expression
/// such as `=if(h < 5, 1, 0)` is quoted for its commas.
///
/// The element of a field that holds parts is named by the field, except the actions of
/// `together` and `then`, which their own element holds: `element` is the name it takes.
///
/// # Errors
///
/// In XML, a text for a field that holds parts that is not one well-formed element named
/// `element`, or whose elements are not the field's: the message says where, by line and
/// column.
pub(crate) fn source(
    text: &str,
    name: &'static str,
    element: &'static str,
    ty: &Type,
    syntax: Syntax,
) -> Result<String, String> {
    if syntax == Syntax::Yaml {
        return Ok(text.to_owned());
    }
    let node = match spelling(name, ty) {
        Spelling::Attribute(split) => split_as(text, split),
        Spelling::Text => scalar(text, Span::new(0, text.len())),
        held @ (Spelling::Object(_) | Spelling::List(_) | Spelling::Extensions) => {
            crate::xml::read::field(text.trim(), element, held)?
        }
    };
    Ok(match &node.kind {
        NodeKind::Scalar(scalar) => scalar_text(&scalar.value, true),
        _ => inline(&node),
    })
}

/// What a value typed in the spelling `syntax` for one new item of the list `name` is as LCL
/// in YAML: in YAML the text itself; in XML the element of one item, such as `<choice
/// label="Again" scene="one"/>`, read as an item of that list.
///
/// # Errors
///
/// In XML, a field that is not a list of parts, or a text that is not one element of an item
/// of it.
pub(crate) fn item_source(
    text: &str,
    name: &'static str,
    ty: &Type,
    syntax: Syntax,
) -> Result<String, String> {
    if syntax == Syntax::Yaml {
        return Ok(text.to_owned());
    }
    let held @ Spelling::List(_) = spelling(name, ty) else {
        return Err(format!(
            "`{name}` is not a list of parts, so an item is not added to it as an element."
        ));
    };
    let wrapped = format!("<{name}>{}</{name}>", text.trim());
    let list = crate::xml::read::field(&wrapped, name, held)?;
    match list.items() {
        Some([item]) => Ok(inline(item)),
        _ => Err(format!(
            "An item of `{name}` is one element, and this text holds {}.",
            list.items().map_or(0, <[Node]>::len)
        )),
    }
}

/// A text of an attribute split as its field splits it, as the reader of XML reads it.
fn split_as(text: &str, split: Split) -> Node {
    let pieces = match split {
        Split::One => return scalar(text, Span::new(0, text.len())),
        Split::Words | Split::Targets => words(text),
        Split::Commas => commas(text),
        Split::Pairs => {
            let items = pairs(text)
                .into_iter()
                .map(|pair| {
                    let start = pair.first().map_or(0, |piece| piece.0);
                    let end = pair.last().map_or(0, |piece| piece.1);
                    Node {
                        span: Span::new(start, end),
                        kind: NodeKind::Sequence {
                            flow: true,
                            items: pair
                                .into_iter()
                                .map(|(from, to)| scalar(&text[from..to], Span::new(from, to)))
                                .collect(),
                        },
                    }
                })
                .collect();
            return Node {
                span: Span::new(0, text.len()),
                kind: NodeKind::Sequence { flow: true, items },
            };
        }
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
/// text, which any words are, and for a part or a list of parts, which has no value of one line.
pub(crate) fn example(ty: &Type, syntax: Syntax) -> Option<&'static str> {
    let xml = syntax == Syntax::Xml;
    let pick = |yaml: &'static str, in_xml: &'static str| Some(if xml { in_xml } else { yaml });
    match ty {
        Type::Point => pick("[760, 490]", "760, 490"),
        Type::Size => pick("[400, 100]", "400, 100"),
        Type::Region => pick("[0, 0, 400, 300]", "0, 0, 400, 300"),
        Type::Range => pick("[0, 100]", "0, 100"),
        Type::Lines => pick("[12, 40]", "12, 40"),
        Type::Points => pick("[[0, 0], [12, 4], [30, 9]]", "0,0 12,4 30,9"),
        Type::Bends => pick("[[600, 200]]", "600,200"),
        Type::Targets => pick("[application, message]", "application message"),
        Type::List(Type::Reference | Type::Identifier | Type::Name) => {
            pick("[web, database]", "web database")
        }
        Type::Color => pick("\"#1f6feb\"", "#1f6feb"),
        Type::Duration => Some("400ms"),
        Type::Angle => Some("15deg"),
        Type::Number | Type::Length => Some("120"),
        Type::Percent => Some("60"),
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
        | Type::TestNames
        | Type::Operations => None,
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
            "points",
            Type::Points,
            "[[0, 0], [12, 4], [30, 9]]",
            "0,0 12,4 30,9",
        ),
        ("via", Type::Bends, "[[600, 200]]", "600,200"),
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
            assert_eq!(
                source(yaml, name, name, ty, Syntax::Yaml).as_deref(),
                Ok(*yaml)
            );
            let text = format!("lcl: 1.0\n{name}: {yaml}\n");
            let tree = parse_as(&text, Syntax::Yaml);
            let node = tree.root.get(name).expect("the value is read");
            assert_eq!(written(node, name, ty, Syntax::Yaml, &text), *yaml);
            // XML: the attribute reads as the YAML of the same value, the writer of XML
            // gives the attribute back from that value, and it is shown as it was typed.
            assert_eq!(
                source(xml, name, name, ty, Syntax::Xml).as_deref(),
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
    fn a_part_is_its_element_in_xml_and_each_type_has_an_example_in_its_spelling() {
        static ITEM: Type = Type::Object(&crate::schema::definition::CANVAS_APPEARANCE);
        let appearances = Type::List(&ITEM);
        // The element of the field reads as the same list in YAML; anything else is refused.
        assert_eq!(
            source(
                "<appearances>\n  <appearance entity=\"a\" at=\"1, 2\"/>\n</appearances>",
                "appearances",
                "appearances",
                &appearances,
                Syntax::Xml
            )
            .as_deref(),
            Ok("[{entity: a, at: [1, 2]}]")
        );
        assert!(
            source(
                "{entity: a}",
                "appearances",
                "appearances",
                &appearances,
                Syntax::Xml
            )
            .is_err()
        );
        assert_eq!(
            super::item_source(
                "<appearance entity=\"a\"/>",
                "appearances",
                &appearances,
                Syntax::Xml
            )
            .as_deref(),
            Ok("{entity: a}")
        );
        assert_eq!(example(&Type::Point, Syntax::Xml), Some("760, 490"));
        assert_eq!(example(&Type::Point, Syntax::Yaml), Some("[760, 490]"));
        assert_eq!(
            example(&Type::Targets, Syntax::Xml),
            Some("application message")
        );
        assert_eq!(example(&appearances, Syntax::Xml), None);
        assert_eq!(example(&Type::Text, Syntax::Yaml), None);
    }

    #[test]
    fn a_list_of_yaml_is_shown_from_column_zero_with_the_comments_above_it() {
        static ITEM: Type = Type::Object(&crate::schema::definition::CHOICE);
        let choices = Type::List(&ITEM);
        let text = "scene:\n  choices:\n    # Back.\n    - label: Again\n      scene: one\n";
        let tree = parse_as(text, Syntax::Yaml);
        let node = tree
            .root
            .get("scene")
            .and_then(|scene| scene.get("choices"))
            .expect("the list is read");
        assert_eq!(
            written(node, "choices", &choices, Syntax::Yaml, text),
            "# Back.\n- label: Again\n  scene: one"
        );
    }
}
