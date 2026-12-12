//! The asset sets, whose drawings a document places on a canvas (decision record 35).
//!
//! A set is a folder of `libraries/assets/` with a `manifest.yaml` and one SVG for each
//! asset. The official sets are compiled into the compiler, as the official libraries of
//! components are, so a document that imports one reads no file and gets the same answer on
//! the command line and in a browser. The compiler reads each drawing into paths of the
//! absolute commands `M`, `L`, `C` and `Z` in the coordinates of its `viewBox`, which the
//! plan carries and the renderer fits into the box of the appearance, so no markup of a file
//! ever reaches a page.
//!
//! ```
//! let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\n\
//!               imports:\n  - assets: lonely-chart/infrastructure\n    version: 0.1.0\n\
//!               views:\n  - id: v\n    kind: canvas\n    appearances:\n\
//!               \x20     - {id: box, asset: infrastructure.server, at: [0, 0]}\n";
//! let compilation = lcl::compile(source);
//! assert!(compilation.diagnostics.is_empty());
//! let plan = compilation.plan.expect("no error");
//! assert_eq!(plan.assets[0].id, "infrastructure.server");
//! assert!(plan.assets[0].drawing.paths[0].d.starts_with('M'));
//!
//! let set = lcl::assets::find("lonely-chart/infrastructure").expect("an official set");
//! assert_eq!(set.version(), "0.1.0");
//! assert!(set.assets().iter().any(|asset| asset.id == "server"));
//! ```

use std::fmt::Write as _;
use std::sync::OnceLock;

use schemars::JsonSchema;
use serde::Serialize;

use crate::syntax::{Node, parse};

/// The longest path data the compiler writes for one drawing, in bytes: a drawing of a set
/// is at most 16 KiB of SVG (`make assets`), so this bound is never reached by an official
/// one, and the renderer refuses more.
pub const MAX_PATH_BYTES: usize = 64 * 1024;

/// An official asset set: its name, its manifest and its files, by file name.
#[derive(Debug)]
pub struct Set {
    /// The name an import writes, such as `lonely-chart/infrastructure`.
    pub name: &'static str,
    /// The text of its `manifest.yaml`.
    pub manifest: &'static str,
    /// Its SVG files, each with its name in the folder.
    pub files: &'static [(&'static str, &'static str)],
}

/// One asset of a set, read from its manifest entry and its drawing.
#[derive(Clone, Debug, PartialEq)]
pub struct Asset {
    /// Its identifier in the set, such as `server`.
    pub id: String,
    /// What it shows, for a person who searches or cannot see it.
    pub title: String,
    /// The words it is found by.
    pub tags: Vec<String>,
    /// Its license: its own, otherwise the set's.
    pub license: String,
    /// The text a story that shows it must show, for an asset under CC BY 4.0.
    pub attribution: Option<String>,
    /// For the mark of a product, who owns it and the color it is drawn in; `None` for a
    /// drawing that takes the theme's color.
    pub mark: Option<Mark>,
    /// The drawing.
    pub drawing: Drawing,
}

/// The mark of a product, a trademark of its owner, which is drawn as its owner draws it: in
/// the owner's color, never in the theme's (decision record 38).
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Mark {
    /// The company or foundation that owns the mark, such as `The Apache Software Foundation`.
    pub owner: String,
    /// The color the mark is drawn in: `#` and six uppercase hexadecimal digits.
    pub color: String,
    /// The address of the owner's rules for the mark, when it publishes them.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub guidelines: Option<String>,
}

/// A drawing read from an SVG: its frame and its paths.
#[derive(Clone, Debug, PartialEq, Serialize, JsonSchema)]
pub struct Drawing {
    /// The `viewBox` of the file: `[x, y, width, height]`.
    pub view_box: [f64; 4],
    /// The width of its strokes in the file, which keeps them that wide at any size.
    pub stroke_width: f64,
    /// Its paths, in the order of the file.
    pub paths: Vec<AssetPath>,
}

/// One path of a drawing, in the coordinates of its `viewBox`.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
pub struct AssetPath {
    /// The path data, in the absolute commands `M`, `L`, `C` and `Z` only.
    pub d: String,
    /// True when the path is filled with the color of the drawing.
    pub filled: bool,
    /// True when the path is stroked with the color of the drawing.
    pub stroked: bool,
}

impl Set {
    /// The version of the set, from its manifest.
    ///
    /// # Panics
    ///
    /// Never for an official set: a test reads every manifest.
    #[must_use]
    pub fn version(&self) -> String {
        field(&parse(self.manifest).root, "version").expect("a manifest has a version")
    }

