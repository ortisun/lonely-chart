//! The XSD of LCL 1.0, generated from the schema of the compiler.
//!
//! The schema of `schema/definition.rs` is the one source: it drives the schema pass, the
//! editor's completion, and this XSD, so the compiler and the XSD cannot drift apart. The
//! XSD says, in XSD 1.0, everything about a document that XSD 1.0 can say: the elements and
//! attributes of each part and which are required, the kind of each view and record as the
//! name of its element, the form of every value by a pattern or a list of words, that every
//! identifier of the document is used once, that a view shows an entity or a relation once,
//! and that the states a component names are states it declares. What it cannot say stays
//! in the compiler, and the reference of the XML spelling lists it.

use std::collections::BTreeSet;
use std::fmt::Write as _;

use super::NAMESPACE;
use super::spelling::{Item, Spelling, Split, action_type, camel, element_of, spelling, type_of};
use crate::schema::definition::{self, Field, ObjectSchema, Type};
use crate::schema::{SUPPORTED_VERSIONS, THEME_COLORS};

/// The XSD of LCL 1.0, the text of `packages/contracts/lcl-1.0.xsd`.
///
/// ```
/// let xsd = lcl::xml::xsd();
/// assert!(xsd.starts_with("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"));
/// assert!(xsd.contains(r#"<xs:element name="lcl" type="lcl:File">"#));
/// assert!(xsd.contains(r#"<xs:simpleType name="Duration">"#));
/// ```
#[must_use]
pub fn xsd() -> String {
    let mut generator = Generator::default();
    generator.write();
    generator.out
}

#[derive(Default)]
struct Generator {
    out: String,
    /// The simple types the attributes use.
    simple: BTreeSet<&'static str>,
    /// The lists of words that a field takes, each a simple type of its own.
    choices: Vec<(String, &'static [&'static str])>,
}

/// A character a value never holds: a control, a mark that changes the direction of text, a
/// character of zero width other than the joiners, and the tags of Unicode, as the compiler's
/// rule for hidden characters says. The controls XML 1.0 cannot hold at all are left out.
const HIDDEN: &str = "&#x9;&#xA;&#xD;&#x7F;-&#x9F;&#x202A;-&#x202E;&#x2066;-&#x2069;&#x200B;&#x200E;&#x200F;&#x61C;&#x2060;&#xFEFF;&#xE0000;-&#xE007F;";

const NUMBER: &str = r"-?[0-9]+(\.[0-9]+)?";
const NAME: &str = r"[a-z][a-z0-9\-]*";

/// A pattern of parts separated by commas, with white space around each.
fn parts(part: &str, count: usize) -> String {
    let parts = vec![format!(r"\s*{part}\s*"); count];
    parts.join(",")
}

impl Generator {
    fn line(&mut self, indent: usize, text: &str) {
        let _ = writeln!(self.out, "{}{text}", " ".repeat(indent));
    }

    fn documentation(&mut self, indent: usize, text: &str) {
        self.line(indent, "<xs:annotation>");
        self.line(
            indent + 2,
            &format!("<xs:documentation>{}</xs:documentation>", escape(text)),
        );
        self.line(indent, "</xs:annotation>");
    }

