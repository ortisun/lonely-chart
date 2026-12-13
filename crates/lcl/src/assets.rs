//! The asset sets, whose drawings a document places on a canvas (decision record 35).
//!
//! A set is a folder of `libraries/assets/` with a manifest, `manifest.xml` (read by
//! [`manifest`], decision record 45), and one SVG for each asset. The compiler knows every official set by its name and version. On the command line
//! their drawings are compiled in, so a document that imports one reads no file. The
//! WebAssembly module carries none of them: the page that runs it gives it a set's drawings,
//! a [bundle] that [`provide`] reads, when a document imports the set, so a page
//! pays only for the sets its documents use (decision record 42). Either way the drawings
//! are the same, and so is the answer. The compiler reads each drawing into paths of the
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

use std::cell::{Cell, RefCell};
use std::collections::BTreeMap;
use std::fmt::Write as _;
use std::sync::OnceLock;

use schemars::JsonSchema;
use serde::{Deserialize, Serialize};

use crate::syntax::{Node, parse};

pub mod manifest;

/// The longest path data the compiler writes for one drawing, in bytes: a drawing of a set
/// is at most 16 KiB of SVG, and a logo of `lonely-chart/logos` at most 64 KiB (`make
/// assets`), whose flattened paths are at most 71 KB, so this bound is never reached by an
/// official one, and the renderer refuses more.
pub const MAX_PATH_BYTES: usize = 128 * 1024;

/// The largest bundle [`provide`] reads, in bytes: the largest official set is a few
/// megabytes, and a page gives no more.
pub const MAX_BUNDLE_BYTES: usize = 32 * 1024 * 1024;

/// The most files a bundle may hold.
pub const MAX_BUNDLE_FILES: usize = 20_000;

/// An official asset set: its name and version, and, where they are compiled in, its manifest
/// and its files, by file name.
#[derive(Debug)]
pub struct Set {
    /// The name an import writes, such as `lonely-chart/infrastructure`.
    pub name: &'static str,
    /// The version of the set, from its manifest.
    pub version: &'static str,
    /// The text of its manifest, `manifest.xml` or a `manifest.yaml` written before decision
    /// record 45, without the comments and the attributes only `make assets` reads; empty in
    /// the WebAssembly module, which is given the set by [`provide`].
    pub manifest: &'static str,
    /// Its SVG files, each with its name in the folder; none in the WebAssembly module.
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
    /// For a badge of a set of `kind: badges`, the name it shows and its color; its drawing
    /// then holds only its frame (decision record 41).
    pub badge: Option<Badge>,
    /// The drawing.
    pub drawing: Drawing,
}

/// A badge: a product shown by its name, in the theme's typeface, on its brand color, which
/// draws no logo (decision record 41). The renderer fills the frame of the badge's drawing
/// with the color and writes the name in black or white, whichever reads on it.
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Badge {
    /// The name the badge shows, such as `PostgreSQL`.
    pub name: String,
    /// The product's brand color, `#` and six uppercase hexadecimal digits; absent for a
    /// product the project names without a color, which is drawn in the theme's colors.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub color: Option<String>,
}

/// The height of a badge's frame, in the units of its drawing; its width follows its name.
pub const BADGE_HEIGHT: f64 = 40.0;

/// The frame of a badge of this name: [`BADGE_HEIGHT`] high, and wide enough for the name at
/// half that height, about 0.6 of its size for each character, with a margin on each side of
/// 0.4 of the height. A drawer places a badge in a box of these proportions.
///
/// ```
/// let frame = lcl::assets::badge_frame("PostgreSQL");
/// assert_eq!(frame.view_box, [0.0, 0.0, 152.0, 40.0]);
/// assert!(frame.paths.is_empty());
/// ```
#[must_use]
pub fn badge_frame(name: &str) -> Drawing {
    // A name of a set has at most 40 characters; a longer one is counted as `u32::MAX`.
    let characters = f64::from(u32::try_from(name.chars().count()).unwrap_or(u32::MAX));
    let width = (characters * 0.6 * BADGE_HEIGHT / 2.0 + 0.8 * BADGE_HEIGHT).round();
    Drawing {
        view_box: [0.0, 0.0, width.max(BADGE_HEIGHT), BADGE_HEIGHT],
        stroke_width: 0.0,
        paths: Vec::new(),
    }
}

