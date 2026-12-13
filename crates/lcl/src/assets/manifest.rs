//! The manifest of an asset set, `manifest.xml`, its reader and its XSD (decision record 45).
//!
//! A manifest is not a document of LCL, so it has an XSD of its own, in a namespace of its
//! own that carries the version of its format (decision record 43). The definition of the
//! element `<manifest>` and of the elements it holds is the one source: the reader of the
//! compiler checks a manifest against it, and [`xsd`] writes from it the XSD committed as
//! `packages/contracts/asset-manifest-1.0.xsd`, which `make xml` validates every manifest
//! with. A test fails when the two differ.
//!
//! A manifest of the YAML of earlier versions, `manifest.yaml`, is still read, and
//! [`Syntax::of_text`](crate::Syntax::of_text) tells the two apart by the first character, as
//! for a document of LCL.
//!
//! ```
//! use lcl::assets::manifest;
//!
//! let xsd = manifest::xsd();
//! assert!(xsd.contains(&format!(r#"targetNamespace="{}""#, manifest::NAMESPACE)));
//! assert!(xsd.contains(r#"<xs:element name="manifest" type="m:Manifest">"#));
//! assert_eq!(manifest::FILE, "manifest.xml");
//! ```

use std::collections::HashSet;
use std::fmt::Write as _;

use super::Mark;
use crate::syntax::{Node, parse_as};
use crate::xml::read::{Element, elements};

/// The namespace of the format 1.0 of a manifest. It carries the version of the format, which
/// is not the version of a set: a manifest of another format is in another namespace.
pub const NAMESPACE: &str = "https://github.com/ortisun/lonely-chart/asset-manifest/1.0";

/// The name of the file of the XSD of a manifest, in `packages/contracts/`.
pub const SCHEMA_FILE: &str = "asset-manifest-1.0.xsd";

/// The name of a manifest in XML in the folder of its set.
pub const FILE: &str = "manifest.xml";

/// The name of a manifest in YAML, still read. A folder that holds both is refused.
pub const YAML_FILE: &str = "manifest.yaml";

/// The licenses an asset of a set may be under (decision record 9): the two of content,
/// `CC0-1.0` and `CC-BY-4.0`, and the permissive licenses of `deny.toml`, which a test
/// compares with this list.
pub const LICENSES: &[&str] = &[
    "0BSD",
    "Apache-2.0",
    "Apache-2.0 WITH LLVM-exception",
    "BSD-2-Clause",
    "BSD-3-Clause",
    "BSL-1.0",
    "CC-BY-4.0",
    "CC0-1.0",
    "ISC",
    "MIT",
    "MIT-0",
    "Unicode-3.0",
    "Zlib",
];

/// The license of a set of logos, the trademarks of their owners held outside the project's
/// licenses (decision record 44).
pub const TRADEMARK_LICENSE: &str = "LicenseRef-Trademark";

// ------------------------------------------------------------------------ the definition

/// The form of the value of an attribute: a simple type of the XSD, and the check of the
/// reader, which say the same.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Form {
    /// `lonely-chart/` and an identifier.
    SetName,
    /// `MAJOR.MINOR.PATCH`.
    Version,
    /// A license of [`LICENSES`], or [`TRADEMARK_LICENSE`].
    SetLicense,
    /// A license of [`LICENSES`].
    License,
    /// Any identifier of SPDX, as the source of a logo records it.
    Spdx,
    /// Lowercase words joined by `-`.
    Identifier,
    /// The name of an SVG file of the set's folder.
    File,
    /// A text of one line with a character that is not a space.
    Text,
    /// A [`Form::Text`] of at most 40 characters, the name a badge shows.
    BadgeName,
    /// Lowercase words, at least one, separated by spaces.
    Tags,
    /// 64 lowercase hexadecimal digits.
    Sha256,
    /// An address that starts with `https://`.
    Https,
    /// `#` and six uppercase hexadecimal digits.
    Color,
    /// `kept`: the drawings of the set keep the colors written in their files.
    Colors,
}

