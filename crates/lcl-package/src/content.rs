//! What a name and a file of a bundle may be: the grammar of a path, the kinds of file, and
//! what each kind may hold (design 21, decisions 4 and 5).

/// The deepest a path of a bundle may go, in folders and file.
pub const MAX_DEPTH: usize = 8;
/// The longest part of a path, in bytes.
pub const MAX_PART: usize = 100;
/// The longest path, in bytes, which leaves room under the 260 characters of a Windows path
/// for the folder a bundle is unpacked into.
pub const MAX_PATH: usize = 240;
/// The most pixels a PNG may declare, so that a small file cannot ask a viewer for gigabytes.
pub const MAX_PIXELS: u64 = 40_000_000;
/// The most elements, and the deepest nesting, of an SVG: the limits of the animation
/// engine's reader.
pub const MAX_SVG_ELEMENTS: usize = 10_000;
/// See [`MAX_SVG_ELEMENTS`].
pub const MAX_SVG_DEPTH: usize = 64;

/// The names Windows keeps for devices, which no part of a path may take, with any
/// extension.
const RESERVED: &[&str] = &[
    "con", "prn", "aux", "nul", "com1", "com2", "com3", "com4", "com5", "com6", "com7", "com8",
    "com9", "lpt1", "lpt2", "lpt3", "lpt4", "lpt5", "lpt6", "lpt7", "lpt8", "lpt9",
];

/// Why a path is refused, or None when every part is a name of letters, digits, `.`, `_`
/// and `-` that starts with no `.` and ends with no `.`, joined by `/`, within the limits.
///
/// An allowlist refuses in one rule what operating systems read in different ways: `..`, a
/// leading `/`, `\`, a drive letter, `:`, a control character, a space at the end, and any
/// letter outside ASCII, whose forms Unicode normalizes differently on each system.
///
/// ```
/// use lcl_package::content::refused_path;
///
/// assert_eq!(refused_path("diagrams/payment.mmd"), None);
/// assert!(refused_path("../outside.png").is_some());
/// assert!(refused_path("diagrams\\payment.mmd").is_some());
/// assert!(refused_path("con.png").is_some());
/// ```
#[must_use]
pub fn refused_path(path: &str) -> Option<String> {
    if path.len() > MAX_PATH {
        return Some(format!(
            "it has {} bytes, more than the {MAX_PATH} a path may have",
            path.len()
        ));
    }
    let parts: Vec<&str> = path.split('/').collect();
    if parts.len() > MAX_DEPTH {
        return Some(format!(
            "it is {} levels deep, more than the {MAX_DEPTH} a path may go",
            parts.len()
        ));
    }
    for part in parts {
        if part.is_empty() {
            return Some("it has an empty part: a leading or doubled `/`, or a folder".to_owned());
        }
        if part.len() > MAX_PART {
            return Some(format!("its part `{part}` is longer than {MAX_PART} bytes"));
        }
        if let Some(bad) = part
            .chars()
            .find(|&c| !(c.is_ascii_alphanumeric() || matches!(c, '.' | '_' | '-')))
        {
            return Some(format!(
                "it holds {bad:?}; a path holds only ASCII letters, digits, `.`, `_`, `-` and `/`"
            ));
        }
        if part.starts_with('.') || part.ends_with('.') {
            return Some(format!("its part `{part}` starts or ends with `.`"));
        }
        let stem = part.split('.').next().unwrap_or(part).to_ascii_lowercase();
        if RESERVED.contains(&stem.as_str()) {
            return Some(format!(
                "its part `{part}` is a name Windows keeps for a device"
            ));
        }
    }
    None
}