    /// Its assets in the order of the manifest, each with its drawing read.
    ///
    /// # Panics
    ///
    /// Never for an official set: a test reads every asset of every set.
    #[must_use]
    pub fn assets(&self) -> &'static [Asset] {
        let index = OFFICIAL
            .iter()
            .position(|set| set.name == self.name)
            .expect("an official set");
        &read()[index]
    }

    /// The asset of this identifier, if the set holds one.
    #[must_use]
    pub fn asset(&self, id: &str) -> Option<&'static Asset> {
        self.assets().iter().find(|asset| asset.id == id)
    }

    fn read_all(&self) -> Result<Vec<Asset>, String> {
        let tree = parse(self.manifest);
        let license = field(&tree.root, "license").ok_or("the manifest has no license")?;
        let mut assets = Vec::new();
        for entry in tree
            .root
            .get("assets")
            .and_then(Node::items)
            .unwrap_or_default()
        {
            let id = field(entry, "id").ok_or("an entry has no id")?;
            let file = field(entry, "file").ok_or_else(|| format!("`{id}` has no file"))?;
            let text = self
                .files
                .iter()
                .find(|(name, _)| *name == file)
                .map(|(_, text)| *text)
                .ok_or_else(|| format!("`{id}`: the file `{file}` is not compiled in"))?;
            let drawing = drawing(text).map_err(|reason| format!("`{id}`: {reason}"))?;
            let mark = if field(entry, "trademark").as_deref() == Some("true") {
                Some(Mark {
                    owner: field(entry, "owner")
                        .ok_or_else(|| format!("the mark `{id}` has no owner"))?,
                    color: field(entry, "color")
                        .ok_or_else(|| format!("the mark `{id}` has no color"))?,
                    guidelines: field(entry, "guidelines"),
                })
            } else {
                None
            };
            assets.push(Asset {
                title: field(entry, "title").ok_or_else(|| format!("`{id}` has no title"))?,
                tags: entry
                    .get("tags")
                    .and_then(Node::items)
                    .unwrap_or_default()
                    .iter()
                    .filter_map(|tag| Some(tag.scalar()?.value.clone()))
                    .collect(),
                license: field(entry, "license").unwrap_or_else(|| license.clone()),
                attribution: field(entry, "attribution"),
                mark,
                drawing,
                id,
            });
        }
        Ok(assets)
    }
}

fn field(node: &Node, key: &str) -> Option<String> {
    Some(node.get(key)?.scalar()?.value.clone())
}

fn read() -> &'static [Vec<Asset>] {
    static READ: OnceLock<Vec<Vec<Asset>>> = OnceLock::new();
    READ.get_or_init(|| {
        OFFICIAL
            .iter()
            .map(|set| {
                set.read_all()
                    .unwrap_or_else(|reason| panic!("the asset set {}: {reason}", set.name))
            })
            .collect()
    })
}

/// Check every official set: each manifest entry has its file and each file reads into a
/// drawing. A test of the crate runs it; it is public so the command line can too.
///
/// # Errors
///
/// The name of the set and what is wrong, for the first problem met.
pub fn check_official() -> Result<(), String> {
    for set in OFFICIAL {
        set.read_all()
            .map_err(|reason| format!("{}: {reason}", set.name))?;
    }
    Ok(())
}

