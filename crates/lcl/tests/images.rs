//! The images of hooks across a whole plan: each is read once, and the plan refuses the image
//! that takes the bytes or the pixels of all its images past their limits (design 30,
//! decision 17).

use std::collections::BTreeMap;
use std::fmt::Write as _;

use lcl::resolution::{Bytes, Package, Text};

/// A package held in memory: one Excalidraw drawing, and pictures by path.
struct Memory {
    drawing: String,
    pictures: BTreeMap<String, Vec<u8>>,
    reads: std::cell::RefCell<Vec<String>>,
}

impl Package for Memory {
    fn contains(&self, path: &str) -> bool {
        path == "sketch.excalidraw" || self.pictures.contains_key(path)
    }

    fn text(&self, path: &str, _limit: usize) -> Text {
        if path == "sketch.excalidraw" {
            Text::Read(self.drawing.clone())
        } else {
            Text::NotGiven
        }
    }

    fn bytes(&self, path: &str, _limit: usize) -> Bytes {
        self.reads.borrow_mut().push(path.to_owned());
        self.pictures
            .get(path)
            .map_or(Bytes::NotGiven, |bytes| Bytes::Read(bytes.clone()))
    }
}

/// A package that lists a picture and gives none of its bytes, as a browser that listed a
/// folder without reading its pictures.
struct Paths(Memory);
impl Package for Paths {
    fn contains(&self, path: &str) -> bool {
        path == "shot0.png" || self.0.contains(path)
    }
    fn text(&self, path: &str, limit: usize) -> Text {
        self.0.text(path, limit)
    }
}

/// A PNG of `width` by `height` pixels whose image data has `filler` bytes: its header is
/// read, its pixels are not.
fn png(width: u32, height: u32, filler: usize) -> Vec<u8> {
    let mut bytes = b"\x89PNG\r\n\x1a\n".to_vec();
    let mut chunk = |kind: &[u8; 4], data: &[u8]| {
        bytes.extend_from_slice(&u32::try_from(data.len()).unwrap().to_be_bytes());
        bytes.extend_from_slice(kind);
        bytes.extend_from_slice(data);
        bytes.extend_from_slice(&[0; 4]);
    };
    let mut header = width.to_be_bytes().to_vec();
    header.extend_from_slice(&height.to_be_bytes());
    header.extend_from_slice(&[8, 6, 0, 0, 0]);
    chunk(b"IHDR", &header);
    chunk(b"IDAT", &vec![0; filler]);
    chunk(b"IEND", &[]);
    bytes
}

/// A document whose sketch has `count` boxes, each with a hook that shows `shot<n>.png`, and
/// a story that opens each in turn; `same` makes every hook show `shot0.png`.
fn document(count: usize, same: bool) -> (String, String) {
    let elements: Vec<String> = (0..count)
        .map(|n| {
            format!(
                r##"{{"id": "box{n}", "type": "rectangle", "x": {}, "y": 100, "width": 120, "height": 80, "angle": 0, "strokeColor": "#1e1e1e", "backgroundColor": "transparent", "fillStyle": "solid", "strokeWidth": 2, "strokeStyle": "solid", "roughness": 1, "opacity": 100, "groupIds": [], "frameId": null, "roundness": null, "seed": {n}, "version": 1, "versionNonce": 1, "isDeleted": false, "boundElements": null, "updated": 1, "link": null, "locked": false}}"##,
                n * 160
            )
        })
        .collect();
    let drawing = format!(
        r#"{{"type": "excalidraw", "version": 2, "source": "https://excalidraw.com", "elements": [{}], "appState": {{}}, "files": {{}}}}"#,
        elements.join(", ")
    );
    let mut hooks = String::new();
    let mut opens = String::new();
    for n in 0..count {
        let shot = if same { 0 } else { n };
        let _ = writeln!(
            hooks,
            "        <hook id=\"h{n}\" part=\"box{n}\" image=\"shot{shot}.png\" caption=\"Shot {n}\"/>"
        );
        let _ = writeln!(opens, "      <open hook=\"h{n}\"/>");
    }
    let source = format!(
        r#"<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="shots" title="Shots"/>
  <model><entities><entity id="first" title="First"/></entities></model>
  <views>
    <excalidraw id="sketch" source="sketch.excalidraw">
      <appearances><appearance entity="first" part="box0"/></appearances>
      <hooks>
{hooks}      </hooks>
    </excalidraw>
  </views>
  <stories><story id="main"><scenes><scene id="one" view="sketch">
    <actions>
      <reveal target="first"/>
{opens}    </actions>
  </scene></scenes></story></stories>
</lcl>
"#
    );
    (source, drawing)
}