/// The kinds of file a bundle may hold, by the end of their name.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    /// The manifest, `manifest.yaml`.
    Manifest,
    /// The document, `document.lcl.xml` in XML or `document.lcl` in YAML.
    Document,
    /// A library of the author's own: `library.lcl.xml` or `library.lcl` in the bundle of a
    /// library, or `libraries/<owner>/<name>/library.lcl.xml` or `library.lcl` beside the
    /// document of a story (decision record 31).
    Library,
    /// A generated layer, `generated/<repository>.lcl.xml` or `.lcl` beside the document of a
    /// story (decision record 34).
    Layer,
    /// A Mermaid source, `.mmd`.
    Mermaid,
    /// A Draw.io drawing, `.drawio`, saved uncompressed (design 30).
    Drawio,
    /// An Excalidraw drawing, `.excalidraw` (design 30).
    Excalidraw,
    /// A BPMN 2.0 diagram, `.bpmn`, `.bpmn2` or `.bpmn20.xml` (design 30).
    Bpmn,
    /// An SVG image, `.svg`.
    Svg,
    /// A PNG image, `.png`.
    Png,
}

impl Kind {
    /// The kind of a path, or None when a bundle does not hold such a file.
    #[must_use]
    pub fn of(path: &str) -> Option<Self> {
        if path == crate::MANIFEST {
            return Some(Self::Manifest);
        }
        if crate::DOCUMENTS.contains(&path) {
            return Some(Self::Document);
        }
        if lcl::library::FILES.contains(&path) {
            return Some(Self::Library);
        }
        if lcl::library::name_at(path).is_some_and(|name| {
            lcl::library::paths_of(&name)
                .iter()
                .any(|known| known == path)
        }) {
            return Some(Self::Library);
        }
        let layer = path
            .strip_prefix(lcl::layers::FOLDER)
            .and_then(|rest| rest.strip_prefix('/'))
            .and_then(|file| {
                lcl::Syntax::ALL
                    .into_iter()
                    .find_map(|syntax| syntax.stem(file))
            });
        if layer.is_some_and(|repository| {
            !repository.contains('/')
                && lcl::layers::paths_of(repository)
                    .iter()
                    .any(|known| known == path)
        }) {
            return Some(Self::Layer);
        }
        if path.ends_with(".bpmn20.xml") {
            return Some(Self::Bpmn);
        }
        match path.rsplit_once('.').map(|(_, end)| end) {
            Some("mmd") => Some(Self::Mermaid),
            Some("drawio") => Some(Self::Drawio),
            Some("excalidraw") => Some(Self::Excalidraw),
            Some("bpmn" | "bpmn2") => Some(Self::Bpmn),
            Some("svg") => Some(Self::Svg),
            Some("png") => Some(Self::Png),
            _ => None,
        }
    }

    /// The largest file of this kind, in bytes.
    #[must_use]
    pub fn largest(self) -> usize {
        match self {
            Self::Document | Self::Layer => lcl::syntax::MAX_FILE_BYTES,
            Self::Library => lcl::library::MAX_BYTES,
            Self::Manifest | Self::Mermaid | Self::Svg => 1024 * 1024,
            Self::Drawio | Self::Bpmn => 8 * 1024 * 1024,
            Self::Excalidraw | Self::Png => 16 * 1024 * 1024,
        }
    }
}

/// Why the content of a file is refused for its kind, or None.
pub(crate) fn refused_content(kind: Kind, bytes: &[u8]) -> Option<(&'static str, String)> {
    match kind {
        // The compiler reports a document that is not UTF-8 with `LCL-P015`, where it is.
        Kind::Document => None,
        Kind::Manifest
        | Kind::Mermaid
        | Kind::Drawio
        | Kind::Excalidraw
        | Kind::Bpmn
        | Kind::Library
        | Kind::Layer => text(bytes).err().map(|problem| ("LCL-R027", problem)),
        Kind::Png => png(bytes).err().map(|problem| ("LCL-R027", problem)),
        Kind::Svg => match text(bytes) {
            Err(problem) => Some(("LCL-R027", problem)),
            Ok(text) => svg(text).err().map(|problem| ("LCL-R028", problem)),
        },
    }
}

