//! A value of a field, in the spelling of its document: the description of a key gives it as
//! the document writes it, and a transaction takes it back the same way, in YAML and in XML,
//! for every type the inspector of the studio shows (design 1, contract 6).

use lcl::convert::convert;
use lcl::schema::describe;
use lcl::transaction::{Operation, Transaction, Value, apply};
use lcl::{Diagnostic, Syntax, parse};

/// A document with a field of every type, in YAML; its twin in XML is converted from it.
const YAML: &str = "lcl: 1.0
document: {id: spelled, title: Every type of value}
model:
  entities:
    - {id: web, title: Web}
    - {id: db, title: Database}
  signals:
    - {id: h, initial: 1, range: [0, 10]}
    - {id: width, value: =h * 100}
views:
  - id: graph
    kind: canvas
    size: [1280, 720]
    appearances:
      - {entity: web, shape: rectangle, at: [300, 200], size: [200, 80], fill: accent}
      - {entity: db, at: [=width + 400, 200], rotate: 15deg}
  - id: photo
    kind: image
    source: photo.png
    appearances:
      - {entity: web, region: [0, 0, 100, 50]}
stories:
  - id: main
    loop: false
    objectives:
      - {id: see-both, statement: See the two parts.}
      - {id: name-them, statement: Name the two parts.}
    scenes:
      - id: both
        view: graph
        covers: [see-both]
        actions:
          - reveal: [web, db]
          - reveal: web
          - move: {target: web, to: [300, 300], duration: 500ms}
          - set: {signal: h, to: 2, duration: 1s, easing: linear}
";

/// One field: its part, its key, the value the document writes in each spelling, and a new
/// value in each spelling.
struct Case {
    ty: &'static str,
    part: &'static str,
    key: &'static str,
    yaml: (&'static str, &'static str),
    xml: (&'static str, &'static str),
}

const CASES: &[Case] = &[
    Case {
        ty: "point",
        part: "views/graph/appearances/web",
        key: "at",
        yaml: ("[300, 200]", "[640, 360]"),
        xml: ("300, 200", "640, 360"),
    },
    Case {
        ty: "point with an expression",
        part: "views/graph/appearances/db",
        key: "at",
        yaml: ("[=width + 400, 200]", "[=width + 20, =h * 3]"),
        xml: ("=width + 400, 200", "=width + 20, =h * 3"),
    },
    Case {
        ty: "size",
        part: "views/graph",
        key: "size",
        yaml: ("[1280, 720]", "[1920, 1080]"),
        xml: ("1280, 720", "1920, 1080"),
    },
    Case {
        ty: "region",
        part: "views/photo/appearances/web",
        key: "region",
        yaml: ("[0, 0, 100, 50]", "[10, 20, 300, 40]"),
        xml: ("0, 0, 100, 50", "10, 20, 300, 40"),
    },
    Case {
        ty: "range",
        part: "model/signals/h",
        key: "range",
        yaml: ("[0, 10]", "[0.5, 4]"),
        xml: ("0, 10", "0.5, 4"),
    },
    Case {
        ty: "targets",
        part: "stories/main/scenes/both/actions/#1/reveal",
        key: "target",
        yaml: ("[web, db]", "[db, web]"),
        xml: ("web db", "db web"),
    },
    Case {
        ty: "one target",
        part: "stories/main/scenes/both/actions/#3/move",
        key: "target",
        yaml: ("web", "db"),
        xml: ("web", "db"),
    },
    Case {
        ty: "list",
        part: "stories/main/scenes/both",
        key: "covers",
        yaml: ("[see-both]", "[see-both, name-them]"),
        xml: ("see-both", "see-both name-them"),
    },
    Case {
        ty: "duration",
        part: "stories/main/scenes/both/actions/#3/move",
        key: "duration",
        yaml: ("500ms", "1.5s"),
        xml: ("500ms", "1.5s"),
    },
    Case {
        ty: "color of the theme",
        part: "views/graph/appearances/web",
        key: "fill",
        yaml: ("accent", "muted"),
        xml: ("accent", "muted"),
    },
    Case {
        ty: "hexadecimal color",
        part: "views/graph/appearances/web",
        key: "fill",
        yaml: ("accent", "\"#1f6feb\""),
        xml: ("accent", "#1f6feb"),
    },
    Case {
        ty: "choice",
        part: "views/graph/appearances/web",
        key: "shape",
        yaml: ("rectangle", "ellipse"),
        xml: ("rectangle", "ellipse"),
    },
    Case {
        ty: "choice of an action",
        part: "stories/main/scenes/both/actions/#4/set",
        key: "easing",
        yaml: ("linear", "ease-in-out"),
        xml: ("linear", "ease-in-out"),
    },
    Case {
        ty: "boolean",
        part: "stories/main",
        key: "loop",
        yaml: ("false", "true"),
        xml: ("false", "true"),
    },
    Case {
        ty: "expression",
        part: "model/signals/width",
        key: "value",
        yaml: ("=h * 100", "=(h + 1) * 50"),
        xml: ("=h * 100", "=(h + 1) * 50"),
    },
    Case {
        ty: "expression that compares, with commas",
        part: "model/signals/width",
        key: "value",
        yaml: ("=h * 100", "\"=if(h < 5, 100, max(h, 50))\""),
        xml: ("=h * 100", "=if(h < 5, 100, max(h, 50))"),
    },
    Case {
        ty: "point with a function",
        part: "views/graph/appearances/db",
        key: "at",
        yaml: ("[=width + 400, 200]", "[\"=max(width, 10)\", 200]"),
        xml: ("=width + 400, 200", "=max(width, 10), 200"),
    },
    Case {
        ty: "number or expression",
        part: "stories/main/scenes/both/actions/#4/set",
        key: "to",
        yaml: ("2", "=h * 2"),
        xml: ("2", "=h * 2"),
    },
    Case {
        ty: "angle",
        part: "views/graph/appearances/db",
        key: "rotate",
        yaml: ("15deg", "-30deg"),
        xml: ("15deg", "-30deg"),
    },
];