    fn write(&mut self) {
        self.out
            .push_str("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
        self.out.push_str(
            "<!-- The XSD of LCL 1.0: the normative contract of a document of LCL in XML\n     (decision record 39). It is generated from crates/lcl/src/schema/definition.rs by\n     lcl::xml::xsd, so the compiler and this file say the same; do not edit it. The test `xml` of the\n     crate `lcl` fails when the two differ, and writes the file again when the variable\n     LCL_WRITE_SCHEMA is set.\n     What XSD 1.0 cannot say is checked by the compiler, and docs/reference/xml.md lists it. -->\n",
        );
        let _ = writeln!(
            self.out,
            "<xs:schema xmlns:xs=\"http://www.w3.org/2001/XMLSchema\"\n           xmlns:lcl=\"{NAMESPACE}\"\n           targetNamespace=\"{NAMESPACE}\"\n           elementFormDefault=\"qualified\"\n           version=\"1.0\">"
        );
        self.line(0, "");
        self.line(2, "<xs:element name=\"lcl\" type=\"lcl:File\">");
        self.documentation(
            4,
            "A document of LCL 1.0: the root element, which holds every part of the document.",
        );
        self.identifiers(4);
        self.line(2, "</xs:element>");
        let mut parts: Vec<&'static ObjectSchema> = Vec::new();
        reach(&definition::ROOT, &mut parts);
        for schema in parts {
            self.line(0, "");
            self.part(schema);
        }
        self.line(0, "");
        self.actions();
        self.line(0, "");
        self.simple_types();
        self.line(0, "</xs:schema>");
    }

    /// Every identifier of a document names one thing (design 3, decision 6), across the
    /// parts the resolution pass collects.
    fn identifiers(&mut self, indent: usize) {
        self.line(indent, "<xs:unique name=\"identifier\">");
        self.documentation(
            indent + 2,
            "Every identifier of the document names one thing, across repositories, records of evidence, components, entities, relations, signals, views, appearances, stories, objectives, scenes and checkpoints (LCL-R002).",
        );
        let selector = [
            "lcl:repositories/lcl:repository",
            "lcl:evidence/*",
            "lcl:components/lcl:component",
            "lcl:model/lcl:entities/lcl:entity",
            "lcl:model/lcl:relations/lcl:relation",
            "lcl:model/lcl:signals/lcl:signal",
            "lcl:views/*",
            "lcl:views/*/lcl:appearances/lcl:appearance",
            "lcl:stories/lcl:story",
            "lcl:stories/lcl:story/lcl:objectives/lcl:objective",
            "lcl:stories/lcl:story/lcl:scenes/lcl:scene",
            ".//lcl:checkpoint",
        ]
        .join(" | ");
        self.line(indent + 2, &format!("<xs:selector xpath=\"{selector}\"/>"));
        self.line(indent + 2, "<xs:field xpath=\"@id\"/>");
        self.line(indent, "</xs:unique>");
    }

    /// A view shows each entity and each relation once (`LCL-V017`).
    fn once(&mut self, indent: usize, kind: &str) {
        for key in ["entity", "relation"] {
            self.line(indent, &format!("<xs:unique name=\"{kind}-{key}-once\">"));
            self.documentation(
                indent + 2,
                &format!("A view shows each {key} once (LCL-V017)."),
            );
            self.line(
                indent + 2,
                "<xs:selector xpath=\"lcl:appearances/lcl:appearance\"/>",
            );
            self.line(indent + 2, &format!("<xs:field xpath=\"@{key}\"/>"));
            self.line(indent, "</xs:unique>");
        }
    }

    /// The states of a component are named once, and the states it names are states it
    /// declares (`LCL-V018`, `LCL-V019`).
    fn states(&mut self, indent: usize) {
        self.line(indent, "<xs:key name=\"state\">");
        self.documentation(
            indent + 2,
            "A component names each of its states once (LCL-V018).",
        );
        self.line(indent + 2, "<xs:selector xpath=\"lcl:states/lcl:state\"/>");
        self.line(indent + 2, "<xs:field xpath=\"@name\"/>");
        self.line(indent, "</xs:key>");
        for (name, selector, field) in [
            ("initial-state", ".", "@initial"),
            ("transition-from", "lcl:transitions/lcl:transition", "@from"),
            ("transition-to", "lcl:transitions/lcl:transition", "@to"),
        ] {
            self.line(
                indent,
                &format!("<xs:keyref name=\"{name}\" refer=\"lcl:state\">"),
            );
            self.documentation(
                indent + 2,
                "A component names only the states it declares (LCL-V019).",
            );
            self.line(indent + 2, &format!("<xs:selector xpath=\"{selector}\"/>"));
            self.line(indent + 2, &format!("<xs:field xpath=\"{field}\"/>"));
            self.line(indent, "</xs:keyref>");
        }
    }

    /// The type of a part: its elements in any order, each once at most, then its
    /// attributes.
    fn part(&mut self, schema: &'static ObjectSchema) {
        let name = type_of(schema);
        self.line(2, &format!("<xs:complexType name=\"{name}\">"));
        self.documentation(4, &part_documentation(schema));
        let kinded = is_kinded(schema);
        let fields: Vec<&Field> = schema
            .fields
            .iter()
            .filter(|field| !(kinded && field.name == "kind"))
            .collect();
        let elements: Vec<&&Field> = fields
            .iter()
            .filter(|field| !matches!(spelling(field.name, &field.ty), Spelling::Attribute(_)))
            .collect();
        if !elements.is_empty() {
            self.line(4, "<xs:all>");
            for field in elements {
                self.element(field, 6);
            }
            self.line(4, "</xs:all>");
        }
        let root = std::ptr::eq(schema, std::ptr::from_ref(&definition::ROOT));
        for field in fields {
            if let Spelling::Attribute(split) = spelling(field.name, &field.ty) {
                let (attribute, ty) = if root && field.name == "lcl" {
                    ("version", "lcl:LanguageVersion".to_owned())
                } else {
                    (field.name, self.simple_type(field, split))
                };
                let used = if field.required {
                    "required"
                } else {
                    "optional"
                };
                self.line(
                    4,
                    &format!("<xs:attribute name=\"{attribute}\" type=\"{ty}\" use=\"{used}\"/>"),
                );
            }
        }
        self.line(2, "</xs:complexType>");
    }

    /// The element of a field: a text, a part, a list or the data of plugins.
    fn element(&mut self, field: &Field, indent: usize) {
        let occurs = if field.required { "1" } else { "0" };
        let name = field.name;
        match spelling(field.name, &field.ty) {
            Spelling::Text => self.line(
                indent,
                &format!("<xs:element name=\"{name}\" type=\"xs:string\" minOccurs=\"{occurs}\"/>"),
            ),
            Spelling::Object(schema) => self.line(
                indent,
                &format!(
                    "<xs:element name=\"{name}\" type=\"lcl:{}\" minOccurs=\"{occurs}\"/>",
                    type_of(schema)
                ),
            ),
            Spelling::Extensions => {
                self.line(
                    indent,
                    &format!("<xs:element name=\"{name}\" minOccurs=\"{occurs}\">"),
                );
                self.documentation(
                    indent + 2,
                    "The data of plugins: one element a plugin, in the plugin's own namespace, https://github.com/ortisun/lonely-chart/lcl/plugin/<name>. The compiler checks its shape.",
                );
                self.line(indent + 2, "<xs:complexType>");
                self.line(indent + 4, "<xs:sequence>");
                self.line(
                    indent + 6,
                    "<xs:any namespace=\"##other\" processContents=\"skip\" minOccurs=\"0\" maxOccurs=\"unbounded\"/>",
                );
                self.line(indent + 4, "</xs:sequence>");
                self.line(indent + 2, "</xs:complexType>");
                self.line(indent, "</xs:element>");
            }
            Spelling::List(item) => {
                self.line(
                    indent,
                    &format!("<xs:element name=\"{name}\" minOccurs=\"{occurs}\">"),
                );
                self.line(indent + 2, "<xs:complexType>");
                self.items(item, indent + 4);
                self.line(indent + 2, "</xs:complexType>");
                self.line(indent, "</xs:element>");
            }
            Spelling::Attribute(_) => {}
        }
    }

    fn items(&mut self, item: Item, indent: usize) {
        match item {
            Item::Object(schema) => {
                self.line(indent, "<xs:sequence>");
                let element = element_of(schema);
                let ty = type_of(schema);
                if std::ptr::eq(schema, std::ptr::from_ref(&definition::COMPONENT)) {
                    self.line(
                        indent + 2,
                        &format!("<xs:element name=\"{element}\" type=\"lcl:{ty}\" minOccurs=\"0\" maxOccurs=\"unbounded\">"),
                    );
                    self.states(indent + 4);
                    self.line(indent + 2, "</xs:element>");
                } else {
                    self.line(
                        indent + 2,
                        &format!("<xs:element name=\"{element}\" type=\"lcl:{ty}\" minOccurs=\"0\" maxOccurs=\"unbounded\"/>"),
                    );
                }
                self.line(indent, "</xs:sequence>");
            }
            Item::View => {
                self.line(
                    indent,
                    "<xs:choice minOccurs=\"0\" maxOccurs=\"unbounded\">",
                );
                for kind in definition::VIEW_KINDS {
                    let schema = definition::view_schema(kind).expect("every kind has a schema");
                    self.line(
                        indent + 2,
                        &format!(
                            "<xs:element name=\"{kind}\" type=\"lcl:{}\">",
                            type_of(schema)
                        ),
                    );
                    self.once(indent + 4, kind);
                    self.line(indent + 2, "</xs:element>");
                }
                self.line(indent, "</xs:choice>");
            }
            Item::Evidence => {
                self.line(
                    indent,
                    "<xs:choice minOccurs=\"0\" maxOccurs=\"unbounded\">",
                );
                for kind in definition::EVIDENCE_KINDS {
                    let schema =
                        definition::evidence_schema(kind).expect("every kind has a schema");
                    self.line(
                        indent + 2,
                        &format!(
                            "<xs:element name=\"{kind}\" type=\"lcl:{}\"/>",
                            type_of(schema)
                        ),
                    );
                }
                self.line(indent, "</xs:choice>");
            }
            Item::Action => {
                self.line(indent, "<xs:sequence>");
                self.line(
                    indent + 2,
                    "<xs:group ref=\"lcl:Action\" minOccurs=\"0\" maxOccurs=\"unbounded\"/>",
                );
                self.line(indent, "</xs:sequence>");
            }
            Item::Text(name) => {
                self.line(indent, "<xs:sequence>");
                self.line(
                    indent + 2,
                    &format!(
                        "<xs:element name=\"{name}\" type=\"xs:string\" maxOccurs=\"unbounded\"/>"
                    ),
                );
                self.line(indent, "</xs:sequence>");
            }
        }
    }

    /// The actions of a scene: one element an action, named by it.
    fn actions(&mut self) {
        self.line(2, "<xs:group name=\"Action\">");
        self.documentation(4, "An action of a scene: one element, named by the action.");
        self.line(4, "<xs:choice>");
        for action in definition::ACTIONS {
            self.line(
                6,
                &format!(
                    "<xs:element name=\"{}\" type=\"lcl:{}\"/>",
                    action.name,
                    action_type(action.name)
                ),
            );
        }
        self.line(4, "</xs:choice>");
        self.line(2, "</xs:group>");
        for action in definition::ACTIONS {
            self.line(0, "");
            self.line(
                2,
                &format!("<xs:complexType name=\"{}\">", action_type(action.name)),
            );
            if action.short == Some("actions") {
                self.documentation(
                    4,
                    &format!(
                        "The action `{}`: the actions it holds, one element each.",
                        action.name
                    ),
                );
                self.line(4, "<xs:sequence>");
                self.line(
                    6,
                    "<xs:group ref=\"lcl:Action\" minOccurs=\"0\" maxOccurs=\"unbounded\"/>",
                );
                self.line(4, "</xs:sequence>");
            } else {
                self.documentation(4, &format!("The action `{}`.", action.name));
                for field in action.object.fields {
                    if let Spelling::Attribute(split) = spelling(field.name, &field.ty) {
                        let ty = self.simple_type(field, split);
                        let used = if field.required {
                            "required"
                        } else {
                            "optional"
                        };
                        self.line(
                            4,
                            &format!(
                                "<xs:attribute name=\"{}\" type=\"{ty}\" use=\"{used}\"/>",
                                field.name
                            ),
                        );
                    }
                }
            }
            self.line(2, "</xs:complexType>");
        }
    }

    /// The name of the simple type of an attribute, noted to be written.
    fn simple_type(&mut self, field: &Field, split: Split) -> String {
        let name = match (&field.ty, split) {
            (Type::Text | Type::Path, _) => return "xs:string".to_owned(),
            (Type::List(Type::Identifier), _) => "Identifiers",
            (Type::List(_), _) => "References",
            (Type::Choice(words), _) => return self.choice(field.name, words),
            (ty, _) => simple_name(ty),
        };
        self.simple.insert(name);
        if name == "Identifiers" {
            self.simple.insert("Identifier");
        }
        if matches!(name, "References" | "Targets") {
            self.simple.insert("Reference");
        }
        if name == "NumberOrExpression" {
            self.simple.extend(["Number", "Expression"]);
        }
        if name == "Color" {
            self.simple.extend(["HexColor", "ThemeColor"]);
        }
        format!("lcl:{name}")
    }

    fn choice(&mut self, field: &str, words: &'static [&'static str]) -> String {
        let name =
            choice_name(words).map_or_else(|| format!("{}Choice", camel(field)), str::to_owned);
        if !self.choices.iter().any(|(known, _)| *known == name) {
            self.choices.push((name.clone(), words));
        }
        format!("lcl:{name}")
    }