/// The mark of a product, a trademark of its owner, which is drawn as its owner draws it: in
/// the owner's color, never in the theme's (decision record 38).
#[derive(Clone, Debug, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Mark {
    /// The company or foundation that owns the mark, such as `The Apache Software Foundation`,
    /// when its set records it. The logos of `lonely-chart/logos` do not: Simple Icons, where
    /// they come from, does not say who owns each (decision record 44).
    #[serde(skip_serializing_if = "Option::is_none")]
    pub owner: Option<String>,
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
///
/// A drawing of a set whose manifest says `colors="kept"` gives each path its own paint, as
/// its file writes it (decision record 46): `fill` and `stroke` then hold its colors, and the
/// path is drawn in them rather than in the color of the drawing.
#[derive(Clone, Debug, PartialEq, Serialize, JsonSchema)]
pub struct AssetPath {
    /// The path data, in the absolute commands `M`, `L`, `C` and `Z` only.
    pub d: String,
    /// True when the path is filled with the color of the drawing.
    pub filled: bool,
    /// True when the path is stroked with the color of the drawing.
    pub stroked: bool,
    /// The color it is filled with, `#` and six uppercase hexadecimal digits, in a drawing
    /// that keeps its colors.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fill: Option<String>,
    /// The color it is stroked with, in a drawing that keeps its colors.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub stroke: Option<String>,
    /// The opacity of its fill, from 0 to 1, when less than 1.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub fill_opacity: Option<f64>,
    /// The opacity of its stroke, from 0 to 1, when less than 1.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub stroke_opacity: Option<f64>,
    /// The width of its stroke in the units of the `viewBox`, in a drawing that keeps its
    /// colors; the width of the drawing otherwise.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub stroke_width: Option<f64>,
    /// True when it is filled by the rule `evenodd` rather than `nonzero`.
    #[serde(skip_serializing_if = "std::ops::Not::not", default)]
    pub even_odd: bool,
}

impl Set {
    /// The version of the set, from its manifest.
    #[must_use]
    pub fn version(&self) -> String {
        self.version.to_owned()
    }

    /// True when the compiler has the drawings of the set: compiled in, or given by
    /// [`provide`]. A document that imports a set the compiler does not have gets `LCL-R063`.
    #[must_use]
    pub fn is_loaded(&self) -> bool {
        self.loaded().is_some()
    }

    /// Its assets in the order of the manifest, each with its drawing read, or none when the
    /// set is not loaded ([`Set::is_loaded`]).
    #[must_use]
    pub fn assets(&self) -> &'static [Asset] {
        self.loaded().unwrap_or_default()
    }

    /// The asset of this identifier, if the set is loaded and holds one.
    #[must_use]
    pub fn asset(&self, id: &str) -> Option<&'static Asset> {
        self.assets().iter().find(|asset| asset.id == id)
    }

    fn index(&self) -> usize {
        OFFICIAL
            .iter()
            .position(|set| set.name == self.name)
            .expect("an official set")
    }

    fn loaded(&self) -> Option<&'static [Asset]> {
        let index = self.index();
        if let Some(given) = PROVIDED.with(|provided| provided.borrow().get(&index).copied()) {
            return Some(given);
        }
        if self.manifest.is_empty() || HIDDEN.with(Cell::get) {
            return None;
        }
        Some(read(index))
    }

    fn read_all(&self) -> Result<Vec<Asset>, String> {
        read_set(self.manifest, |file| {
            self.files
                .iter()
                .find(|(name, _)| *name == file)
                .map(|(_, text)| (*text).to_owned())
        })
    }
}