impl Form {
    /// The name of its simple type in the XSD.
    fn type_name(self) -> &'static str {
        match self {
            Self::SetName => "SetName",
            Self::Version => "Version",
            Self::SetLicense => "SetLicense",
            Self::License => "License",
            Self::Spdx => "SpdxIdentifier",
            Self::Identifier => "Identifier",
            Self::File => "FileName",
            Self::Text => "Text",
            Self::BadgeName => "BadgeName",
            Self::Tags => "Tags",
            Self::Sha256 => "Sha256",
            Self::Https => "Https",
            Self::Color => "Color",
            Self::Colors => "Colors",
        }
    }

    /// What a value of this form is, for a message.
    fn words(self) -> &'static str {
        match self {
            Self::SetName => "`lonely-chart/` and the name of the folder",
            Self::Version => "a semantic version such as `0.1.0`",
            Self::SetLicense => "a license of decision record 9, or `LicenseRef-Trademark`",
            Self::License => "a license of decision record 9",
            Self::Spdx => "an identifier of SPDX",
            Self::Identifier => "lowercase words joined by `-`",
            Self::File => "the name of an `.svg` file of the set's folder",
            Self::Text => "a text of one line",
            Self::BadgeName => "a text of one line of at most 40 characters",
            Self::Tags => "lowercase words separated by spaces, at least one",
            Self::Sha256 => "64 lowercase hexadecimal digits",
            Self::Https => "an address that starts with `https://`",
            Self::Color => "`#` and six uppercase hexadecimal digits, such as `#231F20`",
            Self::Colors => "`kept`",
        }
    }

    /// True when `value` has this form: what the simple type of the XSD accepts. The extension
    /// `.svg` is compared as written, as the pattern of the XSD compares it.
    #[allow(clippy::case_sensitive_file_extension_comparisons)]
    pub(crate) fn accepts(self, value: &str) -> bool {
        match self {
            Self::SetName => value.strip_prefix("lonely-chart/").is_some_and(identifier),
            Self::Version => {
                let parts: Vec<&str> = value.split('.').collect();
                parts.len() == 3
                    && parts
                        .iter()
                        .all(|part| !part.is_empty() && part.bytes().all(|b| b.is_ascii_digit()))
            }
            Self::SetLicense => value == TRADEMARK_LICENSE || LICENSES.contains(&value),
            Self::License => LICENSES.contains(&value),
            Self::Spdx => {
                !value.is_empty()
                    && value
                        .bytes()
                        .all(|b| b.is_ascii_alphanumeric() || matches!(b, b'.' | b'+' | b'-'))
            }
            Self::Identifier => identifier(value),
            Self::File => {
                value.len() > ".svg".len()
                    && value.ends_with(".svg")
                    && !value.starts_with('.')
                    && !value.contains(['/', '\\'])
            }
            Self::Text => one_line(value),
            Self::BadgeName => one_line(value) && value.chars().count() <= 40,
            Self::Tags => {
                let mut tags = value.split(xsd_space).filter(|tag| !tag.is_empty());
                tags.clone().next().is_some() && tags.all(tag)
            }
            Self::Sha256 => {
                value.len() == 64
                    && value
                        .bytes()
                        .all(|b| matches!(b, b'0'..=b'9' | b'a'..=b'f'))
            }
            Self::Https => value
                .strip_prefix("https://")
                .is_some_and(|rest| !rest.is_empty() && !rest.contains(xsd_space)),
            Self::Color => {
                value.len() == 7
                    && value.starts_with('#')
                    && value[1..]
                        .bytes()
                        .all(|b| matches!(b, b'0'..=b'9' | b'A'..=b'F'))
            }
            Self::Colors => value == "kept",
        }
    }

    /// The restriction of its simple type, in XSD.
    fn restriction(self) -> String {
        let pattern = |pattern: &str| {
            format!(
                "<xs:restriction base=\"xs:string\">\n      <xs:pattern value=\"{pattern}\"/>\n    </xs:restriction>"
            )
        };
        let words = |words: &[&str]| {
            let mut out = String::from("<xs:restriction base=\"xs:string\">");
            for word in words {
                let _ = write!(out, "\n      <xs:enumeration value=\"{word}\"/>");
            }
            out.push_str("\n    </xs:restriction>");
            out
        };
        match self {
            Self::SetName => pattern(&format!("lonely-chart/{IDENTIFIER}")),
            Self::Version => pattern("[0-9]+\\.[0-9]+\\.[0-9]+"),
            Self::SetLicense => {
                let mut all = LICENSES.to_vec();
                all.push(TRADEMARK_LICENSE);
                words(&all)
            }
            Self::License => words(LICENSES),
            Self::Spdx => pattern("[A-Za-z0-9.+\\-]+"),
            Self::Identifier => pattern(IDENTIFIER),
            Self::File => pattern("[^/\\\\\\.][^/\\\\]*\\.svg"),
            Self::Text => pattern(ONE_LINE),
            Self::BadgeName => format!(
                "<xs:restriction base=\"xs:string\">\n      <xs:maxLength value=\"40\"/>\n      <xs:pattern value=\"{ONE_LINE}\"/>\n    </xs:restriction>"
            ),
            Self::Tags => "<xs:restriction>\n      <xs:simpleType>\n        <xs:list itemType=\"m:Tag\"/>\n      </xs:simpleType>\n      <xs:minLength value=\"1\"/>\n    </xs:restriction>".to_owned(),
            Self::Sha256 => pattern("[0-9a-f]{64}"),
            Self::Https => pattern("https://\\S+"),
            Self::Color => pattern("#[0-9A-F]{6}"),
            Self::Colors => words(&["kept"]),
        }
    }
}