/// The official asset sets, by name.
pub static OFFICIAL: &[Set] = &[
    Set {
        name: "lonely-chart/annotations",
        manifest: include_str!("../../../libraries/assets/annotations/manifest.yaml"),
        files: &[
            (
                "arrow-curved.svg",
                include_str!("../../../libraries/assets/annotations/arrow-curved.svg"),
            ),
            (
                "brace.svg",
                include_str!("../../../libraries/assets/annotations/brace.svg"),
            ),
            (
                "bracket.svg",
                include_str!("../../../libraries/assets/annotations/bracket.svg"),
            ),
            (
                "callout-rounded.svg",
                include_str!("../../../libraries/assets/annotations/callout-rounded.svg"),
            ),
            (
                "callout-square.svg",
                include_str!("../../../libraries/assets/annotations/callout-square.svg"),
            ),
            (
                "check.svg",
                include_str!("../../../libraries/assets/annotations/check.svg"),
            ),
            (
                "cross.svg",
                include_str!("../../../libraries/assets/annotations/cross.svg"),
            ),
            (
                "ring.svg",
                include_str!("../../../libraries/assets/annotations/ring.svg"),
            ),
            (
                "underline.svg",
                include_str!("../../../libraries/assets/annotations/underline.svg"),
            ),
        ],
    },
    Set {
        name: "lonely-chart/infrastructure",
        manifest: include_str!("../../../libraries/assets/infrastructure/manifest.yaml"),
        files: &[
            (
                "cable.svg",
                include_str!("../../../libraries/assets/infrastructure/cable.svg"),
            ),
            (
                "cloud.svg",
                include_str!("../../../libraries/assets/infrastructure/cloud.svg"),
            ),
            (
                "computer.svg",
                include_str!("../../../libraries/assets/infrastructure/computer.svg"),
            ),
            (
                "container.svg",
                include_str!("../../../libraries/assets/infrastructure/container.svg"),
            ),
            (
                "lock.svg",
                include_str!("../../../libraries/assets/infrastructure/lock.svg"),
            ),
            (
                "queue.svg",
                include_str!("../../../libraries/assets/infrastructure/queue.svg"),
            ),
            (
                "server.svg",
                include_str!("../../../libraries/assets/infrastructure/server.svg"),
            ),
            (
                "user.svg",
                include_str!("../../../libraries/assets/infrastructure/user.svg"),
            ),
        ],
    },
    Set {
        name: "lonely-chart/messaging",
        manifest: include_str!("../../../libraries/assets/messaging/manifest.yaml"),
        files: &[
            (
                "consumer.svg",
                include_str!("../../../libraries/assets/messaging/consumer.svg"),
            ),
            (
                "event.svg",
                include_str!("../../../libraries/assets/messaging/event.svg"),
            ),
            (
                "kafka.svg",
                include_str!("../../../libraries/assets/messaging/kafka.svg"),
            ),
            (
                "partition.svg",
                include_str!("../../../libraries/assets/messaging/partition.svg"),
            ),
            (
                "producer.svg",
                include_str!("../../../libraries/assets/messaging/producer.svg"),
            ),
            (
                "queue.svg",
                include_str!("../../../libraries/assets/messaging/queue.svg"),
            ),
            (
                "stream.svg",
                include_str!("../../../libraries/assets/messaging/stream.svg"),
            ),
            (
                "topic.svg",
                include_str!("../../../libraries/assets/messaging/topic.svg"),
            ),
        ],
    },
    Set {
        name: "lonely-chart/shapes",
        manifest: include_str!("../../../libraries/assets/shapes/manifest.yaml"),
        files: &[
            (
                "arrow-left-right.svg",
                include_str!("../../../libraries/assets/shapes/arrow-left-right.svg"),
            ),
            (
                "arrow-right.svg",
                include_str!("../../../libraries/assets/shapes/arrow-right.svg"),
            ),
            (
                "cylinder.svg",
                include_str!("../../../libraries/assets/shapes/cylinder.svg"),
            ),
            (
                "diamond.svg",
                include_str!("../../../libraries/assets/shapes/diamond.svg"),
            ),
            (
                "ellipse.svg",
                include_str!("../../../libraries/assets/shapes/ellipse.svg"),
            ),
            (
                "hexagon.svg",
                include_str!("../../../libraries/assets/shapes/hexagon.svg"),
            ),
            (
                "page.svg",
                include_str!("../../../libraries/assets/shapes/page.svg"),
            ),
            (
                "parallelogram.svg",
                include_str!("../../../libraries/assets/shapes/parallelogram.svg"),
            ),
            (
                "rectangle.svg",
                include_str!("../../../libraries/assets/shapes/rectangle.svg"),
            ),
            (
                "rounded-rectangle.svg",
                include_str!("../../../libraries/assets/shapes/rounded-rectangle.svg"),
            ),
            (
                "triangle.svg",
                include_str!("../../../libraries/assets/shapes/triangle.svg"),
            ),
        ],
    },
];

/// The official asset set of this name, if there is one.
#[must_use]
pub fn find(name: &str) -> Option<&'static Set> {
    OFFICIAL.iter().find(|set| set.name == name)
}

/// An asset set a document imports: the set's name, the alias its assets are written after,
/// and the version the document asks for.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Imported {
    /// The name of the set, such as `lonely-chart/shapes`.
    pub name: String,
    /// The alias: the import's `as`, otherwise the part of the name after the last `/`.
    pub alias: String,
    /// The version written in the import, if any.
    pub version: Option<String>,
}

/// The asset sets a document imports, in the order written, whether the compiler holds them or
/// not; nothing when the text has no list `imports`. A studio reads it to write an asset under
/// the alias the document already uses, and to add an import only for a set not imported yet.
///
/// ```
/// let source = "lcl: 1.0\nimports:\n  - {library: lonely-chart/networking, version: 0.1.0}\n\
///               \x20 - {assets: lonely-chart/shapes, version: 0.1.0, as: forms}\n";
/// let imported = lcl::assets::imported(source);
/// assert_eq!(imported.len(), 1);
/// assert_eq!(imported[0].name, "lonely-chart/shapes");
/// assert_eq!(imported[0].alias, "forms");
/// assert_eq!(imported[0].version.as_deref(), Some("0.1.0"));
/// ```
#[must_use]
pub fn imported(source: &str) -> Vec<Imported> {
    let tree = parse(source);
    tree.root
        .get("imports")
        .and_then(Node::items)
        .unwrap_or_default()
        .iter()
        .filter(|import| import.get("library").is_none())
        .filter_map(|import| {
            let name = import.get("assets")?.scalar()?.value.clone();
            let alias = crate::library::alias(import, &name).to_owned();
            let version = import
                .get("version")
                .and_then(Node::scalar)
                .map(|version| version.value.clone());
            Some(Imported {
                name,
                alias,
                version,
            })
        })
        .collect()
}

// ------------------------------------------------------------------ reading a drawing