/// The assets of a set from its manifest, in XML or in YAML, and a way to find a file by its
/// name.
fn read_set(
    manifest: &str,
    file_of: impl Fn(&str) -> Option<String>,
) -> Result<Vec<Asset>, String> {
    let read = manifest::read(manifest)?;
    let mut assets = Vec::with_capacity(read.entries.len());
    for entry in read.entries {
        let id = entry.id;
        if read.kind == manifest::Kind::Badges {
            let name = entry.title;
            if let Some(color) = &entry.color
                && !manifest::Form::Color.accepts(color)
            {
                return Err(format!(
                    "the badge `{id}` has the color `{color}`, not `#` and six digits"
                ));
            }
            assets.push(Asset {
                title: name.clone(),
                tags: entry.tags,
                license: read.license.clone(),
                attribution: None,
                mark: None,
                drawing: badge_frame(&name),
                badge: Some(Badge {
                    name,
                    color: entry.color,
                }),
                id,
            });
            continue;
        }
        let file = entry.file.ok_or_else(|| format!("`{id}` has no file"))?;
        let text =
            file_of(&file).ok_or_else(|| format!("`{id}`: the file `{file}` is not in the set"))?;
        let drawing = if read.kept_colors {
            colored_drawing(&text)
        } else {
            drawing(&text)
        }
        .map_err(|reason| format!("`{id}`: {reason}"))?;
        assets.push(Asset {
            title: entry.title,
            tags: entry.tags,
            license: entry.license.unwrap_or_else(|| read.license.clone()),
            attribution: entry.attribution,
            mark: entry.mark,
            badge: None,
            drawing,
            id,
        });
    }
    Ok(assets)
}

/// The assets of the official set at `index`, from the files compiled in, read the first time
/// a document asks for that set and kept for the life of the process: a document that imports
/// the shapes does not read the 1,430 drawings of the icons.
fn read(index: usize) -> &'static [Asset] {
    static READ: OnceLock<Vec<OnceLock<Vec<Asset>>>> = OnceLock::new();
    let sets = READ.get_or_init(|| OFFICIAL.iter().map(|_| OnceLock::new()).collect());
    sets[index].get_or_init(|| {
        let set = &OFFICIAL[index];
        set.read_all()
            .unwrap_or_else(|reason| panic!("the asset set {}: {reason}", set.name))
    })
}

thread_local! {
    /// The sets [`provide`] was given, by their place in [`OFFICIAL`]. The WebAssembly module
    /// runs on one thread; a test that provides a set sees it on its own thread only.
    static PROVIDED: RefCell<BTreeMap<usize, &'static [Asset]>> = const { RefCell::new(BTreeMap::new()) };
    /// True while [`hide_compiled`] makes the compiled sets count as not loaded.
    static HIDDEN: Cell<bool> = const { Cell::new(false) };
}

/// Check every official set compiled in: each manifest entry has its file and each file reads
/// into a drawing. A test of the crate runs it; it is public so the command line can too.
///
/// # Errors
///
/// The name of the set and what is wrong, for the first problem met.
pub fn check_official() -> Result<(), String> {
    for set in OFFICIAL.iter().filter(|set| !set.manifest.is_empty()) {
        set.read_all()
            .map_err(|reason| format!("{}: {reason}", set.name))?;
    }
    Ok(())
}

/// A set in the form a page gives it to the WebAssembly module: its name and version, the
/// text of its manifest and its files by name. [`bundle`] writes it; [`provide`] reads it.
#[derive(Debug, Deserialize, Serialize)]
struct Bundle {
    set: String,
    version: String,
    manifest: String,
    files: BTreeMap<String, String>,
}

/// The bundle of an official set compiled in, as JSON: what `lonely-chart serve` gives a page
/// that asks for the set. `None` for a name that is not an official set, and in the
/// WebAssembly module, which holds no set.
///
/// ```
/// let bundle = lcl::assets::bundle("lonely-chart/shapes").expect("compiled in");
/// let read: serde_json::Value = serde_json::from_str(&bundle)?;
/// assert_eq!(read["set"], "lonely-chart/shapes");
/// assert!(read["files"]["cylinder.svg"].as_str().unwrap().starts_with("<svg"));
/// # Ok::<(), serde_json::Error>(())
/// ```
///
/// # Panics
///
/// Never in practice: a bundle is always written as JSON.
#[must_use]
pub fn bundle(name: &str) -> Option<String> {
    let set = find(name).filter(|set| !set.manifest.is_empty())?;
    let bundle = Bundle {
        set: set.name.to_owned(),
        version: set.version.to_owned(),
        manifest: set.manifest.to_owned(),
        files: set
            .files
            .iter()
            .map(|(name, text)| ((*name).to_owned(), (*text).to_owned()))
            .collect(),
    };
    Some(serde_json::to_string(&bundle).expect("a bundle is plain JSON"))
}