/// The pattern of an identifier, in the regular expressions of XSD.
const IDENTIFIER: &str = "[a-z][a-z0-9]*(-[a-z0-9]+)*";

/// A text of one line with a character other than a space: `.` of XSD matches every character
/// but a line break.
const ONE_LINE: &str = ".*\\S.*";

/// The white space of XSD: space, tab, line feed and carriage return.
fn xsd_space(c: char) -> bool {
    matches!(c, ' ' | '\t' | '\n' | '\r')
}

fn one_line(value: &str) -> bool {
    !value.contains(['\n', '\r']) && value.chars().any(|c| !xsd_space(c))
}

fn words_of(value: &str, first: impl Fn(u8) -> bool) -> bool {
    value.split('-').enumerate().all(|(index, word)| {
        !word.is_empty()
            && word
                .bytes()
                .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit())
            && (index > 0 || first(word.as_bytes()[0]))
    })
}

fn identifier(value: &str) -> bool {
    words_of(value, |b| b.is_ascii_lowercase())
}

fn tag(value: &str) -> bool {
    words_of(value, |_| true)
}

/// An attribute of an element of a manifest.
#[derive(Debug)]
pub(crate) struct Attribute {
    /// Its name, which is the key of the same field in YAML.
    pub(crate) name: &'static str,
    /// The form of its value.
    pub(crate) form: Form,
    /// True when the element must have it.
    pub(crate) required: bool,
    /// What it is, for the XSD's documentation.
    pub(crate) about: &'static str,
}

/// An element of a manifest: its name, its type in the XSD, and its attributes in the order a
/// tool writes them.
#[derive(Debug)]
pub(crate) struct ElementDefinition {
    /// The name of the element.
    pub(crate) name: &'static str,
    /// The name of its complex type in the XSD.
    pub(crate) type_name: &'static str,
    /// What it is, for the XSD's documentation.
    pub(crate) about: &'static str,
    /// Its attributes.
    pub(crate) attributes: &'static [Attribute],
}

const fn required(name: &'static str, form: Form, about: &'static str) -> Attribute {
    Attribute {
        name,
        form,
        required: true,
        about,
    }
}

const fn optional(name: &'static str, form: Form, about: &'static str) -> Attribute {
    Attribute {
        name,
        form,
        required: false,
        about,
    }
}

/// The attributes `sha256`, `source` and `author`, which only `make assets` reads: the manifest
/// the build compiles in leaves them out, so the reader of the compiler does not ask for them.
pub(crate) const CHECKED_ONLY: &[&str] = &["sha256", "source", "author"];

/// The root element, `<manifest>`: the set, its version and its license, then its entries,
/// all of one kind.
pub(crate) static ROOT: ElementDefinition = ElementDefinition {
    name: "manifest",
    type_name: "Manifest",
    about: "The manifest of an asset set: its name, its version and its license, then one entry for each asset, all of one kind: `<asset>` for a drawing, `<badge>` for a product named by its name, or `<logo>` for the logo of a product held as its owner's trademark.",
    attributes: &[
        required(
            "set",
            Form::SetName,
            "The name of the set: `lonely-chart/` and the name of its folder.",
        ),
        required("version", Form::Version, "The version of the set."),
        required(
            "license",
            Form::SetLicense,
            "The license of every asset that does not give its own: a license of decision record 9, or `LicenseRef-Trademark` for a set of logos (decision record 44).",
        ),
        optional(
            "colors",
            Form::Colors,
            "`kept` for a set of logos whose drawings keep the colors their owners draw them in, written in their files, such as the icons of the services of a cloud (decision record 46).",
        ),
    ],
};