/// Read the SVG of an asset into a drawing. The files of a set hold only shapes, checked by
/// `make assets`; this reader knows the elements `svg`, `g`, `path`, `rect`, `circle`,
/// `ellipse`, `line`, `polyline` and `polygon`, and refuses any other rather than skipping
/// it.
///
/// # Errors
///
/// What it could not read.
///
/// ```
/// let svg = r#"<svg viewBox="0 0 10 10" fill="none" stroke="currentColor" stroke-width="2">
///   <rect x="1" y="1" width="8" height="8"/></svg>"#;
/// let drawing = lcl::assets::drawing(svg).unwrap();
/// assert_eq!(drawing.view_box, [0.0, 0.0, 10.0, 10.0]);
/// assert_eq!(drawing.paths[0].d, "M1 1 L9 1 L9 9 L1 9 Z");
/// assert!(!drawing.paths[0].filled);
/// ```
#[allow(clippy::too_many_lines)]
pub fn drawing(svg: &str) -> Result<Drawing, String> {
    let mut view_box = None;
    let mut stroke_width = 1.0;
    let mut paths = Vec::new();
    // The fill and the stroke each open element passes on: `svg` and `g`.
    let mut inherited: Vec<(bool, bool)> = Vec::new();
    let mut rest = svg;
    while let Some(start) = rest.find('<') {
        rest = &rest[start + 1..];
        let end = rest.find('>').ok_or("a tag does not end")?;
        let tag = &rest[..end];
        rest = &rest[end + 1..];
        if let Some(closing) = tag.strip_prefix('/') {
            if matches!(closing.trim(), "svg" | "g") {
                inherited.pop();
            }
            continue;
        }
        if tag.starts_with('?') || tag.starts_with('!') {
            if tag.starts_with("?xml ") {
                continue;
            }
            return Err("it holds a declaration other than the XML one".to_owned());
        }
        let closed = tag.ends_with('/');
        let tag = tag.trim_end_matches('/');
        let (name, attributes) = tag.split_once(char::is_whitespace).unwrap_or((tag, ""));
        let attributes = attributes_of(attributes)?;
        let get = |key: &str| {
            attributes
                .iter()
                .find(|(name, _)| *name == key)
                .map(|(_, value)| value.as_str())
        };
        let (fill, stroke) = inherited.last().copied().unwrap_or((true, false));
        let fill = get("fill").map_or(fill, |value| value != "none");
        let stroke = get("stroke").map_or(stroke, |value| value != "none");
        for (key, value) in &attributes {
            if matches!(*key, "fill" | "stroke")
                && !matches!(value.as_str(), "none" | "currentColor")
            {
                return Err(format!(
                    "its `{key}` is `{value}`, and a drawing of a set takes its color from the theme"
                ));
            }
        }
        let number = |key: &str| -> Result<f64, String> {
            get(key).map_or(Ok(0.0), |value| {
                value
                    .trim()
                    .parse::<f64>()
                    .map_err(|_| format!("`{key}` is not a number"))
            })
        };
        let d = match name {
            "svg" => {
                let numbers = numbers(get("viewBox").ok_or("it has no viewBox")?)?;
                let [x, y, width, height] = numbers[..] else {
                    return Err("its viewBox is not four numbers".to_owned());
                };
                if width <= 0.0 || height <= 0.0 {
                    return Err("its viewBox is empty".to_owned());
                }
                view_box = Some([x, y, width, height]);
                if let Some(width) = get("stroke-width") {
                    stroke_width = width
                        .trim()
                        .parse()
                        .map_err(|_| "its stroke-width is not a number")?;
                }
                if !closed {
                    inherited.push((fill, stroke));
                }
                continue;
            }
            "g" => {
                if get("transform").is_some() {
                    return Err("a group has a transform".to_owned());
                }
                if !closed {
                    inherited.push((fill, stroke));
                }
                continue;
            }
            "title" | "desc" => {
                // Their text is skipped up to their end.
                let close = format!("</{name}>");
                let at = rest.find(&close).ok_or("a title does not end")?;
                rest = &rest[at + close.len()..];
                continue;
            }
            "path" => flatten(get("d").ok_or("a path has no d")?)?,
            "rect" => rect(
                number("x")?,
                number("y")?,
                number("width")?,
                number("height")?,
                if get("rx").or(get("ry")).is_some() {
                    Some((number("rx")?, number("ry")?))
                } else {
                    None
                },
            ),
            "circle" => ellipse(number("cx")?, number("cy")?, number("r")?, number("r")?),
            "ellipse" => ellipse(
                number("cx")?,
                number("cy")?,
                number("rx")?,
                get("ry").map_or_else(|| number("rx"), |_| number("ry"))?,
            ),
            "line" => format!(
                "M{} {} L{} {}",
                num(number("x1")?),
                num(number("y1")?),
                num(number("x2")?),
                num(number("y2")?)
            ),
            "polyline" | "polygon" => {
                let points = numbers(get("points").ok_or("a polyline has no points")?)?;
                if points.len() < 4 || points.len() % 2 != 0 {
                    return Err("its points are not pairs".to_owned());
                }
                let mut d = String::new();
                for (index, pair) in points.chunks(2).enumerate() {
                    d.push_str(if index == 0 { "M" } else { " L" });
                    let _ = write!(d, "{} {}", num(pair[0]), num(pair[1]));
                }
                if name == "polygon" {
                    d.push_str(" Z");
                }
                d
            }
            other => {
                return Err(format!(
                    "it holds the element `{other}`, which a drawing of a set may not"
                ));
            }
        };
        if get("transform").is_some() {
            return Err(format!("a `{name}` has a transform"));
        }
        paths.push(AssetPath {
            d,
            filled: fill,
            stroked: stroke,
        });
    }
    let view_box = view_box.ok_or("it is not an SVG")?;
    if paths.iter().map(|path| path.d.len()).sum::<usize>() > MAX_PATH_BYTES {
        return Err("its paths are longer than a drawing may be".to_owned());
    }
    Ok(Drawing {
        view_box,
        stroke_width,
        paths,
    })
}