/// Give the compiler the drawings of an official set, from a bundle in JSON, as [`bundle`]
/// writes it. Gives the name of the set. A set already loaded is kept as it is.
///
/// ```
/// let bundle = lcl::assets::bundle("lonely-chart/shapes").expect("compiled in");
/// lcl::assets::hide_compiled(true);
/// let set = lcl::assets::find("lonely-chart/shapes").unwrap();
/// assert!(!set.is_loaded());
/// assert_eq!(lcl::assets::provide(&bundle), Ok("lonely-chart/shapes"));
/// assert!(set.is_loaded());
/// lcl::assets::hide_compiled(false);
/// ```
///
/// # Errors
///
/// What is wrong, in words for a person, when the text is larger than [`MAX_BUNDLE_BYTES`],
/// is not a bundle, names a set the compiler does not know or another version than it holds,
/// holds more than [`MAX_BUNDLE_FILES`] files, or has an entry or a drawing that does not read.
pub fn provide(text: &str) -> Result<&'static str, String> {
    if text.len() > MAX_BUNDLE_BYTES {
        return Err(format!(
            "The asset set has {} bytes, more than the {MAX_BUNDLE_BYTES} a set may have.",
            text.len()
        ));
    }
    let bundle: Bundle = serde_json::from_str(text)
        .map_err(|error| format!("The asset set is not in the form of a bundle: {error}."))?;
    let Some(set) = find(&bundle.set) else {
        return Err(format!("There is no asset set `{}`.", bundle.set));
    };
    if bundle.version != set.version {
        return Err(format!(
            "The bundle holds `{}` {}, and the compiler knows it at version {}.",
            set.name, bundle.version, set.version
        ));
    }
    if bundle.files.len() > MAX_BUNDLE_FILES {
        return Err(format!(
            "The asset set has {} files, more than the {MAX_BUNDLE_FILES} a set may have.",
            bundle.files.len()
        ));
    }
    if set.is_loaded() {
        return Ok(set.name);
    }
    let assets = read_set(&bundle.manifest, |file| bundle.files.get(file).cloned())
        .map_err(|reason| format!("`{}`: {reason}", set.name))?;
    let assets: &'static [Asset] = Box::leak(assets.into_boxed_slice());
    PROVIDED.with(|provided| provided.borrow_mut().insert(set.index(), assets));
    Ok(set.name)
}

/// The official sets the document `source` imports whose drawings the compiler does not have
/// yet, in the order written, each once: what a page gives [`provide`] before it compiles the
/// document. Always empty on the command line, where every set is compiled in.
///
/// ```
/// let source = "lcl: 1.0\nimports:\n  - {assets: lonely-chart/shapes, version: 0.1.0}\n";
/// assert!(lcl::assets::missing(source).is_empty());
/// lcl::assets::hide_compiled(true);
/// assert_eq!(lcl::assets::missing(source), ["lonely-chart/shapes"]);
/// lcl::assets::hide_compiled(false);
/// ```
#[must_use]
pub fn missing(source: &str) -> Vec<&'static str> {
    let mut names: Vec<&'static str> = Vec::new();
    for import in imported(source) {
        if let Some(set) = find(&import.name)
            && !set.is_loaded()
            && !names.contains(&set.name)
        {
            names.push(set.name);
        }
    }
    names
}