    fn enumeration(&mut self, name: &str, documentation: &str, words: &[&str]) {
        self.line(2, &format!("<xs:simpleType name=\"{name}\">"));
        self.documentation(4, documentation);
        self.line(4, "<xs:restriction base=\"xs:string\">");
        for word in words {
            self.line(6, &format!("<xs:enumeration value=\"{}\"/>", escape(word)));
        }
        self.line(4, "</xs:restriction>");
        self.line(2, "</xs:simpleType>");
    }

    fn pattern(&mut self, name: &str, documentation: &str, pattern: &str) {
        self.line(2, &format!("<xs:simpleType name=\"{name}\">"));
        self.documentation(4, documentation);
        self.line(4, "<xs:restriction base=\"xs:string\">");
        self.line(6, &format!("<xs:pattern value=\"{pattern}\"/>"));
        self.line(4, "</xs:restriction>");
        self.line(2, "</xs:simpleType>");
    }

    fn list(&mut self, name: &str, documentation: &str, item: &str, at_least_one: bool) {
        self.line(2, &format!("<xs:simpleType name=\"{name}\">"));
        self.documentation(4, documentation);
        if at_least_one {
            self.line(4, "<xs:restriction>");
            self.line(6, "<xs:simpleType>");
            self.line(8, &format!("<xs:list itemType=\"lcl:{item}\"/>"));
            self.line(6, "</xs:simpleType>");
            self.line(6, "<xs:minLength value=\"1\"/>");
            self.line(4, "</xs:restriction>");
        } else {
            self.line(4, &format!("<xs:list itemType=\"lcl:{item}\"/>"));
        }
        self.line(2, "</xs:simpleType>");
    }