fn text(bytes: &[u8]) -> Result<&str, String> {
    let text = std::str::from_utf8(bytes).map_err(|_| "it is not text in UTF-8".to_owned())?;
    if text.contains('\0') {
        return Err("it holds a NUL character".to_owned());
    }
    Ok(text)
}

/// A PNG: its signature, then a header chunk whose size stays under [`MAX_PIXELS`].
fn png(bytes: &[u8]) -> Result<(), String> {
    const SIGNATURE: &[u8] = b"\x89PNG\r\n\x1a\n";
    if !bytes.starts_with(SIGNATURE) {
        return Err("its bytes are not those of a PNG".to_owned());
    }
    let header = bytes.get(8..24).ok_or("its PNG header is cut short")?;
    if header[0..8] != *b"\x00\x00\x00\x0dIHDR" {
        return Err("its first chunk is not the header of a PNG".to_owned());
    }
    let width = u64::from(u32::from_be_bytes([
        header[8], header[9], header[10], header[11],
    ]));
    let height = u64::from(u32::from_be_bytes([
        header[12], header[13], header[14], header[15],
    ]));
    if width == 0 || height == 0 {
        return Err("it declares an empty image".to_owned());
    }
    if width * height > MAX_PIXELS {
        return Err(format!(
            "it declares {width} by {height} pixels, more than the {MAX_PIXELS} an image may have"
        ));
    }
    Ok(())
}

/// The elements an SVG of a bundle may hold: shapes and text. Nothing that runs, links,
/// loads, animates or styles from elsewhere.
const ELEMENTS: &[&str] = &[
    "svg", "g", "path", "rect", "circle", "ellipse", "line", "polyline", "polygon", "text",
    "tspan", "title", "desc",
];

/// The attributes an SVG of a bundle may hold. No `on…` handler, no `href`, no `style`.
const ATTRIBUTES: &[&str] = &[
    "xmlns",
    "version",
    "id",
    "class",
    "viewBox",
    "preserveAspectRatio",
    "width",
    "height",
    "d",
    "x",
    "y",
    "dx",
    "dy",
    "x1",
    "y1",
    "x2",
    "y2",
    "cx",
    "cy",
    "r",
    "rx",
    "ry",
    "points",
    "transform",
    "fill",
    "fill-opacity",
    "fill-rule",
    "stroke",
    "stroke-width",
    "stroke-opacity",
    "stroke-linecap",
    "stroke-linejoin",
    "stroke-miterlimit",
    "stroke-dasharray",
    "stroke-dashoffset",
    "opacity",
    "vector-effect",
    "font-family",
    "font-size",
    "font-weight",
    "font-style",
    "text-anchor",
    "dominant-baseline",
    "letter-spacing",
];