/// `<asset>`: a drawing, one SVG file of the set's folder.
pub(crate) static ASSET: ElementDefinition = ElementDefinition {
    name: "asset",
    type_name: "Asset",
    about: "A drawing: one SVG file of the set's folder, which takes its color from the theme, or, with `<mark>`, the mark of a product drawn in its owner's color.",
    attributes: &[
        required(
            "id",
            Form::Identifier,
            "The name of the asset, unique in its set.",
        ),
        required("file", Form::File, "The SVG file in the set's folder."),
        required(
            "title",
            Form::Text,
            "What the asset shows, for a person who searches or cannot see it.",
        ),
        required(
            "tags",
            Form::Tags,
            "The words a search finds it by, separated by spaces.",
        ),
        required("sha256", Form::Sha256, "The SHA-256 of the file."),
        optional(
            "license",
            Form::License,
            "The asset's own license, when it is not the set's.",
        ),
        optional(
            "source",
            Form::Text,
            "Where the file was taken from, for an asset from outside.",
        ),
        optional(
            "author",
            Form::Text,
            "Who made it, for an asset from outside.",
        ),
        optional(
            "attribution",
            Form::Text,
            "The text a story that shows the asset must show, for a license CC-BY-*.",
        ),
    ],
};

/// `<mark>`, in an `<asset>`: the drawing is the mark of a product.
pub(crate) static MARK: ElementDefinition = ElementDefinition {
    name: "mark",
    type_name: "Mark",
    about: "The drawing is the mark of a product, a trademark of its owner, drawn in its owner's color and never in the theme's (decision record 38).",
    attributes: &[
        required(
            "owner",
            Form::Text,
            "The company or foundation that owns the mark.",
        ),
        required(
            "color",
            Form::Color,
            "The color the owner draws the mark in.",
        ),
        optional(
            "guidelines",
            Form::Https,
            "The address of the owner's rules for the mark.",
        ),
    ],
};

/// `<badge>`: a product named by its name on its color, with no file (decision record 41).
pub(crate) static BADGE: ElementDefinition = ElementDefinition {
    name: "badge",
    type_name: "Badge",
    about: "A badge: a product shown by its name on its brand color, with no file (decision record 41).",
    attributes: &[
        required(
            "id",
            Form::Identifier,
            "The name of the badge, unique in its set.",
        ),
        required(
            "title",
            Form::BadgeName,
            "The name the badge shows, at most 40 characters.",
        ),
        optional(
            "color",
            Form::Color,
            "The product's brand color. A badge without one is drawn in the theme's colors.",
        ),
        optional(
            "tags",
            Form::Tags,
            "Other names the drawer finds it by, separated by spaces.",
        ),
    ],
};

/// `<logo>`: the logo of a product, a trademark of its owner held outside the project's
/// licenses (decision record 44).
pub(crate) static LOGO: ElementDefinition = ElementDefinition {
    name: "logo",
    type_name: "Logo",
    about: "The logo of a product: one SVG file, a trademark of its owner held outside the project's licenses, drawn in its color (decision record 44).",
    attributes: &[
        required(
            "id",
            Form::Identifier,
            "The name of the logo, unique in its set.",
        ),
        required("file", Form::File, "The SVG file in the set's folder."),
        required("title", Form::Text, "The name of the product."),
        required(
            "tags",
            Form::Tags,
            "The words a search finds it by, separated by spaces.",
        ),
        required("sha256", Form::Sha256, "The SHA-256 of the file."),
        optional(
            "license",
            Form::Spdx,
            "The license its source records, whatever it is.",
        ),
        required("source", Form::Text, "Where the logo was taken from."),
        optional(
            "attribution",
            Form::Text,
            "The text a story that shows the logo must show, for a license CC-BY-*.",
        ),
        optional(
            "owner",
            Form::Text,
            "The company or foundation that owns the logo, when it is known.",
        ),
        required(
            "color",
            Form::Color,
            "The color the owner draws the logo in.",
        ),
        optional(
            "guidelines",
            Form::Https,
            "The address of the owner's rules for the logo.",
        ),
    ],
};

/// The elements an entry of a manifest may be, in the order of the XSD.
pub(crate) static ENTRIES: [&ElementDefinition; 3] = [&ASSET, &BADGE, &LOGO];

// ------------------------------------------------------------------------ reading

/// What a set holds, as its entries say.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub(crate) enum Kind {
    /// Drawings, each an SVG file: `<asset>`, or an entry of YAML without `kind`.
    Drawings,
    /// Badges with no file: `<badge>`, or `kind: badges` in YAML.
    Badges,
    /// Logos held as trademarks, each an SVG file: `<logo>`. A set of logos in YAML is read as
    /// drawings whose entries are marks.
    Logos,
}