    fn union(&mut self, name: &str, documentation: &str, members: &str) {
        self.line(2, &format!("<xs:simpleType name=\"{name}\">"));
        self.documentation(4, documentation);
        self.line(4, &format!("<xs:union memberTypes=\"{members}\"/>"));
        self.line(2, "</xs:simpleType>");
    }

    #[allow(clippy::too_many_lines)]
    fn simple_types(&mut self) {
        self.enumeration(
            "LanguageVersion",
            "The version of LCL the document is written in. The namespace carries it too.",
            SUPPORTED_VERSIONS,
        );
        let simple = std::mem::take(&mut self.simple);
        let hidden = HIDDEN;
        let path_part = |also: &str| {
            format!(
                r"([^/\\{hidden}.{also}][^/\\{hidden}{also}]*|\.[^/\\{hidden}.{also}][^/\\{hidden}{also}]*|\.\.[^/\\{hidden}{also}]+)"
            )
        };
        let expression_part = format!("({NUMBER}|=.+)");
        let address = format!(r"[^\s?#@/{hidden}]");
        let host =
            format!(r"([^:\s?#@/{hidden}]{address}*|:{address}*[^0-9:\s?#@/{hidden}]{address}*)");
        for name in simple {
            match name {
                "Identifier" => self.pattern(name, "An identifier: lowercase letters from a to z, digits and hyphens, starting with a letter, such as `data-link` (LCL-S009).", NAME),
                "Name" => self.pattern(name, "A name local to its part, such as a state of a component: written as an identifier.", NAME),
                "Reference" => self.pattern(name, "A reference: an identifier, or a view and an identifier joined by `/`, such as `hosts/receiver-physical` (LCL-S009).", &format!("{NAME}(/{NAME})?")),
                "Qualified" => self.pattern(name, "An identifier, or the alias of an import and an identifier joined by `.`, such as `networking.packet` (LCL-S009).", &format!(r"{NAME}(\.{NAME})?")),
                "Version" => self.pattern(name, "A version MAJOR.MINOR.PATCH, such as `0.1.0`.", r"[0-9]+\.[0-9]+\.[0-9]+"),
                "Number" => self.pattern(name, "A number written with digits and at most one point, such as `1920` or `-0.5`.", NUMBER),
                "Length" => self.pattern(name, "A length in the units of the scene: a number.", NUMBER),
                "Percent" => self.pattern(name, "A number from 0 to 100, such as `60`.", r"(100(\.0+)?|[0-9]{1,2}(\.[0-9]+)?)"),
                "Duration" => self.pattern(name, "A duration: a number with its unit, `ms` or `s`, such as `400ms` or `1.2s` (LCL-S007, LCL-S008).", &format!("{NUMBER}(ms|s)")),
                "Angle" => self.pattern(name, "An angle: a number with `deg`, such as `45deg`.", &format!("{NUMBER}deg")),
                "Expression" => self.pattern(name, "An expression: a text that starts with `=`, such as `=960 + h * unit`. The compiler checks what it says.", r"=(.|\s)*"),
                "NumberOrExpression" => self.union(name, "A number or an expression.", "lcl:Number lcl:Expression"),
                "HexColor" => self.pattern(name, "A hexadecimal color of 3, 4, 6 or 8 digits after `#`, such as `#1F6FEB`.", "#([0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})"),
                "ThemeColor" => self.enumeration(name, "A color of the theme, which the player resolves in the light or the dark theme (LCL-S014).", THEME_COLORS),
                "Color" => self.union(name, "A color: a hexadecimal color or a color of the theme.", "lcl:HexColor lcl:ThemeColor"),
                "Boolean" => self.enumeration(name, "`true` or `false`, and no other spelling (LCL-S010).", &["true", "false"]),
                "Point" => self.pattern(name, "A point `x, y`, each a number or an expression.", &parts(&expression_part, 2)),
                "Size" => self.pattern(name, "A size `width, height`, each a number or an expression.", &parts(&expression_part, 2)),
                "Region" => self.pattern(name, "A region `x, y, width, height`, each a number or an expression.", &parts(&expression_part, 4)),
                "Range" => self.pattern(name, "A range `lowest, highest` of two numbers.", &parts(NUMBER, 2)),
                "Points" => self.pattern(name, "The points of a line drawn by hand, each `x,y` of two numbers, separated by white space, as SVG writes them: `0,0 12,4 30,9`. Two points or more.", &format!(r"\s*{NUMBER}\s*,\s*{NUMBER}(\s+{NUMBER}\s*,\s*{NUMBER})+\s*")),
                "Bends" => self.pattern(name, "The bends of a connector, each `x,y` of two numbers, separated by white space, as SVG writes them: `600,200 600,420`. One point or more.", &format!(r"\s*{NUMBER}\s*,\s*{NUMBER}(\s+{NUMBER}\s*,\s*{NUMBER})*\s*")),
                "Lines" => self.pattern(name, "Lines `first, last` of a file, whole numbers from 1 (LCL-S032). The compiler checks that the first is not after the last.", &parts("0*[1-9][0-9]*", 2)),
                "Targets" => self.list(name, "What an action acts on: one reference, or several separated by spaces.", "Reference", true),
                "References" => self.list(name, "References separated by spaces.", "Reference", false),
                "Identifiers" => self.list(name, "Identifiers separated by spaces.", "Identifier", false),
                "RepositoryPath" => self.pattern(name, "A path inside a repository, relative to its root: parts joined by `/`, none empty, `.` or `..`, no `\\`, no `:` in the first part, and no character that hides or reorders text (LCL-S030).", &format!("{}(/{})*", path_part(":"), path_part(""))),
                "Revision" => self.pattern(name, "The full hash of a commit: 40 or 64 lowercase hexadecimal characters (LCL-S031).", "[0-9a-f]{40}|[0-9a-f]{64}"),
                "Operation" => self.pattern(name, "An operation: an HTTP method in capitals, one space and a path from `/`, such as `POST /payments` (LCL-S033).", &format!(r"({}) /[^\s{hidden}]*", crate::evidence::METHODS.join("|"))),
                "Url" => self.pattern(name, "The `https` address of the home page of a repository, with a host and no user name, password, query or fragment (LCL-S034).", &format!(r"https://{host}(/[^\s?#{hidden}]*)?")),
                "Symbol" => self.pattern(name, "Names joined by `.`, such as `PaymentStore.save`, each a letter, `_`, `$` or `#` followed by letters, digits, `_` or `$` (LCL-S035).", r"[a-zA-Z_$#][a-zA-Z0-9_$]*(\.[a-zA-Z_$#][a-zA-Z0-9_$]*)*"),
                other => unreachable!("the simple type {other} has no definition"),
            }
            self.line(0, "");
        }
        for (name, words) in std::mem::take(&mut self.choices) {
            let documentation = format!("One of `{}`.", words.join("`, `"));
            self.enumeration(&name, &documentation, words);
            self.line(0, "");
        }
        // The blank line after the last simple type is not wanted before the end.
        while self.out.ends_with("\n\n") {
            self.out.pop();
        }
    }
}