/// The SVG check: an allowlist of elements and attributes, read by a small scanner that
/// refuses what it does not understand rather than skipping it. A document type, an entity,
/// a CDATA section, a processing instruction other than the XML declaration, an undeclared
/// entity reference, `url(` and `javascript:` in a value are refused by name.
fn svg(text: &str) -> Result<(), String> {
    let mut rest = text.trim_start_matches('\u{feff}').trim_start();
    // The declaration is `<?xml` and a space: `<?xml-stylesheet` is a processing instruction.
    if let Some(after) = rest
        .strip_prefix("<?xml")
        .filter(|after| after.starts_with(char::is_whitespace))
    {
        let end = after.find("?>").ok_or("its XML declaration does not end")?;
        let declaration = after[..end].to_ascii_lowercase();
        if let Some(at) = declaration.find("encoding") {
            let value = declaration[at..]
                .split(['"', '\''])
                .nth(1)
                .unwrap_or_default();
            if value != "utf-8" {
                return Err(format!(
                    "it declares the encoding `{value}`; an SVG of a bundle is UTF-8"
                ));
            }
        }
        rest = &after[end + 2..];
    }
    let mut open: Vec<&str> = Vec::new();
    let mut elements = 0usize;
    let mut roots = 0usize;
    loop {
        let Some(at) = rest.find('<') else {
            references(rest)?;
            if !rest.trim().is_empty() && open.is_empty() {
                return Err("it has text outside its root element".to_owned());
            }
            break;
        };
        let between = &rest[..at];
        references(between)?;
        if open.is_empty() && !between.trim().is_empty() {
            return Err("it has text outside its root element".to_owned());
        }
        rest = &rest[at..];
        if let Some(after) = rest.strip_prefix("<!--") {
            let end = after.find("-->").ok_or("a comment does not end")?;
            rest = &after[end + 3..];
        } else if rest.starts_with("<!") || rest.starts_with("<?") {
            let what = if rest.to_ascii_lowercase().starts_with("<!doctype") {
                "a document type"
            } else if rest.starts_with("<![CDATA[") {
                "a CDATA section"
            } else if rest.starts_with("<?") {
                "a processing instruction"
            } else {
                "a declaration"
            };
            return Err(format!("it holds {what}, which an SVG of a bundle may not"));
        } else if let Some(after) = rest.strip_prefix("</") {
            let end = after.find('>').ok_or("a closing tag does not end")?;
            let name = after[..end].trim();
            if open.pop() != Some(name) {
                return Err(format!(
                    "the closing tag `{name}` does not match the element it closes"
                ));
            }
            rest = &after[end + 1..];
        } else {
            let (name, closed, after) = tag(&rest[1..])?;
            if !ELEMENTS.contains(&name) {
                return Err(format!("it holds the element `{name}`"));
            }
            if open.is_empty() {
                roots += 1;
                if name != "svg" || roots > 1 {
                    return Err("its root is not one `svg` element".to_owned());
                }
            }
            elements += 1;
            if elements > MAX_SVG_ELEMENTS {
                return Err(format!("it holds more than {MAX_SVG_ELEMENTS} elements"));
            }
            if !closed {
                open.push(name);
                if open.len() > MAX_SVG_DEPTH {
                    return Err(format!(
                        "it nests elements deeper than {MAX_SVG_DEPTH} levels"
                    ));
                }
            }
            rest = after;
        }
    }
    if !open.is_empty() || roots == 0 {
        return Err("its elements do not close, or it has none".to_owned());
    }
    Ok(())
}

/// The name of an opening tag, whether it closes itself, and the text after it. Each
/// attribute is checked against the allowlist and its value against `url(` and
/// `javascript:`.
fn tag(text: &str) -> Result<(&str, bool, &str), String> {
    let name_end = text
        .find(|c: char| !(c.is_ascii_alphanumeric() || c == '-'))
        .unwrap_or(text.len());
    let name = &text[..name_end];
    if name.is_empty() || text[name_end..].starts_with(':') {
        return Err("it holds an element with no name, or of another namespace".to_owned());
    }
    let mut rest = &text[name_end..];
    loop {
        let trimmed = rest.trim_start();
        if let Some(after) = trimmed.strip_prefix("/>") {
            return Ok((name, true, after));
        }
        if let Some(after) = trimmed.strip_prefix('>') {
            return Ok((name, false, after));
        }
        if trimmed.len() == rest.len() {
            return Err(format!("the tag `{name}` is not well formed"));
        }
        let attribute_end = trimmed
            .find(|c: char| c == '=' || c.is_whitespace())
            .ok_or_else(|| format!("the tag `{name}` does not end"))?;
        let attribute = &trimmed[..attribute_end];
        if !ATTRIBUTES.contains(&attribute) {
            return Err(format!(
                "the element `{name}` has the attribute `{attribute}`, which an SVG of a bundle may not hold"
            ));
        }
        let after = trimmed[attribute_end..].trim_start();
        let after = after
            .strip_prefix('=')
            .ok_or_else(|| format!("the attribute `{attribute}` has no value"))?
            .trim_start();
        let quote = after
            .chars()
            .next()
            .filter(|&c| c == '"' || c == '\'')
            .ok_or_else(|| format!("the value of `{attribute}` is not quoted"))?;
        let value_end = after[1..]
            .find(quote)
            .ok_or_else(|| format!("the value of `{attribute}` does not end"))?;
        let value = &after[1..=value_end];
        let lower = value.to_ascii_lowercase();
        if value.contains('<') || lower.contains("url(") || lower.contains("javascript:") {
            return Err(format!(
                "the value of `{attribute}` reaches outside the image"
            ));
        }
        references(value)?;
        rest = &after[value_end + 2..];
    }
}