/// A manifest read, in either spelling.
#[derive(Debug)]
pub(crate) struct Manifest {
    /// The license of an entry that gives none.
    pub(crate) license: String,
    /// What the set holds.
    pub(crate) kind: Kind,
    /// True when its drawings keep the colors written in their files: `colors="kept"`.
    pub(crate) kept_colors: bool,
    /// Its entries, in their order.
    pub(crate) entries: Vec<Entry>,
}

/// One entry of a manifest: what the compiler reads of it.
#[derive(Debug, Default)]
pub(crate) struct Entry {
    pub(crate) id: String,
    /// The SVG file; none for a badge.
    pub(crate) file: Option<String>,
    pub(crate) title: String,
    pub(crate) tags: Vec<String>,
    /// Its own license, when it gives one.
    pub(crate) license: Option<String>,
    pub(crate) attribution: Option<String>,
    /// For the mark of a product or a logo, its owner, its color and its guidelines.
    pub(crate) mark: Option<Mark>,
    /// For a badge, its color.
    pub(crate) color: Option<String>,
}

/// Read a manifest in XML or in YAML, by its first character.
///
/// The reader of XML checks the manifest against the definition, as the XSD does, but for
/// [`CHECKED_ONLY`], which the build leaves out of the manifest it compiles in. It refuses
/// what the reader of a document refuses: a document type, an entity other than the five of
/// XML, an instruction. The reader of YAML reads the keys the compiler needs.
pub(crate) fn read(text: &str) -> Result<Manifest, String> {
    if crate::Syntax::of_text(text) == crate::Syntax::Xml {
        read_xml(text)
    } else {
        read_yaml(text)
    }
}

fn read_yaml(text: &str) -> Result<Manifest, String> {
    let tree = parse_as(text, crate::Syntax::Yaml);
    let field = |node: &Node, key: &str| Some(node.get(key)?.scalar()?.value.clone());
    let license = field(&tree.root, "license").ok_or("the manifest has no license")?;
    let kind = if field(&tree.root, "kind").as_deref() == Some("badges") {
        Kind::Badges
    } else {
        Kind::Drawings
    };
    let mut entries = Vec::new();
    for node in tree
        .root
        .get("assets")
        .and_then(Node::items)
        .unwrap_or_default()
    {
        let id = field(node, "id").ok_or("an entry has no id")?;
        let mark = if kind == Kind::Drawings && field(node, "trademark").as_deref() == Some("true")
        {
            Some(Mark {
                owner: field(node, "owner"),
                color: field(node, "color")
                    .ok_or_else(|| format!("the mark `{id}` has no color"))?,
                guidelines: field(node, "guidelines"),
            })
        } else {
            None
        };
        entries.push(Entry {
            file: field(node, "file"),
            title: field(node, "title").ok_or_else(|| format!("`{id}` has no title"))?,
            tags: node
                .get("tags")
                .and_then(Node::items)
                .unwrap_or_default()
                .iter()
                .filter_map(|tag| Some(tag.scalar()?.value.clone()))
                .collect(),
            license: field(node, "license"),
            attribution: field(node, "attribution"),
            color: if kind == Kind::Badges {
                field(node, "color")
            } else {
                None
            },
            mark,
            id,
        });
    }
    Ok(Manifest {
        license,
        kind,
        kept_colors: field(&tree.root, "colors").as_deref() == Some("kept"),
        entries,
    })
}

/// The reading of a manifest of XML: the text, for the line of a message.
struct Reader<'a> {
    text: &'a str,
    lines: Option<crate::span::LineIndex>,
}