/// The name of the simple type of a type of the schema.
fn simple_name(ty: &Type) -> &'static str {
    match ty {
        Type::Identifier => "Identifier",
        Type::Name => "Name",
        Type::Reference => "Reference",
        Type::Qualified => "Qualified",
        Type::Version => "Version",
        Type::Number => "Number",
        Type::Length => "Length",
        Type::Percent => "Percent",
        Type::Duration => "Duration",
        Type::Angle => "Angle",
        Type::Color => "Color",
        Type::Boolean => "Boolean",
        Type::Expression => "Expression",
        Type::NumberOrExpression => "NumberOrExpression",
        Type::Point => "Point",
        Type::Size => "Size",
        Type::Region => "Region",
        Type::Range => "Range",
        Type::Points => "Points",
        Type::Bends => "Bends",
        Type::Lines => "Lines",
        Type::Targets => "Targets",
        Type::RepositoryPath => "RepositoryPath",
        Type::Revision => "Revision",
        Type::Operation => "Operation",
        Type::Url => "Url",
        Type::Symbol => "Symbol",
        other => unreachable!("{other:?} is not written in an attribute"),
    }
}

/// The name of a list of words the schema shares between fields.
fn choice_name(words: &'static [&'static str]) -> Option<&'static str> {
    let named: [(&[&str], &str); 16] = [
        (definition::EASINGS, "Easing"),
        (definition::SHAPES, "Shape"),
        (definition::CONNECTORS, "Connector"),
        (definition::LINE_STYLES, "LineStyle"),
        (definition::HEADS, "Head"),
        (definition::TEXT_ALIGNS, "TextAlign"),
        (definition::VERTICAL_ALIGNS, "VerticalAlign"),
        (definition::EDGES, "Edges"),
        (definition::FILL_STYLES, "FillStyle"),
        (definition::SLOPPINESS, "Sloppiness"),
        (definition::FONT_FAMILIES, "FontFamily"),
        (definition::EFFECTS, "Effect"),
        (definition::VIEW_KINDS, "ViewKind"),
        (definition::EVIDENCE_KINDS, "EvidenceKind"),
        (definition::CLAIMS, "Claim"),
        (definition::LAYOUT_DIRECTIONS, "LayoutDirection"),
    ];
    named
        .into_iter()
        .find(|(known, _)| std::ptr::eq(*known, words))
        .map(|(_, name)| name)
}