fn attributes_of(text: &str) -> Result<Vec<(&str, String)>, String> {
    let mut attributes = Vec::new();
    let mut rest = text.trim();
    while !rest.is_empty() {
        let equals = rest.find('=').ok_or("an attribute has no value")?;
        let name = rest[..equals].trim();
        let after = rest[equals + 1..].trim_start();
        let quote = after
            .chars()
            .next()
            .filter(|c| *c == '"' || *c == '\'')
            .ok_or("a value is not quoted")?;
        let end = after[1..].find(quote).ok_or("a value does not end")?;
        let value = &after[1..=end];
        if value.contains('&') || value.contains("url(") {
            return Err("a value holds a reference".to_owned());
        }
        attributes.push((name, value.to_owned()));
        rest = after[end + 2..].trim_start();
    }
    Ok(attributes)
}

fn numbers(text: &str) -> Result<Vec<f64>, String> {
    text.split([' ', ',', '\n', '\t'])
        .filter(|part| !part.is_empty())
        .map(|part| {
            part.parse()
                .map_err(|_| format!("`{part}` is not a number"))
        })
        .collect()
}

/// A number as the plan writes it: at most two decimals, no trailing zero.
fn num(value: f64) -> String {
    let rounded = (value * 100.0).round() / 100.0;
    // Never `-0`.
    let rounded = if rounded.abs() < f64::EPSILON {
        0.0
    } else {
        rounded
    };
    let mut text = format!("{rounded:.2}");
    while text.ends_with('0') {
        text.pop();
    }
    if text.ends_with('.') {
        text.pop();
    }
    text
}

fn rect(x: f64, y: f64, width: f64, height: f64, round: Option<(f64, f64)>) -> String {
    let Some((rx, ry)) = round.map(|(rx, ry)| {
        let (rx, ry) = match (rx > 0.0, ry > 0.0) {
            (true, false) => (rx, rx),
            (false, true) => (ry, ry),
            _ => (rx, ry),
        };
        (rx.min(width / 2.0), ry.min(height / 2.0))
    }) else {
        return format!(
            "M{} {} L{} {} L{} {} L{} {} Z",
            num(x),
            num(y),
            num(x + width),
            num(y),
            num(x + width),
            num(y + height),
            num(x),
            num(y + height)
        );
    };
    let arc = |d: &mut String, x1: f64, y1: f64, x2: f64, y2: f64| {
        arc_to_curves(d, (x1, y1), rx, ry, 0.0, false, true, (x2, y2));
    };
    let mut d = format!("M{} {}", num(x + rx), num(y));
    let _ = write!(d, " L{} {}", num(x + width - rx), num(y));
    arc(&mut d, x + width - rx, y, x + width, y + ry);
    let _ = write!(d, " L{} {}", num(x + width), num(y + height - ry));
    arc(
        &mut d,
        x + width,
        y + height - ry,
        x + width - rx,
        y + height,
    );
    let _ = write!(d, " L{} {}", num(x + rx), num(y + height));
    arc(&mut d, x + rx, y + height, x, y + height - ry);
    let _ = write!(d, " L{} {}", num(x), num(y + ry));
    arc(&mut d, x, y + ry, x + rx, y);
    d.push_str(" Z");
    d
}

fn ellipse(cx: f64, cy: f64, rx: f64, ry: f64) -> String {
    let mut d = format!("M{} {}", num(cx + rx), num(cy));
    arc_to_curves(
        &mut d,
        (cx + rx, cy),
        rx,
        ry,
        0.0,
        false,
        true,
        (cx - rx, cy),
    );
    arc_to_curves(
        &mut d,
        (cx - rx, cy),
        rx,
        ry,
        0.0,
        false,
        true,
        (cx + rx, cy),
    );
    d.push_str(" Z");
    d
}