impl Reader<'_> {
    /// A message about `element`, after the line it starts on.
    fn at(&mut self, element: &Element, message: &str) -> String {
        let lines = self
            .lines
            .get_or_insert_with(|| crate::span::LineIndex::new(self.text));
        let line = lines.position(self.text, element.span.start).line;
        format!("line {line}: {message}")
    }

    /// The attributes of `element` that `definition` gives, by name, each checked: none it
    /// does not know, every one it requires, and each value of its form.
    fn attributes<'e>(
        &mut self,
        element: &'e Element,
        definition: &ElementDefinition,
    ) -> Result<Vec<(&'static str, &'e str)>, String> {
        let mut found = Vec::new();
        for attribute in element.fields() {
            let Some(known) = definition
                .attributes
                .iter()
                .find(|known| known.name == attribute.name)
            else {
                let names: Vec<&str> = definition.attributes.iter().map(|a| a.name).collect();
                return Err(self.at(
                    element,
                    &format!(
                        "`<{}>` has the attribute `{}`, which is not one of its own: {}.",
                        definition.name,
                        attribute.name,
                        names.join(", ")
                    ),
                ));
            };
            if !known.form.accepts(&attribute.value) {
                return Err(self.at(
                    element,
                    &format!(
                        "the `{}` of `<{}>` is `{}`, and it is {}.",
                        known.name,
                        definition.name,
                        attribute.value,
                        known.form.words()
                    ),
                ));
            }
            found.push((known.name, attribute.value.as_str()));
        }
        for known in definition.attributes.iter().filter(|known| known.required) {
            if !CHECKED_ONLY.contains(&known.name)
                && !found.iter().any(|(name, _)| *name == known.name)
            {
                return Err(self.at(
                    element,
                    &format!(
                        "`<{}>` has no `{}`, which it needs.",
                        definition.name, known.name
                    ),
                ));
            }
        }
        Ok(found)
    }

    /// The elements inside `element`, each in the namespace of a manifest; text other than
    /// white space is refused.
    fn children<'e>(&mut self, element: &'e Element) -> Result<Vec<&'e Element>, String> {
        let mut found = Vec::new();
        for child in &element.children {
            match child {
                crate::xml::read::Child::Element(child) => {
                    if child.name.contains(':')
                        || child
                            .attributes
                            .iter()
                            .any(|attribute| attribute.name.starts_with("xmlns"))
                    {
                        return Err(self.at(
                            child,
                            &format!(
                                "`<{}>` is not an element of a manifest, whose elements are in the namespace `{NAMESPACE}` with no prefix.",
                                child.name
                            ),
                        ));
                    }
                    found.push(child);
                }
                crate::xml::read::Child::Text { value, .. } if !value.trim().is_empty() => {
                    return Err(self.at(
                        element,
                        &format!(
                            "`<{}>` holds the text `{}`; a manifest holds its values in attributes.",
                            element.name,
                            value.trim()
                        ),
                    ));
                }
                _ => {}
            }
        }
        Ok(found)
    }
}

fn read_xml(text: &str) -> Result<Manifest, String> {
    let root = elements(text, ROOT.name)?;
    let mut reader = Reader { text, lines: None };
    if root.name != ROOT.name {
        return Err(reader.at(
            &root,
            &format!(
                "a manifest is one element `<manifest>`, and this one is `<{}>`.",
                root.name
            ),
        ));
    }
    let namespace = root
        .attributes
        .iter()
        .find(|attribute| attribute.name == "xmlns")
        .map(|attribute| attribute.value.as_str());
    if namespace != Some(NAMESPACE) {
        return Err(reader.at(
            &root,
            &format!(
                "`<manifest>` is in {}, and a manifest of the format 1.0 is in `{NAMESPACE}`: write `<manifest xmlns=\"{NAMESPACE}\" ...>`.",
                namespace.map_or_else(|| "no namespace".to_owned(), |ns| format!("the namespace `{ns}`"))
            ),
        ));
    }
    if let Some(prefixed) = root
        .attributes
        .iter()
        .find(|attribute| attribute.name.starts_with("xmlns:") && attribute.name != "xmlns:xsi")
    {
        return Err(reader.at(
            &root,
            &format!(
                "`<manifest>` declares the prefix `{}`; a manifest uses no prefix but `xsi`.",
                &prefixed.name["xmlns:".len()..]
            ),
        ));
    }
    let head = reader.attributes(&root, &ROOT)?;
    let license = head
        .iter()
        .find(|(name, _)| *name == "license")
        .map(|(_, value)| (*value).to_owned())
        .unwrap_or_default();
    let kept_colors = head.iter().any(|(name, _)| *name == "colors");
    let mut kind = None;
    let mut entries = Vec::new();
    let mut ids = HashSet::new();
    let mut files = HashSet::new();
    for child in reader.children(&root)? {
        let Some(definition) = ENTRIES.iter().find(|entry| entry.name == child.name) else {
            return Err(reader.at(
                child,
                &format!(
                    "`<{}>` is not an entry of a manifest, which is `<asset>`, `<badge>` or `<logo>`.",
                    child.name
                ),
            ));
        };
        let this = kind_of(&mut reader, child, definition, kind)?;
        kind = Some(this);
        let entry = entry(&mut reader, child, definition, this)?;
        if !ids.insert(entry.id.clone()) {
            return Err(reader.at(
                child,
                &format!("the id `{}` is used by two entries.", entry.id),
            ));
        }
        if let Some(file) = &entry.file
            && !files.insert(file.clone())
        {
            return Err(reader.at(
                child,
                &format!("the file `{file}` is named by two entries."),
            ));
        }
        entries.push(entry);
    }
    if kept_colors && kind != Some(Kind::Logos) {
        return Err(reader.at(
            &root,
            "`colors` is `kept` in a manifest that holds no `<logo>`; only the trademarks of their owners keep the colors written in their files (decision record 46).",
        ));
    }
    Ok(Manifest {
        license,
        kind: kind.unwrap_or(Kind::Drawings),
        kept_colors,
        entries,
    })
}