fn compile(
    count: usize,
    same: bool,
    picture: impl Fn(usize) -> Vec<u8>,
) -> (lcl::Compilation, Vec<String>) {
    let (source, drawing) = document(count, same);
    let package = Memory {
        drawing,
        pictures: (0..count)
            .map(|n| (format!("shot{n}.png"), picture(n)))
            .collect(),
        reads: std::cell::RefCell::default(),
    };
    let compilation = lcl::compile_as(&source, lcl::Syntax::Xml, &package);
    let reads = package.reads.borrow().clone();
    (compilation, reads)
}

fn messages(compilation: &lcl::Compilation) -> Vec<(&'static str, &str)> {
    compilation
        .diagnostics
        .iter()
        .map(|d| (d.code, d.message.as_str()))
        .collect()
}

#[test]
fn an_image_shown_by_two_hooks_is_read_once_and_listed_once() {
    let (compilation, reads) = compile(3, true, |_| png(40, 30, 10));
    assert_eq!(messages(&compilation), []);
    assert_eq!(reads, ["shot0.png"]);
    let plan = compilation.plan.expect("a plan");
    assert_eq!(plan.images.len(), 1);
    assert_eq!((plan.images[0].width, plan.images[0].height), (40, 30));
    assert_eq!(compilation.images.keys().collect::<Vec<_>>(), ["shot0.png"]);
}

#[test]
fn the_image_that_takes_the_bytes_of_a_plan_past_16_mib_is_refused() {
    // Each picture has 2,000,000 bytes and fits the limit of 2 MiB; the ninth passes 16 MiB.
    let (compilation, _) = compile(9, false, |_| png(100, 100, 1_999_943));
    let found = messages(&compilation);
    assert_eq!(found.len(), 1, "{found:?}");
    assert_eq!(found[0].0, "LCL-R094");
    assert_eq!(
        found[0].1,
        "With the image `shot8.png`, the images of this document have 18,000,000 bytes, more than the 16,777,216 a plan may carry: show smaller images, or fewer."
    );
    assert!(compilation.plan.is_none());
}

#[test]
fn the_image_that_takes_the_pixels_of_a_plan_past_their_limit_is_refused() {
    // Each picture is 4,096 by 4,096 pixels, the most one may have; the fifth passes 67,108,864.
    let (compilation, _) = compile(5, false, |_| png(4096, 4096, 10));
    let found = messages(&compilation);
    assert_eq!(found.len(), 1, "{found:?}");
    assert_eq!(
        found[0].1,
        "With the image `shot4.png`, the images of this document have 83,886,080 pixels, more than the 67,108,864 a plan may carry, so a browser would hold too much to draw them: show smaller images, or fewer."
    );
}

#[test]
fn a_package_that_gives_no_bytes_leaves_a_plan_with_no_images_and_a_callout_of_16_by_9() {
    let (source, drawing) = document(1, false);
    let package = Memory {
        drawing,
        pictures: BTreeMap::new(),
        reads: std::cell::RefCell::default(),
    };
    let compilation = lcl::compile_as(&source, lcl::Syntax::Xml, &package);
    // The path is not in the package, so resolution says so before any byte is asked.
    assert_eq!(compilation.diagnostics[0].code, "LCL-R004");

    let (source, drawing) = document(1, false);
    let paths = Paths(Memory {
        drawing,
        pictures: BTreeMap::new(),
        reads: std::cell::RefCell::default(),
    });
    let compilation = lcl::compile_as(&source, lcl::Syntax::Xml, &paths);
    assert_eq!(
        messages(&compilation),
        [(
            "LCL-R096",
            "The image `shot0.png` was not read here: this compiler was given its path and not its bytes, so its callout shows the caption and says the image is not with the plan. `lonely-chart validate` reads it."
        )]
    );
    let plan = compilation.plan.expect("a plan");
    assert!(plan.images.is_empty());
    let callout = plan.views[0].hooks[0].callout.expect("a place");
    // The width and height of a callout are in whole units: 16 by 9 within one unit.
    assert!(
        (callout[2] * 9 - callout[3] * 16).abs() <= 16,
        "{callout:?}"
    );
}