/// Refuse an entity reference other than the five of XML and a character reference.
fn references(text: &str) -> Result<(), String> {
    let mut rest = text;
    while let Some(at) = rest.find('&') {
        let after = &rest[at + 1..];
        let end = after.find(';').ok_or("an `&` starts no reference")?;
        let name = &after[..end];
        let known = matches!(name, "lt" | "gt" | "amp" | "quot" | "apos")
            || name
                .strip_prefix("#x")
                .is_some_and(|hex| !hex.is_empty() && hex.chars().all(|c| c.is_ascii_hexdigit()))
            || name.strip_prefix('#').is_some_and(|digits| {
                !digits.is_empty() && digits.chars().all(|c| c.is_ascii_digit())
            });
        if !known {
            return Err(format!(
                "it refers to the entity `{name}`, which an SVG of a bundle may not"
            ));
        }
        rest = &after[end + 1..];
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    const GOOD: &str = r#"<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 10 10">
  <!-- a comment -->
  <g fill="none"><rect x="1" y="1" width="8" height="8"/><text x="5" y="5">A &amp; B</text></g>
</svg>"#;

    #[test]
    fn an_svg_of_shapes_and_text_is_taken() {
        assert_eq!(svg(GOOD), Ok(()));
    }

    #[test]
    fn an_svg_that_runs_links_or_loads_is_refused() {
        for (bad, why) in [
            (r"<svg><script>alert(1)</script></svg>", "script"),
            (r"<svg><foreignObject/></svg>", "foreignObject"),
            (r#"<svg onload="alert(1)"/>"#, "onload"),
            (r#"<svg><a href="javascript:alert(1)"/></svg>"#, "`a`"),
            (
                r#"<svg><rect fill="url(http://x/)"/></svg>"#,
                "reaches outside",
            ),
            (r#"<svg><rect style="fill:red"/></svg>"#, "style"),
            (r#"<!DOCTYPE svg [<!ENTITY x "y">]><svg/>"#, "document type"),
            (
                r#"<?xml-stylesheet href="x.css"?><svg/>"#,
                "processing instruction",
            ),
            (r"<svg><text>&x;</text></svg>", "entity"),
            (r"<svg><![CDATA[x]]></svg>", "CDATA"),
            (r#"<svg xlink:href="x"/>"#, "xlink:href"),
            (r"<svg><svg:script/></svg>", "namespace"),
            (
                r#"<?xml version="1.0" encoding="UTF-16"?><svg/>"#,
                "encoding",
            ),
            (r"<svg><rect></svg>", "does not match"),
            (r"<g/>", "root"),
        ] {
            let problem = svg(bad).expect_err(bad);
            assert!(problem.contains(why), "{bad}: {problem}");
        }
    }

    #[test]
    fn a_png_is_known_by_its_header_and_its_size() {
        let header = |width: u32, height: u32| {
            let mut bytes = b"\x89PNG\r\n\x1a\n\x00\x00\x00\x0dIHDR".to_vec();
            bytes.extend_from_slice(&width.to_be_bytes());
            bytes.extend_from_slice(&height.to_be_bytes());
            bytes
        };
        assert_eq!(png(&header(640, 480)), Ok(()));
        assert!(
            png(&header(100_000, 100_000))
                .unwrap_err()
                .contains("pixels")
        );
        assert!(
            png(b"PK\x03\x04 a zip renamed")
                .unwrap_err()
                .contains("not those of a PNG")
        );
    }
}