/// The kind of the entry `child`, refused when the manifest's first entry, of `kind`, is of another.
fn kind_of(
    reader: &mut Reader<'_>,
    child: &Element,
    definition: &ElementDefinition,
    kind: Option<Kind>,
) -> Result<Kind, String> {
    let this = match definition.name {
        "asset" => Kind::Drawings,
        "badge" => Kind::Badges,
        _ => Kind::Logos,
    };
    if kind.is_some_and(|kind| kind != this) {
        return Err(reader.at(
            child,
            &format!(
                "`<{}>` is in a manifest whose first entry is of another kind; a set holds drawings, badges or logos, not two of them.",
                child.name
            ),
        ));
    }
    Ok(this)
}

/// One entry of a manifest of XML, checked against its definition.
fn entry(
    reader: &mut Reader<'_>,
    element: &Element,
    definition: &ElementDefinition,
    kind: Kind,
) -> Result<Entry, String> {
    let attributes = reader.attributes(element, definition)?;
    let get = |key: &str| {
        attributes
            .iter()
            .find(|(name, _)| *name == key)
            .map(|(_, value)| (*value).to_owned())
    };
    let children = reader.children(element)?;
    let mut mark = None;
    for child in children {
        if kind != Kind::Drawings || child.name != MARK.name || mark.is_some() {
            return Err(reader.at(
                child,
                &format!(
                    "`<{}>` holds `<{}>`, and only an `<asset>` holds an element: one `<mark>`.",
                    definition.name, child.name
                ),
            ));
        }
        let marked = reader.attributes(child, &MARK)?;
        let get = |key: &str| {
            marked
                .iter()
                .find(|(name, _)| *name == key)
                .map(|(_, value)| (*value).to_owned())
        };
        mark = Some(Mark {
            owner: get("owner"),
            color: get("color").unwrap_or_default(),
            guidelines: get("guidelines"),
        });
    }
    if kind == Kind::Logos {
        mark = Some(Mark {
            owner: get("owner"),
            color: get("color").unwrap_or_default(),
            guidelines: get("guidelines"),
        });
    }
    Ok(Entry {
        id: get("id").unwrap_or_default(),
        file: get("file"),
        title: get("title").unwrap_or_default(),
        tags: get("tags")
            .map(|tags| {
                tags.split(xsd_space)
                    .filter(|tag| !tag.is_empty())
                    .map(str::to_owned)
                    .collect()
            })
            .unwrap_or_default(),
        license: get("license"),
        attribution: get("attribution"),
        color: if kind == Kind::Badges {
            get("color")
        } else {
            None
        },
        mark,
    })
}

// ------------------------------------------------------------------------ the XSD