/// Make the sets compiled in count as not loaded on this thread, or as loaded again, so a
/// test of the command line can see what the WebAssembly module sees before a page gives it
/// a set. The sets [`provide`] was given stay loaded.
#[doc(hidden)]
pub fn hide_compiled(hidden: bool) {
    HIDDEN.with(|flag| flag.set(hidden));
}

/// The official asset sets, by name: one for each folder of `libraries/assets/`, in the order
/// of their names, each with its version, and, outside the WebAssembly module, its manifest and
/// its SVG files compiled in. The build script, `build.rs`, writes the list from the folders.
pub static OFFICIAL: &[Set] = include!(concat!(env!("OUT_DIR"), "/official_sets.rs"));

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
pub fn drawing(svg: &str) -> Result<Drawing, String> {
    read_drawing(svg, false)
}

/// Read the SVG of a drawing that keeps its colors, of a set whose manifest says
/// `colors="kept"` (decision record 46). It reads what [`drawing`] reads, and on each shape
/// its colors, `fill` and `stroke` as `#` and six hexadecimal digits or `none`, `fill-opacity`,
/// `stroke-opacity`, `stroke-width`, `fill-rule` and a `transform="matrix(a b c d e f)"`, which
/// is applied to the path. `tools/import_cloud.py` writes the files in that form.
///
/// # Errors
///
/// What it could not read: a paint that is not a color, a transform that is not a matrix.
///
/// ```
/// let svg = r##"<svg viewBox="0 0 10 10"><rect width="4" height="4" fill="#ED7100"
///   transform="matrix(1 0 0 1 2 3)"/></svg>"##;
/// let drawing = lcl::assets::colored_drawing(svg).unwrap();
/// assert_eq!(drawing.paths[0].d, "M2 3 L6 3 L6 7 L2 7 Z");
/// assert_eq!(drawing.paths[0].fill.as_deref(), Some("#ED7100"));
/// ```
pub fn colored_drawing(svg: &str) -> Result<Drawing, String> {
    read_drawing(svg, true)
}

/// The paint a shape of a drawing that keeps its colors has, and what it passes on.
#[derive(Clone, Default)]
struct Paint {
    fill: Option<String>,
    stroke: Option<String>,
    fill_opacity: Option<f64>,
    stroke_opacity: Option<f64>,
    stroke_width: Option<f64>,
    even_odd: bool,
}

/// A color of a drawing that keeps its colors: `#` and six hexadecimal digits, written in
/// uppercase, or none for `none`.
fn color_of(key: &str, value: &str) -> Result<Option<String>, String> {
    let value = value.trim();
    if value == "none" {
        return Ok(None);
    }
    let digits = value.strip_prefix('#').unwrap_or("");
    if digits.len() == 6 && digits.bytes().all(|b| b.is_ascii_hexdigit()) {
        return Ok(Some(format!("#{}", digits.to_ascii_uppercase())));
    }
    Err(format!(
        "its `{key}` is `{value}`, and a drawing that keeps its colors writes `#` and six hexadecimal digits"
    ))
}

/// The six numbers of `matrix(a b c d e f)`.
fn matrix_of(text: &str) -> Result<[f64; 6], String> {
    let inner = text
        .trim()
        .strip_prefix("matrix(")
        .and_then(|rest| rest.strip_suffix(')'))
        .ok_or_else(|| format!("its transform `{text}` is not `matrix(a b c d e f)`"))?;
    let values = numbers(inner)?;
    <[f64; 6]>::try_from(values.as_slice())
        .map_err(|_| format!("its transform `{text}` is not six numbers"))
}