/// True for the part of a view or of a record of evidence, whose `kind` is its element.
pub(crate) fn is_kinded(schema: &ObjectSchema) -> bool {
    definition::VIEW_KINDS
        .iter()
        .filter_map(|kind| definition::view_schema(kind))
        .chain(
            definition::EVIDENCE_KINDS
                .iter()
                .filter_map(|kind| definition::evidence_schema(kind)),
        )
        .any(|known| std::ptr::eq(known, schema))
}

fn part_documentation(schema: &ObjectSchema) -> String {
    if std::ptr::eq(schema, std::ptr::from_ref(&definition::ROOT)) {
        return "The fields of the file: `version`, then the parts of the document, each at most once and in any order.".to_owned();
    }
    let name = schema.name;
    if is_kinded(schema) {
        return format!("The fields of {name}; its kind is the name of its element.");
    }
    format!("The fields of {}.", with_article(name))
}

fn with_article(name: &str) -> String {
    if name.starts_with("the ") || name.starts_with("overrides") {
        return name.to_owned();
    }
    let vowel = name.starts_with(['a', 'e', 'i', 'o', 'u']);
    format!("{} {name}", if vowel { "an" } else { "a" })
}

/// Every part the root reaches, in the order of a walk from the root.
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
                if let Some(schema) = definition::view_schema(kind) {
                    reach(schema, found);
                }
            }
        }
        Type::Evidence => {
            for kind in definition::EVIDENCE_KINDS {
                if let Some(schema) = definition::evidence_schema(kind) {
                    reach(schema, found);
                }
            }
        }
        _ => {}
    }
}

fn escape(text: &str) -> String {
    text.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
}