/// Turn SVG path data into the absolute commands `M`, `L`, `C` and `Z`: relative commands
/// become absolute, `H` and `V` lines, `S`, `Q` and `T` cubic curves, and an arc `A` the
/// cubic curves that follow it within a quarter turn each.
///
/// # Errors
///
/// A command it does not know, or data that ends in the middle of one.
///
/// ```
/// let d = lcl::assets::flatten("m10 10 h20 v20 H10 z").unwrap();
/// assert_eq!(d, "M10 10 L30 10 L30 30 L10 30 Z");
/// ```
#[allow(clippy::too_many_lines)]
pub fn flatten(data: &str) -> Result<String, String> {
    let tokens = tokens(data)?;
    let mut out = String::new();
    let mut at = 0;
    let mut command = ' ';
    let (mut x, mut y) = (0.0, 0.0);
    let (mut start_x, mut start_y) = (0.0, 0.0);
    // The second control point of the last curve, for `S` and `T`.
    let mut last_cubic: Option<(f64, f64)> = None;
    let mut last_quad: Option<(f64, f64)> = None;
    let push = |out: &mut String, text: String| {
        if !out.is_empty() {
            out.push(' ');
        }
        out.push_str(&text);
    };
    while at < tokens.len() {
        if let Token::Command(letter) = tokens[at] {
            command = letter;
            at += 1;
        } else if command == ' ' {
            return Err("the path data does not start with a command".to_owned());
        }
        let relative = command.is_ascii_lowercase();
        let mut take = |count: usize| -> Result<Vec<f64>, String> {
            let mut values = Vec::with_capacity(count);
            for _ in 0..count {
                match tokens.get(at) {
                    Some(Token::Number(value)) => values.push(*value),
                    _ => return Err("the path data ends in the middle of a command".to_owned()),
                }
                at += 1;
            }
            Ok(values)
        };
        let (dx, dy) = if relative { (x, y) } else { (0.0, 0.0) };
        let upper = command.to_ascii_uppercase();
        let mut cubic = None;
        let mut quad = None;
        match upper {
            'M' => {
                let v = take(2)?;
                (x, y) = (v[0] + dx, v[1] + dy);
                (start_x, start_y) = (x, y);
                push(&mut out, format!("M{} {}", num(x), num(y)));
                // Pairs after the first of a move are lines.
                command = if relative { 'l' } else { 'L' };
            }
            'L' => {
                let v = take(2)?;
                (x, y) = (v[0] + dx, v[1] + dy);
                push(&mut out, format!("L{} {}", num(x), num(y)));
            }
            'H' => {
                let v = take(1)?;
                x = v[0] + dx;
                push(&mut out, format!("L{} {}", num(x), num(y)));
            }
            'V' => {
                let v = take(1)?;
                y = v[0] + if relative { y } else { 0.0 };
                push(&mut out, format!("L{} {}", num(x), num(y)));
            }
            'C' | 'S' => {
                let (c1, rest) = if upper == 'C' {
                    let v = take(6)?;
                    (
                        (v[0] + dx, v[1] + dy),
                        [v[2] + dx, v[3] + dy, v[4] + dx, v[5] + dy],
                    )
                } else {
                    let v = take(4)?;
                    let c1 = last_cubic.map_or((x, y), |(cx, cy)| (2.0 * x - cx, 2.0 * y - cy));
                    (c1, [v[0] + dx, v[1] + dy, v[2] + dx, v[3] + dy])
                };
                push(&mut out, curve(c1, (rest[0], rest[1]), (rest[2], rest[3])));
                cubic = Some((rest[0], rest[1]));
                (x, y) = (rest[2], rest[3]);
            }
            'Q' | 'T' => {
                let (q, end) = if upper == 'Q' {
                    let v = take(4)?;
                    ((v[0] + dx, v[1] + dy), (v[2] + dx, v[3] + dy))
                } else {
                    let v = take(2)?;
                    let q = last_quad.map_or((x, y), |(qx, qy)| (2.0 * x - qx, 2.0 * y - qy));
                    (q, (v[0] + dx, v[1] + dy))
                };
                let c1 = (x + 2.0 / 3.0 * (q.0 - x), y + 2.0 / 3.0 * (q.1 - y));
                let c2 = (
                    end.0 + 2.0 / 3.0 * (q.0 - end.0),
                    end.1 + 2.0 / 3.0 * (q.1 - end.1),
                );
                push(&mut out, curve(c1, c2, end));
                quad = Some(q);
                (x, y) = end;
            }
            'A' => {
                let v = take(7)?;
                let end = (v[5] + dx, v[6] + dy);
                let mut d = String::new();
                arc_to_curves(
                    &mut d,
                    (x, y),
                    v[0],
                    v[1],
                    v[2],
                    v[3] != 0.0,
                    v[4] != 0.0,
                    end,
                );
                push(&mut out, d.trim_start().to_owned());
                (x, y) = end;
            }
            'Z' => {
                push(&mut out, "Z".to_owned());
                (x, y) = (start_x, start_y);
                command = ' ';
            }
            other => return Err(format!("the path data holds the command `{other}`")),
        }
        last_cubic = cubic;
        last_quad = quad;
    }
    Ok(out)
}