/// Path data of the commands `M`, `L`, `C` and `Z` with every point moved by `matrix`.
fn transformed(d: &str, matrix: [f64; 6]) -> String {
    let [scale_x, skew_y, skew_x, scale_y, move_x, move_y] = matrix;
    let mut out = String::with_capacity(d.len());
    let mut pending: Option<f64> = None;
    let mut token = String::new();
    let flush = |token: &mut String, out: &mut String, pending: &mut Option<f64>| {
        if token.is_empty() {
            return;
        }
        let value: f64 = token.parse().unwrap_or(0.0);
        token.clear();
        if let Some(x) = pending.take() {
            let y = value;
            let _ = write!(
                out,
                "{} {}",
                num(scale_x * x + skew_x * y + move_x),
                num(skew_y * x + scale_y * y + move_y)
            );
        } else {
            *pending = Some(value);
        }
    };
    for ch in d.chars() {
        if ch.is_ascii_alphabetic() && ch != 'e' && ch != 'E' {
            flush(&mut token, &mut out, &mut pending);
            if !out.is_empty() && !out.ends_with(' ') {
                out.push(' ');
            }
            out.push(ch);
        } else if ch == ' ' || ch == ',' {
            flush(&mut token, &mut out, &mut pending);
            if pending.is_none()
                && !out.ends_with(' ')
                && !out.ends_with(|c: char| c.is_ascii_alphabetic())
            {
                out.push(' ');
            }
        } else {
            token.push(ch);
        }
    }
    flush(&mut token, &mut out, &mut pending);
    out.trim_end().to_owned()
}