/// The XSD of a manifest of the format 1.0, the text of
/// `packages/contracts/asset-manifest-1.0.xsd`, written from the definition the reader of the
/// compiler checks a manifest against.
///
/// ```
/// let xsd = lcl::assets::manifest::xsd();
/// assert!(xsd.starts_with("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n"));
/// assert!(xsd.contains(r#"<xs:unique name="id">"#));
/// assert!(xsd.contains(r#"<xs:enumeration value="CC0-1.0"/>"#));
/// ```
#[must_use]
pub fn xsd() -> String {
    let mut out = String::new();
    out.push_str("<?xml version=\"1.0\" encoding=\"UTF-8\"?>\n");
    out.push_str(
        "<!-- The XSD of the manifest of an asset set, format 1.0 (decision record 45). It is generated\n     from crates/lcl/src/assets/manifest.rs by lcl::assets::manifest::xsd, so the reader of the\n     compiler and this file say the same; do not edit it. The test `xml` of the crate `lcl` fails\n     when the two differ, and writes the file again when the variable LCL_WRITE_SCHEMA is set.\n     What XSD 1.0 cannot say is checked by `make assets`, and docs/reference/asset-manifest.md\n     lists it. -->\n",
    );
    let _ = writeln!(
        out,
        "<xs:schema xmlns:xs=\"http://www.w3.org/2001/XMLSchema\"\n           xmlns:m=\"{NAMESPACE}\"\n           targetNamespace=\"{NAMESPACE}\"\n           elementFormDefault=\"qualified\"\n           version=\"1.0\">\n"
    );
    out.push_str("  <xs:element name=\"manifest\" type=\"m:Manifest\">\n");
    documentation(&mut out, 4, ROOT.about);
    out.push_str("    <xs:unique name=\"id\">\n");
    documentation(&mut out, 6, "Every entry has an id of its own in the set.");
    out.push_str("      <xs:selector xpath=\"m:asset|m:badge|m:logo\"/>\n      <xs:field xpath=\"@id\"/>\n    </xs:unique>\n");
    out.push_str("    <xs:unique name=\"file\">\n");
    documentation(&mut out, 6, "Every file of the set has one entry.");
    out.push_str("      <xs:selector xpath=\"m:asset|m:logo\"/>\n      <xs:field xpath=\"@file\"/>\n    </xs:unique>\n");
    out.push_str("  </xs:element>\n");
    let mut forms = Vec::new();
    for definition in [&ROOT, &ASSET, &MARK, &BADGE, &LOGO] {
        let _ = writeln!(
            out,
            "\n  <xs:complexType name=\"{}\">",
            definition.type_name
        );
        documentation(&mut out, 4, definition.about);
        match definition.name {
            "manifest" => {
                out.push_str("    <xs:choice minOccurs=\"0\">\n");
                for entry in ENTRIES {
                    let _ = writeln!(
                        out,
                        "      <xs:element name=\"{}\" type=\"m:{}\" maxOccurs=\"unbounded\"/>",
                        entry.name, entry.type_name
                    );
                }
                out.push_str("    </xs:choice>\n");
            }
            "asset" => out.push_str(
                "    <xs:sequence>\n      <xs:element name=\"mark\" type=\"m:Mark\" minOccurs=\"0\"/>\n    </xs:sequence>\n",
            ),
            _ => {}
        }
        for attribute in definition.attributes {
            let use_ = if attribute.required {
                " use=\"required\""
            } else {
                ""
            };
            let _ = writeln!(
                out,
                "    <xs:attribute name=\"{}\" type=\"m:{}\"{use_}>",
                attribute.name,
                attribute.form.type_name()
            );
            documentation(&mut out, 6, attribute.about);
            out.push_str("    </xs:attribute>\n");
            if !forms.contains(&attribute.form) {
                forms.push(attribute.form);
            }
        }
        out.push_str("  </xs:complexType>\n");
    }
    forms.sort_by_key(|form| form.type_name());
    for form in forms {
        let _ = writeln!(out, "\n  <xs:simpleType name=\"{}\">", form.type_name());
        documentation(&mut out, 4, &format!("{}.", capitalized(form.words())));
        let _ = writeln!(out, "    {}", form.restriction());
        out.push_str("  </xs:simpleType>\n");
    }
    out.push_str(
        "\n  <xs:simpleType name=\"Tag\">\n    <xs:annotation>\n      <xs:documentation>A tag: lowercase words and digits joined by `-`.</xs:documentation>\n    </xs:annotation>\n    <xs:restriction base=\"xs:string\">\n      <xs:pattern value=\"[a-z0-9]+(-[a-z0-9]+)*\"/>\n    </xs:restriction>\n  </xs:simpleType>\n",
    );
    out.push_str("</xs:schema>\n");
    out
}

fn documentation(out: &mut String, indent: usize, text: &str) {
    let pad = " ".repeat(indent);
    let escaped = text
        .replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;");
    let _ = writeln!(
        out,
        "{pad}<xs:annotation>\n{pad}  <xs:documentation>{escaped}</xs:documentation>\n{pad}</xs:annotation>"
    );
}

fn capitalized(text: &str) -> String {
    let mut chars = text.chars();
    chars.next().map_or_else(String::new, |first| {
        first.to_uppercase().collect::<String>() + chars.as_str()
    })
}

#[cfg(test)]
mod tests;