fn xml() -> String {
    convert(YAML, Syntax::Yaml, Syntax::Xml).expect("the document converts to XML")
}

/// The value `describe` gives for a key of a part.
fn shown(source: &str, part: &str, key: &str) -> Option<String> {
    let description = describe(&parse(source), part)
        .unwrap_or_else(|| panic!("`{part}` is described in\n{source}"));
    description
        .keys
        .iter()
        .find(|each| each.name == key)
        .unwrap_or_else(|| panic!("`{part}` has the key `{key}`"))
        .value
        .clone()
}

/// The diagnostics of the schema pass: the ones a wrong value gives.
fn schema_codes(diagnostics: &[Diagnostic]) -> Vec<&str> {
    diagnostics
        .iter()
        .filter(|each| each.code.starts_with("LCL-S"))
        .map(|each| each.code)
        .collect()
}

fn set(source: &str, path: &str, written: &str) -> lcl::transaction::Applied {
    apply(
        source,
        &Transaction::new(vec![Operation::set(path, Value::written(written))]),
    )
    .unwrap_or_else(|refusal| panic!("`{path}` takes `{written}`: {refusal:?}"))
}

#[test]
fn every_type_is_shown_as_its_document_writes_it() {
    let xml = xml();
    for case in CASES {
        assert_eq!(
            shown(YAML, case.part, case.key).as_deref(),
            Some(case.yaml.0),
            "{} in YAML",
            case.ty
        );
        assert_eq!(
            shown(&xml, case.part, case.key).as_deref(),
            Some(case.xml.0),
            "{} in XML",
            case.ty
        );
    }
}

#[test]
fn a_value_written_in_either_spelling_reads_back_the_same() {
    let xml = xml();
    for case in CASES {
        let path = format!("{}/{}", case.part, case.key);
        let from_yaml = set(YAML, &path, case.yaml.1);
        let from_xml = set(&xml, &path, case.xml.1);
        assert_eq!(
            schema_codes(&from_yaml.diagnostics),
            Vec::<&str>::new(),
            "{} in YAML: {:?}",
            case.ty,
            from_yaml.diagnostics
        );
        assert_eq!(
            schema_codes(&from_xml.diagnostics),
            Vec::<&str>::new(),
            "{} in XML: {:?}",
            case.ty,
            from_xml.diagnostics
        );
        // Each spelling shows the value as it was typed, and the two documents mean the same.
        assert_eq!(
            shown(&from_yaml.source, case.part, case.key).as_deref(),
            Some(case.yaml.1),
            "{} in YAML",
            case.ty
        );
        assert_eq!(
            shown(&from_xml.source, case.part, case.key).unwrap_or_default(),
            case.xml.1,
            "{} in XML",
            case.ty
        );
        assert_eq!(
            convert(&from_yaml.source, Syntax::Yaml, Syntax::Xml).expect("it converts"),
            from_xml.source,
            "{}: the edit in YAML, converted, is the edit in XML",
            case.ty
        );
        // The inverse gives back the document, byte for byte.
        let undone = apply(&from_xml.source, &from_xml.inverse).expect("the inverse applies");
        assert_eq!(undone.source, xml, "{}", case.ty);
    }
}