#[allow(clippy::too_many_lines)]
fn read_drawing(svg: &str, kept: bool) -> Result<Drawing, String> {
    let mut view_box = None;
    let mut stroke_width = 1.0;
    let mut paths = Vec::new();
    // The fill and the stroke each open element passes on: `svg` and `g`.
    let mut inherited: Vec<(bool, bool)> = Vec::new();
    // In a drawing that keeps its colors, the paint each open element passes on.
    let mut painted: Vec<Paint> = Vec::new();
    let mut rest = svg;
    while let Some(start) = rest.find('<') {
        rest = &rest[start + 1..];
        let end = rest.find('>').ok_or("a tag does not end")?;
        let tag = &rest[..end];
        rest = &rest[end + 1..];
        if let Some(closing) = tag.strip_prefix('/') {
            if matches!(closing.trim(), "svg" | "g") {
                inherited.pop();
                painted.pop();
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
        let mut paint = painted.last().cloned().unwrap_or_else(|| Paint {
            fill: Some("#000000".to_owned()),
            ..Paint::default()
        });
        if kept {
            let fraction = |key: &str| -> Result<Option<f64>, String> {
                get(key).map_or(Ok(None), |value| {
                    let value: f64 = value
                        .trim()
                        .parse()
                        .map_err(|_| format!("`{key}` is not a number"))?;
                    Ok((value < 1.0).then_some(value.clamp(0.0, 1.0)))
                })
            };
            if let Some(value) = get("fill") {
                paint.fill = color_of("fill", value)?;
            }
            if let Some(value) = get("stroke") {
                paint.stroke = color_of("stroke", value)?;
            }
            if get("fill-opacity").is_some() {
                paint.fill_opacity = fraction("fill-opacity")?;
            }
            if get("stroke-opacity").is_some() {
                paint.stroke_opacity = fraction("stroke-opacity")?;
            }
            if let Some(width) = get("stroke-width") {
                paint.stroke_width = Some(
                    width
                        .trim()
                        .parse()
                        .map_err(|_| "a stroke-width is not a number")?,
                );
            }
            if let Some(rule) = get("fill-rule") {
                paint.even_odd = rule.trim() == "evenodd";
            }
        } else {
            for (key, value) in &attributes {
                if matches!(*key, "fill" | "stroke")
                    && !matches!(value.as_str(), "none" | "currentColor")
                {
                    return Err(format!(
                        "its `{key}` is `{value}`, and a drawing of a set takes its color from the theme"
                    ));
                }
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
                    painted.push(paint);
                }
                continue;
            }
            "g" => {
                if get("transform").is_some() {
                    return Err("a group has a transform".to_owned());
                }
                if !closed {
                    inherited.push((fill, stroke));
                    painted.push(paint);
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
        let mut d = d;
        let mut scale = 1.0;
        if let Some(transform) = get("transform") {
            if !kept {
                return Err(format!("a `{name}` has a transform"));
            }
            let matrix = matrix_of(transform)?;
            scale = (matrix[0] * matrix[3] - matrix[1] * matrix[2]).abs().sqrt();
            d = transformed(&d, matrix);
        }
        if kept {
            let stroke_width = paint.stroke_width.unwrap_or(1.0) * scale;
            let stroked = paint.stroke.is_some() && stroke_width > 0.0;
            paths.push(AssetPath {
                d,
                filled: paint.fill.is_some(),
                stroked,
                fill: paint.fill.clone(),
                stroke: if stroked { paint.stroke.clone() } else { None },
                fill_opacity: paint.fill.as_ref().and(paint.fill_opacity),
                stroke_opacity: if stroked { paint.stroke_opacity } else { None },
                stroke_width: stroked.then_some(stroke_width),
                even_odd: paint.even_odd && paint.fill.is_some(),
            });
            continue;
        }
        paths.push(AssetPath {
            d,
            filled: fill,
            stroked: stroke,
            fill: None,
            stroke: None,
            fill_opacity: None,
            stroke_opacity: None,
            stroke_width: None,
            even_odd: false,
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
        assert_eq!(OFFICIAL.len(), 11);
    }

    #[test]
    fn a_drawing_of_a_set_in_color_keeps_the_colors_of_its_file() {
        let aws = find("lonely-chart/aws").expect("the set of AWS");
        let ec2 = aws.asset("amazon-ec2").expect("Amazon EC2");
        assert_eq!(ec2.drawing.paths[0].fill.as_deref(), Some("#ED7100"));
        assert_eq!(
            ec2.mark.as_ref().map(|mark| mark.owner.as_deref()),
            Some(Some("Amazon Web Services"))
        );
        let shapes = find("lonely-chart/shapes").expect("the shapes");
        assert!(
            shapes.assets().iter().all(|asset| asset
                .drawing
                .paths
                .iter()
                .all(|path| path.fill.is_none()))
        );
    }

    #[test]
    fn a_drawing_in_color_reads_its_paint_and_moves_its_shapes_by_their_matrix() {
        let svg = r##"<svg viewBox="0 0 10 10"><path d="M0 0 L2 0" fill="none" stroke="#ff9900"
          stroke-width="2" stroke-opacity="0.5" transform="matrix(2 0 0 2 1 1)"/>
          <rect width="1" height="1" fill-rule="evenodd" fill-opacity="0.25"/></svg>"##;
        let drawing = colored_drawing(svg).unwrap();
        let line = &drawing.paths[0];
        assert_eq!(line.d, "M1 1 L5 1");
        assert_eq!((line.filled, line.stroked), (false, true));
        assert_eq!(line.stroke.as_deref(), Some("#FF9900"));
        assert_eq!(line.stroke_width, Some(4.0));
        assert_eq!(line.stroke_opacity, Some(0.5));
        let square = &drawing.paths[1];
        assert_eq!(square.fill.as_deref(), Some("#000000"));
        assert_eq!(square.fill_opacity, Some(0.25));
        assert!(square.even_odd);
        assert!(
            colored_drawing(
                r#"<svg viewBox="0 0 1 1"><rect width="1" height="1" fill="red"/></svg>"#
            )
            .unwrap_err()
            .contains("six hexadecimal digits")
        );
        assert!(
            colored_drawing(
                r#"<svg viewBox="0 0 1 1"><rect width="1" height="1" transform="scale(2)"/></svg>"#
            )
            .unwrap_err()
            .contains("matrix")
        );
    }

    #[test]
    fn a_badge_is_a_name_and_a_color_in_a_frame_without_paths() {
        let badges = find("lonely-chart/badges").expect("the set of badges");
        let postgres = badges.asset("postgresql").expect("PostgreSQL");
        assert_eq!(
            postgres.badge,
            Some(Badge {
                name: "PostgreSQL".to_owned(),
                color: Some("#4169E1".to_owned()),
            })
        );
        assert!(postgres.drawing.paths.is_empty());
        // A product the project names in words has no color.
        let aws = badges.asset("aws").expect("AWS");
        assert_eq!(
            aws.badge.as_ref().map(|badge| badge.color.clone()),
            Some(None)
        );
        assert!(badges.assets().len() > 3_500);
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