fn curve(c1: (f64, f64), c2: (f64, f64), end: (f64, f64)) -> String {
    format!(
        "C{} {} {} {} {} {}",
        num(c1.0),
        num(c1.1),
        num(c2.0),
        num(c2.1),
        num(end.0),
        num(end.1)
    )
}

#[derive(Clone, Copy)]
enum Token {
    Command(char),
    Number(f64),
}

fn tokens(data: &str) -> Result<Vec<Token>, String> {
    let bytes = data.as_bytes();
    let mut tokens = Vec::new();
    let mut at = 0;
    // The command the numbers belong to, and how many numbers it has read: the fourth and
    // fifth of each seven of an arc are flags of one digit, which a minified path writes
    // without a separator, as in `a1 1 0 011 1`.
    let mut command = b' ';
    let mut read = 0;
    while at < bytes.len() {
        let byte = bytes[at];
        if byte.is_ascii_whitespace() || byte == b',' {
            at += 1;
        } else if byte.is_ascii_alphabetic() && byte != b'e' && byte != b'E' {
            tokens.push(Token::Command(byte as char));
            command = byte;
            read = 0;
            at += 1;
        } else if matches!(command, b'a' | b'A') && matches!(read % 7, 3 | 4) {
            let flag = match byte {
                b'0' => 0.0,
                b'1' => 1.0,
                _ => {
                    return Err(format!(
                        "`{}` in the path data is not a flag of an arc",
                        byte as char
                    ));
                }
            };
            tokens.push(Token::Number(flag));
            read += 1;
            at += 1;
        } else {
            let start = at;
            if bytes[at] == b'-' || bytes[at] == b'+' {
                at += 1;
            }
            let mut dot = false;
            while at < bytes.len() && (bytes[at].is_ascii_digit() || (bytes[at] == b'.' && !dot)) {
                dot |= bytes[at] == b'.';
                at += 1;
            }
            if at < bytes.len() && (bytes[at] == b'e' || bytes[at] == b'E') {
                at += 1;
                if at < bytes.len() && (bytes[at] == b'-' || bytes[at] == b'+') {
                    at += 1;
                }
                while at < bytes.len() && bytes[at].is_ascii_digit() {
                    at += 1;
                }
            }
            let text = &data[start..at];
            let value = text.parse::<f64>().map_err(|_| {
                format!(
                    "`{}` in the path data is not a number",
                    &data[start..(start + 1).max(at)]
                )
            })?;
            tokens.push(Token::Number(value));
            read += 1;
        }
    }
    Ok(tokens)
}