#[test]
fn an_attribute_of_xml_holds_the_value_as_typed() {
    let xml = xml();
    let moved = set(
        &xml,
        "stories/main/scenes/both/actions/#3/move/to",
        "560, 270",
    );
    assert!(
        moved
            .source
            .contains(r#"<move target="web" to="560, 270" duration="500ms"/>"#),
        "{}",
        moved.source
    );
    let both = set(
        &xml,
        "stories/main/scenes/both/actions/#2/reveal/target",
        "web db",
    );
    assert!(
        both.source.contains(r#"<reveal target="web db"/>"#),
        "{}",
        both.source
    );
    let colored = set(&xml, "views/graph/appearances/web/fill", "#1f6feb");
    assert!(colored.source.contains(r##"fill="#1f6feb""##));
}

#[test]
fn a_short_action_takes_a_key_it_does_not_write() {
    // `reveal: web` writes only its target; a duration makes it the full form.
    let timed = set(
        YAML,
        "stories/main/scenes/both/actions/#2/reveal/duration",
        "400ms",
    );
    assert!(
        timed
            .source
            .contains("- reveal: {target: web, duration: 400ms}\n"),
        "{}",
        timed.source
    );
    let retargeted = set(
        YAML,
        "stories/main/scenes/both/actions/#2/reveal/target",
        "[web, db]",
    );
    assert!(retargeted.source.contains("- reveal: [web, db]\n"));
    let timed_xml = set(
        &xml(),
        "stories/main/scenes/both/actions/#2/reveal/duration",
        "400ms",
    );
    assert!(
        timed_xml
            .source
            .contains(r#"<reveal target="web" duration="400ms"/>"#),
        "{}",
        timed_xml.source
    );
    assert_eq!(
        shown(
            &timed_xml.source,
            "stories/main/scenes/both/actions/#2/reveal",
            "duration"
        )
        .as_deref(),
        Some("400ms")
    );
}

#[test]
fn a_wrong_value_gives_the_same_diagnostic_with_the_hint_in_its_spelling() {
    let xml = xml();
    let path = "views/graph/appearances/web/at";
    let yaml_wrong = set(YAML, path, "[1, 2, 3]");
    let xml_wrong = set(&xml, path, "1, 2, 3");
    let yaml_error = yaml_wrong
        .diagnostics
        .iter()
        .find(|each| each.code == "LCL-S006")
        .expect("YAML refuses three numbers");
    let xml_error = xml_wrong
        .diagnostics
        .iter()
        .find(|each| each.code == "LCL-S006")
        .expect("XML refuses three numbers");
    assert_eq!(
        yaml_error.message,
        "`at` takes a point `[x, y]`, and this is a list."
    );
    assert_eq!(
        xml_error.message,
        "`at` takes a point `x, y`, and `1, 2, 3` is not one."
    );

    let fill = "views/graph/appearances/web/fill";
    let yaml_color = set(YAML, fill, "bright");
    let xml_color = set(&xml, fill, "bright");
    let said = |applied: &lcl::transaction::Applied| {
        applied
            .diagnostics
            .iter()
            .find(|each| each.code == "LCL-S014")
            .map(|each| each.message.clone())
            .expect("a color of no theme")
    };
    assert!(said(&yaml_color).contains("a quoted hexadecimal color such as `\"#6B7280\"`"));
    assert!(
        said(&xml_color).contains("a hexadecimal color such as `#6B7280`"),
        "{}",
        said(&xml_color)
    );

    let duration = "stories/main/scenes/both/actions/#3/move/duration";
    let yaml_slow = set(YAML, duration, "slow");
    let xml_slow = set(&xml, duration, "slow");
    let message = |applied: &lcl::transaction::Applied| {
        applied
            .diagnostics
            .iter()
            .find(|each| each.code == "LCL-S006")
            .map(|each| each.message.clone())
            .expect("a duration without a number")
    };
    assert_eq!(message(&yaml_slow), message(&xml_slow));
}

#[test]
fn the_description_says_the_spelling_and_an_example_in_it() {
    let xml = xml();
    let yaml_box = describe(&parse(YAML), "views/graph/appearances/web").expect("the box");
    let xml_box = describe(&parse(&xml), "views/graph/appearances/web").expect("the box");
    assert_eq!(yaml_box.spelling, Syntax::Yaml);
    assert_eq!(xml_box.spelling, Syntax::Xml);
    let example = |description: &lcl::schema::Description, key: &str| {
        description
            .keys
            .iter()
            .find(|each| each.name == key)
            .and_then(|each| each.example)
    };
    assert_eq!(example(&yaml_box, "at"), Some("[760, 490]"));
    assert_eq!(example(&xml_box, "at"), Some("760, 490"));
    assert_eq!(example(&yaml_box, "fill"), Some("\"#1f6feb\""));
    assert_eq!(example(&xml_box, "fill"), Some("#1f6feb"));
    assert_eq!(example(&xml_box, "members"), Some("web database"));
    let reveal = describe(&parse(&xml), "stories/main/scenes/both/actions/#1/reveal")
        .expect("an action is described by its name");
    assert_eq!(reveal.part, "reveal");
    assert!(reveal.keys.iter().all(|key| key.basic));
    assert_eq!(example(&reveal, "target"), Some("application message"));
    assert_eq!(example(&reveal, "duration"), Some("400ms"));
    let scene = describe(&parse(&xml), "stories/main/scenes/both").expect("the scene");
    assert_eq!(example(&scene, "actions"), None);
}