/// Append to `d` the cubic curves of an elliptical arc from `from` to `to`, by the
/// conversion of the implementation notes of SVG 1.1 (appendix F.6), each curve at most a
/// quarter turn.
#[allow(clippy::too_many_arguments, clippy::many_single_char_names)]
fn arc_to_curves(
    d: &mut String,
    from: (f64, f64),
    rx: f64,
    ry: f64,
    rotation: f64,
    large: bool,
    sweep: bool,
    to: (f64, f64),
) {
    let (x1, y1) = from;
    let (x2, y2) = to;
    let (mut rx, mut ry) = (rx.abs(), ry.abs());
    if rx < f64::EPSILON
        || ry < f64::EPSILON
        || ((x1 - x2).abs() < f64::EPSILON && (y1 - y2).abs() < f64::EPSILON)
    {
        let _ = write!(d, " L{} {}", num(x2), num(y2));
        return;
    }
    let phi = rotation.to_radians();
    let (sin, cos) = phi.sin_cos();
    let hx = (x1 - x2) / 2.0;
    let hy = (y1 - y2) / 2.0;
    let x1p = cos * hx + sin * hy;
    let y1p = -sin * hx + cos * hy;
    let lambda = (x1p * x1p) / (rx * rx) + (y1p * y1p) / (ry * ry);
    if lambda > 1.0 {
        rx *= lambda.sqrt();
        ry *= lambda.sqrt();
    }
    let numerator = (rx * rx * ry * ry - rx * rx * y1p * y1p - ry * ry * x1p * x1p).max(0.0);
    let denominator = rx * rx * y1p * y1p + ry * ry * x1p * x1p;
    let mut factor = (numerator / denominator).sqrt();
    if large == sweep {
        factor = -factor;
    }
    let cxp = factor * rx * y1p / ry;
    let cyp = -factor * ry * x1p / rx;
    let cx = cos * cxp - sin * cyp + f64::midpoint(x1, x2);
    let cy = sin * cxp + cos * cyp + f64::midpoint(y1, y2);
    let angle = |ux: f64, uy: f64, vx: f64, vy: f64| {
        let orientation = if ux * vy - uy * vx < 0.0 { -1.0 } else { 1.0 };
        let dot = (ux * vx + uy * vy) / ((ux * ux + uy * uy).sqrt() * (vx * vx + vy * vy).sqrt());
        orientation * dot.clamp(-1.0, 1.0).acos()
    };
    let theta = angle(1.0, 0.0, (x1p - cxp) / rx, (y1p - cyp) / ry);
    let mut delta = angle(
        (x1p - cxp) / rx,
        (y1p - cyp) / ry,
        (-x1p - cxp) / rx,
        (-y1p - cyp) / ry,
    );
    let turn = std::f64::consts::TAU;
    if !sweep && delta > 0.0 {
        delta -= turn;
    } else if sweep && delta < 0.0 {
        delta += turn;
    }
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let pieces = (delta.abs() / (turn / 4.0) - 1e-9).ceil().max(1.0) as usize;
    #[allow(clippy::cast_precision_loss)]
    let step = delta / pieces as f64;
    let k = 4.0 / 3.0 * (step / 4.0).tan();
    let point = |t: f64| {
        let (s, c) = t.sin_cos();
        (
            cx + rx * c * cos - ry * s * sin,
            cy + rx * c * sin + ry * s * cos,
        )
    };
    let derivative = |t: f64| {
        let (s, c) = t.sin_cos();
        (-rx * s * cos - ry * c * sin, -rx * s * sin + ry * c * cos)
    };
    let mut t = theta;
    for index in 0..pieces {
        let next = t + step;
        let p0 = point(t);
        let d0 = derivative(t);
        let p1 = if index + 1 == pieces {
            (x2, y2)
        } else {
            point(next)
        };
        let d1 = derivative(next);
        d.push(' ');
        d.push_str(&curve(
            (p0.0 + k * d0.0, p0.1 + k * d0.1),
            (p1.0 - k * d1.0, p1.1 - k * d1.1),
            p1,
        ));
        t = next;
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn every_official_set_reads() {
        check_official().unwrap();
        assert_eq!(OFFICIAL.len(), 4);
    }

    #[test]
    fn the_compiled_files_are_the_files_of_the_folder() {
        let root = std::path::Path::new(env!("CARGO_MANIFEST_DIR")).join("../../libraries/assets");
        let mut on_disk = Vec::new();
        for folder in std::fs::read_dir(&root).unwrap() {
            let folder = folder.unwrap();
            if !folder.path().is_dir() {
                continue;
            }
            let set = folder.file_name().to_string_lossy().into_owned();
            for file in std::fs::read_dir(folder.path()).unwrap() {
                let name = file.unwrap().file_name().to_string_lossy().into_owned();
                if std::path::Path::new(&name)
                    .extension()
                    .is_some_and(|ext| ext == "svg")
                {
                    on_disk.push(format!("lonely-chart/{set}/{name}"));
                }
            }
        }
        on_disk.sort();
        let mut compiled: Vec<String> = OFFICIAL
            .iter()
            .flat_map(|set| {
                set.files
                    .iter()
                    .map(move |(name, _)| format!("{}/{name}", set.name))
            })
            .collect();
        compiled.sort();
        let missing: Vec<&String> = on_disk
            .iter()
            .filter(|file| !compiled.contains(file))
            .collect();
        let gone: Vec<&String> = compiled
            .iter()
            .filter(|file| !on_disk.contains(file))
            .collect();
        assert!(
            missing.is_empty() && gone.is_empty(),
            "the files of libraries/assets/ and lcl::assets::OFFICIAL differ: add {missing:?} to OFFICIAL in crates/lcl/src/assets.rs, and remove {gone:?}"
        );
    }

    #[test]
    fn the_flags_of_an_arc_are_read_without_a_separator() {
        // As Simple Icons and svgo write them: `0 01-.962-.962` is the flags 0 and 1, then
        // the end -0.962, -0.962.
        let compact = flatten("M10 10a.956.956 0 01-.962-.962").unwrap();
        let spaced = flatten("M10 10a0.956 0.956 0 0 1 -0.962 -0.962").unwrap();
        assert_eq!(compact, spaced);
        assert!(compact.ends_with("9.04 9.04"), "{compact}");
        assert!(flatten("M0 0a1 1 0 21 1").is_err());
    }

    #[test]
    fn an_arc_becomes_curves_that_end_where_it_ends() {
        let d = flatten("M0 10 A10 10 0 0 1 20 10").unwrap();
        assert_eq!(d.matches('C').count(), 2);
        assert!(d.ends_with("20 10"), "{d}");
        assert!(!d.contains('A'));
    }

    #[test]
    fn a_drawing_with_a_color_or_an_unknown_element_is_refused() {
        let colored = r#"<svg viewBox="0 0 1 1"><path d="M0 0 L1 1" stroke="red"/></svg>"#;
        assert!(
            drawing(colored)
                .unwrap_err()
                .contains("takes its color from the theme")
        );
        let image = r#"<svg viewBox="0 0 1 1"><image href="x.png"/></svg>"#;
        assert!(drawing(image).unwrap_err().contains("`image`"));
    }
}
