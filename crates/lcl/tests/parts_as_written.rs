//! A field that holds parts, in the spelling of its document: the description of a part
//! gives it as the document writes it, its element of XML or its lines of YAML from column 0,
//! with its items; a transaction takes the text back the same way, and an item is added,
//! moved and removed by its path. In XML the edit writes only the element it changes, in the
//! canonical form, with the comments typed in it, and every other byte stays; the result
//! validates against the XSD. A short action written over several lines takes a field in
//! both spellings (design 1, contract 6; design 10, contract 1).
//!
//! The checks against the XSD run `xmllint` (libxml2, MIT license) when it is installed, and
//! are skipped when it is not, unless `LCL_REQUIRE_XMLLINT` is set, as continuous integration
//! sets it.

use std::path::{Path, PathBuf};
use std::process::Command;

use lcl::convert::convert;
use lcl::schema::{KeyDescription, describe};
use lcl::transaction::{Applied, Operation, Transaction, Value, apply};
use lcl::{Severity, Syntax, parse};

/// A document in the canonical form of XML, with a comment in a list of actions and one in
/// the choices.
const XML: &str = r#"<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0"
     xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
     xsi:schemaLocation="https://github.com/ortisun/lonely-chart/lcl/1.0 ../../packages/contracts/lcl-1.0.xsd"
     version="1.0">
  <document id="parts" title="Parts as written"/>
  <model>
    <entities>
      <entity id="web" title="Web"/>
      <entity id="db" title="Database"/>
    </entities>
  </model>
  <views>
    <canvas id="graph" size="1280, 720">
      <appearances>
        <!-- The two boxes. -->
        <appearance entity="web" at="300, 200" size="200, 80"/>
        <appearance entity="db" at="700, 200" size="200, 80"/>
      </appearances>
    </canvas>
  </views>
  <stories>
    <story id="main">
      <scenes>
        <scene id="one" title="One" view="graph">
          <actions>
            <!-- The web first. -->
            <reveal target="web"/>
            <together>
              <reveal target="db"/>
              <spotlight target="web db"/>
            </together>
            <wait duration="1s"/>
          </actions>
          <choices>
            <!-- Back to the start. -->
            <choice label="Again" scene="one"/>
            <choice label="On" scene="two"/>
          </choices>
        </scene>
        <scene id="two" title="Two">
          <actions>
            <hide target="web"/>
          </actions>
        </scene>
      </scenes>
    </story>
  </stories>
</lcl>
"#;

/// A document of XML that a person wrote in a form of their own: four spaces a level, an
/// action over several lines, a comment inside an action. An edit keeps all of it but the
/// element it changes.
const LOOSE: &str = r#"<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
    <document title="Loose" id="loose"/>
    <model>
        <entities>
            <entity id="web"   title="Web"/>
            <entity id="db" title="Database"/>
        </entities>
    </model>
    <views>
        <canvas id="graph">
            <appearances>
                <appearance entity="web" at="300, 200"/>
                <appearance entity="db" at="700, 200"/>
            </appearances>
        </canvas>
    </views>
    <stories>
        <story id="main">
            <scenes>
                <scene id="one" view="graph">
                    <actions>
                        <spotlight
                            target="web
                                    db"/>
                        <reveal target="db"><!-- kept inside --></reveal>
                        <move target="web"
                              to="300, 400"/>
                    </actions>
                </scene>
            </scenes>
        </story>
    </stories>
</lcl>
"#;

fn repository() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

/// True when `xmllint` runs here; without it the checks against the XSD are skipped, except
/// where `LCL_REQUIRE_XMLLINT` asks for them.
fn xmllint() -> bool {
    let found = Command::new("xmllint")
        .arg("--version")
        .output()
        .is_ok_and(|output| output.status.success());
    assert!(
        found || std::env::var_os("LCL_REQUIRE_XMLLINT").is_none(),
        "LCL_REQUIRE_XMLLINT is set and xmllint is not installed: install libxml2-utils"
    );
    found
}

/// Fail unless `text` validates against the XSD of LCL, when `xmllint` runs here.
fn validates(text: &str, label: &str) {
    if !xmllint() {
        return;
    }
    let folder = Path::new(env!("CARGO_TARGET_TMPDIR")).join("parts-as-written");
    std::fs::create_dir_all(&folder).unwrap();
    let file = folder.join(format!("{label}.lcl.xml"));
    // The document names the XSD by a path from the repository's folder of examples.
    let text = text.replace(
        "../../packages/contracts/lcl-1.0.xsd",
        &repository()
            .join("packages/contracts/lcl-1.0.xsd")
            .to_string_lossy(),
    );
    std::fs::write(&file, text).unwrap();
    let output = Command::new("xmllint")
        .args(["--noout", "--nonet", "--schema"])
        .arg(repository().join("packages/contracts/lcl-1.0.xsd"))
        .arg(&file)
        .output()
        .expect("xmllint runs");
    assert!(
        output.status.success(),
        "{label} does not validate: {}",
        String::from_utf8_lossy(&output.stderr)
    );
}

fn key(source: &str, part: &str, name: &str) -> KeyDescription {
    describe(&parse(source), part)
        .unwrap_or_else(|| panic!("{part} is described"))
        .keys
        .into_iter()
        .find(|key| key.name == name)
        .unwrap_or_else(|| panic!("{part} has {name}"))
}

fn edit(source: &str, operations: Vec<Operation>) -> Applied {
    let applied = apply(source, &Transaction::new(operations)).expect("the edit applies");
    let errors: Vec<&str> = applied
        .diagnostics
        .iter()
        .filter(|diagnostic| diagnostic.severity == Severity::Error)
        .map(|diagnostic| diagnostic.message.as_str())
        .collect();
    assert!(errors.is_empty(), "{errors:?}");
    applied
}

fn refused(source: &str, operation: Operation) -> String {
    apply(source, &Transaction::new(vec![operation]))
        .expect_err("the edit is refused")
        .message
}

/// The bytes the edit replaced in `before`: everything outside them is the same in `after`.
fn changed(before: &str, after: &str) -> (usize, usize) {
    let start = before
        .bytes()
        .zip(after.bytes())
        .take_while(|(a, b)| a == b)
        .count();
    let common = before[start..]
        .bytes()
        .rev()
        .zip(after[start..].bytes().rev())
        .take_while(|(a, b)| a == b)
        .count();
    (start, before.len() - common)
}

/// Fail unless the bytes an edit changed lie inside the element that starts at `opening`.
fn inside(before: &str, after: &str, opening: &str) {
    let (start, end) = changed(before, after);
    let element = before.find(opening).expect("the element is there");
    let tag = opening
        .trim_start_matches('<')
        .split([' ', '>'])
        .next()
        .expect("a name");
    let close = format!("</{tag}>");
    let element_end = before[element..]
        .find(&close)
        .map(|at| element + at + close.len())
        .expect("the element closes");
    assert!(
        element <= start && end <= element_end,
        "the edit changed {start}..{end}, outside <{tag}> at {element}..{element_end}:\n{after}"
    );
}

#[test]
fn the_document_of_these_tests_is_canonical_and_valid() {
    assert_eq!(lcl::xml::format(XML).as_deref(), Ok(XML));
    validates(XML, "canonical");
    validates(LOOSE, "loose");
}

#[test]
fn a_list_of_parts_is_shown_from_column_zero_with_its_items() {
    let choices = key(XML, "stories/main/scenes/one", "choices");
    assert_eq!(choices.kind, "list");
    assert_eq!(
        choices.value.as_deref(),
        Some(
            "<choices>\n  <!-- Back to the start. -->\n  <choice label=\"Again\" scene=\"one\"/>\n  <choice label=\"On\" scene=\"two\"/>\n</choices>"
        )
    );
    let items = choices.items.expect("a list of parts has items");
    assert_eq!(items.len(), 2);
    assert_eq!(items[0].path, "stories/main/scenes/one/choices/#1");
    assert_eq!(items[0].fields, items[0].path);
    assert_eq!(items[0].part, "choice");
    assert_eq!(items[0].name.as_deref(), Some("Again"));
    assert_eq!(items[0].value, "<choice label=\"Again\" scene=\"one\"/>");

    // An action is described under its name; `together` names its actions by their places.
    let actions = key(XML, "stories/main/scenes/one", "actions")
        .items
        .expect("actions");
    let parts: Vec<(&str, Option<&str>)> = actions
        .iter()
        .map(|item| (item.part.as_str(), item.name.as_deref()))
        .collect();
    assert_eq!(
        parts,
        [
            ("reveal", Some("web")),
            ("together", None),
            ("wait", Some("1s"))
        ]
    );
    assert_eq!(
        actions[1].fields,
        "stories/main/scenes/one/actions/#2/together"
    );
    let inner = key(XML, &actions[1].fields, "actions");
    assert_eq!(
        inner.value.as_deref(),
        Some(
            "<together>\n  <reveal target=\"db\"/>\n  <spotlight target=\"web db\"/>\n</together>"
        )
    );
    let inner = inner.items.expect("together has items");
    assert_eq!(
        inner[1].fields,
        "stories/main/scenes/one/actions/#2/together/#2/spotlight"
    );
    assert_eq!(inner[1].name.as_deref(), Some("web db"));
    assert!(describe(&parse(XML), &inner[1].fields).is_some());

    // A key of one value has no items, and a list the part does not write has none.
    assert!(key(XML, "stories/main/scenes/one", "title").items.is_none());
    assert_eq!(
        key(XML, "stories/main/scenes/two", "choices").items,
        Some(Vec::new())
    );

    // YAML gives the lines of the list, from column 0.
    let yaml = convert(XML, Syntax::Xml, Syntax::Yaml).expect("it converts");
    let choices = key(&yaml, "stories/main/scenes/one", "choices");
    assert_eq!(
        choices.value.as_deref(),
        Some("# Back to the start.\n- {label: Again, scene: one}\n- {label: On, scene: two}")
    );
    let actions = key(&yaml, "stories/main/scenes/one", "actions");
    assert!(
        actions.value.as_deref().is_some_and(|value| value
            .starts_with("# The web first.\n- reveal: web\n- together:\n    - reveal: db")),
        "{:?}",
        actions.value
    );
}

/// One field that holds parts, its element typed again, and what the typed text must leave.
struct Typed {
    part: &'static str,
    key: &'static str,
    /// The element as a person types it, from column 0, in any order of attributes.
    xml: &'static str,
    /// The same edit in YAML.
    yaml: &'static str,
    /// The element the edit stays inside, in the document before it.
    within: &'static str,
    /// What the field reads as after the edit, from column 0.
    after: &'static str,
}

const TYPED: &[Typed] = &[
    Typed {
        part: "stories/main/scenes/one",
        key: "choices",
        xml: "<choices>\n<!-- Back to the start. -->\n<choice scene=\"one\" label=\"Once more\"/>\n<!-- Or on. -->\n<choice label=\"On\" scene=\"two\"/>\n</choices>\n",
        yaml: "# Back to the start.\n- {label: Once more, scene: one}\n# Or on.\n- {label: On, scene: two}",
        within: "<choices>",
        after: "<choices>\n  <!-- Back to the start. -->\n  <choice label=\"Once more\" scene=\"one\"/>\n  <!-- Or on. -->\n  <choice label=\"On\" scene=\"two\"/>\n</choices>",
    },
    Typed {
        part: "stories/main/scenes/one",
        key: "actions",
        xml: "<actions>\n  <!-- The web first. -->\n  <reveal target=\"web\" duration=\"300ms\"/>\n  <wait duration=\"1s\"/>\n</actions>",
        yaml: "# The web first.\n- reveal: {target: web, duration: 300ms}\n- wait: 1s",
        within: "<actions>",
        after: "<actions>\n  <!-- The web first. -->\n  <reveal target=\"web\" duration=\"300ms\"/>\n  <wait duration=\"1s\"/>\n</actions>",
    },
    Typed {
        part: "stories/main/scenes/one/actions/#2/together",
        key: "actions",
        xml: "<together><hide target=\"db\"/><spotlight target=\"web\"/></together>",
        yaml: "- hide: db\n- spotlight: web",
        within: "<together>",
        after: "<together>\n  <hide target=\"db\"/>\n  <spotlight target=\"web\"/>\n</together>",
    },
    Typed {
        part: "views/graph",
        key: "appearances",
        xml: "<appearances>\n  <!-- The two boxes. -->\n  <appearance entity=\"web\" at=\"300, 200\" size=\"200, 80\"/>\n  <appearance entity=\"db\" at=\"700, 400\" size=\"200, 80\" fill=\"accent\"/>\n</appearances>",
        yaml: "# The two boxes.\n- {entity: web, at: [300, 200], size: [200, 80]}\n- {entity: db, at: [700, 400], size: [200, 80], fill: accent}",
        within: "<appearances>",
        after: "<appearances>\n  <!-- The two boxes. -->\n  <appearance entity=\"web\" at=\"300, 200\" size=\"200, 80\"/>\n  <appearance entity=\"db\" at=\"700, 400\" size=\"200, 80\" fill=\"accent\"/>\n</appearances>",
    },
    Typed {
        part: "model",
        key: "entities",
        xml: "<entities><entity id=\"web\" title=\"Web\"/><entity id=\"db\" title=\"Database\"><description>Where the orders are kept.\nOne table an order.</description></entity></entities>",
        yaml: "- {id: web, title: Web}\n- id: db\n  title: Database\n  description: \"Where the orders are kept.\\nOne table an order.\"",
        within: "<entities>",
        after: "<entities>\n  <entity id=\"web\" title=\"Web\"/>\n  <entity id=\"db\" title=\"Database\">\n    <description>Where the orders are kept.\nOne table an order.</description>\n  </entity>\n</entities>",
    },
];

#[test]
fn a_field_of_parts_typed_as_its_element_changes_that_element_only() {
    for case in TYPED {
        let path = format!("{}/{}", case.part, case.key);
        let applied = edit(XML, vec![Operation::set(&path, Value::written(case.xml))]);
        inside(XML, &applied.source, case.within);
        // It reads back as typed, in the canonical form, with the comments typed in it.
        assert_eq!(
            key(&applied.source, case.part, case.key).value.as_deref(),
            Some(case.after),
            "{path}"
        );
        assert_eq!(
            lcl::xml::format(&applied.source).as_deref(),
            Ok(applied.source.as_str()),
            "{path} is canonical"
        );
        validates(&applied.source, &case.key.replace('/', "-"));
        // The inverse gives the document back, byte for byte.
        let undone = apply(&applied.source, &applied.inverse).expect("the inverse applies");
        assert_eq!(undone.source, XML, "{path}");
        // The same edit typed in YAML means the same document.
        let yaml = convert(XML, Syntax::Xml, Syntax::Yaml).expect("it converts");
        let in_yaml = edit(
            &yaml,
            vec![Operation::set(&path, Value::written(case.yaml))],
        );
        assert_eq!(
            convert(&in_yaml.source, Syntax::Yaml, Syntax::Xml).map(|xml| xml.replace(
                "https://raw.githubusercontent.com/ortisun/lonely-chart/main/packages/contracts/lcl-1.0.xsd",
                "../../packages/contracts/lcl-1.0.xsd"
            )),
            Ok(applied.source.clone()),
            "{path} in YAML"
        );
    }
}

#[test]
fn a_field_not_written_is_written_at_its_place_with_what_was_typed() {
    let applied = edit(
        XML,
        vec![Operation::set(
            "stories/main/scenes/two/choices",
            Value::written(
                "<choices>\n  <!-- Round. -->\n  <choice label=\"Back\" scene=\"one\"/>\n</choices>",
            ),
        )],
    );
    inside(XML, &applied.source, "<scene id=\"two\"");
    assert!(applied.source.contains(
        "          <actions>\n            <hide target=\"web\"/>\n          </actions>\n          <choices>\n            <!-- Round. -->\n            <choice label=\"Back\" scene=\"one\"/>\n          </choices>\n        </scene>"
    ), "{}", applied.source);
    validates(&applied.source, "missing");
}

#[test]
fn an_item_is_copied_moved_and_removed_by_its_path() {
    let actions = key(XML, "stories/main/scenes/one", "actions")
        .items
        .expect("actions");
    // A copy of the wait after it: `add` takes the item's text as the document writes it.
    let copied = edit(
        XML,
        vec![Operation::Add {
            path: "stories/main/scenes/one/actions".to_owned(),
            value: Value::written(&actions[2].value),
            position: Some(4),
        }],
    );
    inside(XML, &copied.source, "<actions>");
    assert!(copied.source.contains(
        "<wait duration=\"1s\"/>\n            <wait duration=\"1s\"/>\n          </actions>"
    ));
    validates(&copied.source, "copied");
    // A copy keeps the comments typed in it.
    let commented = edit(
        XML,
        vec![Operation::Add {
            path: "stories/main/scenes/one/choices".to_owned(),
            value: Value::written("<!-- On. -->\n<choice label=\"On\" scene=\"two\"/>"),
            position: None,
        }],
    );
    assert!(commented.source.contains(
        "<choice label=\"On\" scene=\"two\"/>\n            <!-- On. -->\n            <choice label=\"On\" scene=\"two\"/>\n          </choices>"
    ), "{}", commented.source);
    // Up: the wait before the together.
    let moved = edit(
        XML,
        vec![Operation::Move {
            path: "stories/main/scenes/one/actions/#3".to_owned(),
            to: "stories/main/scenes/one/actions".to_owned(),
            position: Some(2),
        }],
    );
    inside(XML, &moved.source, "<actions>");
    let names: Vec<String> = key(&moved.source, "stories/main/scenes/one", "actions")
        .items
        .expect("actions")
        .into_iter()
        .map(|item| item.part)
        .collect();
    assert_eq!(names, ["reveal", "wait", "together"]);
    validates(&moved.source, "moved");
    // Out: an action inside together.
    let removed = edit(
        XML,
        vec![Operation::remove(
            "stories/main/scenes/one/actions/#2/together/#1",
        )],
    );
    inside(XML, &removed.source, "<together>");
    assert!(removed.source.contains(
        "<together>\n              <spotlight target=\"web db\"/>\n            </together>"
    ));
    validates(&removed.source, "removed");
    // In YAML, the text of an item copies it too.
    let yaml = convert(XML, Syntax::Xml, Syntax::Yaml).expect("it converts");
    let item = key(&yaml, "stories/main/scenes/one", "choices")
        .items
        .expect("choices")
        .remove(0);
    let in_yaml = edit(
        &yaml,
        vec![Operation::Add {
            path: "stories/main/scenes/one/choices".to_owned(),
            value: Value::written(&item.value),
            position: None,
        }],
    );
    assert!(
        in_yaml
            .source
            .contains("- {label: On, scene: two}\n          - {label: Again, scene: one}")
    );
}

#[test]
fn a_text_that_is_not_the_field_is_refused_with_where_and_why() {
    let set = |text: &str| {
        refused(
            XML,
            Operation::set("stories/main/scenes/one/choices", Value::written(text)),
        )
    };
    assert_eq!(
        set("<choices><choice label=\"Again\" scene=\"one\"></choices>"),
        "Line 1, column 44: `</choices>` does not close `<choice>`, which is open since line 1. Close `<choice>` first."
    );
    assert_eq!(
        set("<actions><reveal target=\"web\"/></actions>"),
        "`choices` is written as one element `<choices>`, and this text is `<actions>`."
    );
    assert_eq!(
        set("<choices><reveal target=\"web\"/></choices>"),
        "Line 1, column 11: `<choices>` holds `<choice>` elements, and this is `<reveal>`."
    );
    assert_eq!(
        refused(
            XML,
            Operation::Add {
                path: "stories/main/scenes/one/choices".to_owned(),
                value: Value::written(
                    "<choice label=\"A\" scene=\"one\"/><choice label=\"B\" scene=\"one\"/>"
                ),
                position: None,
            }
        ),
        "An item of `choices` is one element, and this text holds 2."
    );
    assert_eq!(
        refused(
            XML,
            Operation::Add {
                path: "stories/main/scenes/one/title".to_owned(),
                value: Value::written("<title/>"),
                position: None,
            }
        ),
        "`title` is not a list of parts, so an item is not added to it as an element."
    );
}

#[test]
fn a_short_action_over_several_lines_takes_a_field_and_the_rest_stays() {
    let spotlight = "stories/main/scenes/one/actions/#1/spotlight";
    // Its targets read as one line of names, as the attribute means them.
    assert_eq!(
        key(LOOSE, spotlight, "target").value.as_deref(),
        Some("web db")
    );
    let applied = edit(
        LOOSE,
        vec![Operation::set(
            &format!("{spotlight}/duration"),
            Value::written("300ms"),
        )],
    );
    assert_eq!(
        applied.source,
        LOOSE.replace(
            "<spotlight\n                            target=\"web\n                                    db\"/>",
            "<spotlight target=\"web db\" duration=\"300ms\"/>"
        )
    );
    validates(&applied.source, "loose-duration");
    // A move over two lines, and the comment inside the reveal before it, stay as written.
    let moved = edit(
        LOOSE,
        vec![Operation::set(
            "stories/main/scenes/one/actions/#3/move/duration",
            Value::written("1s"),
        )],
    );
    assert_eq!(
        moved.source,
        LOOSE.replace(
            "<move target=\"web\"\n                              to=\"300, 400\"/>",
            "<move target=\"web\" to=\"300, 400\" duration=\"1s\"/>"
        )
    );
    let reveal = edit(
        LOOSE,
        vec![Operation::set(
            "stories/main/scenes/one/actions/#2/reveal/duration",
            Value::written("200ms"),
        )],
    );
    // The comment inside the reveal has its own line in the canonical form, so the list of
    // actions around it is written again, and nothing outside it.
    assert!(
        reveal.source.contains("<!-- kept inside -->"),
        "{}",
        reveal.source
    );
    inside(LOOSE, &reveal.source, "<actions>");
    validates(&reveal.source, "loose-reveal");
    // The inverse gives the loose document back.
    let undone = apply(&applied.source, &applied.inverse).expect("the inverse applies");
    assert_eq!(undone.source, LOOSE);
}

#[test]
fn an_edit_of_a_document_in_a_form_of_its_own_rewrites_only_its_element() {
    let applied = edit(
        LOOSE,
        vec![Operation::set(
            "views/graph/appearances/db/at",
            Value::written("700, 400"),
        )],
    );
    assert_eq!(
        applied.source,
        LOOSE.replace(
            "<appearance entity=\"db\" at=\"700, 200\"/>",
            "<appearance entity=\"db\" at=\"700, 400\"/>"
        )
    );
    let titled = edit(
        LOOSE,
        vec![Operation::set(
            "model/entities/web/title",
            Value::text("The web"),
        )],
    );
    assert_eq!(
        titled.source,
        LOOSE.replace(
            "<entity id=\"web\"   title=\"Web\"/>",
            "<entity id=\"web\" title=\"The web\"/>"
        )
    );
}

#[test]
fn in_yaml_a_short_action_over_several_lines_takes_a_field_unless_a_comment_is_inside() {
    let yaml = "lcl: 1.0
document: {id: x, title: X}
model:
  entities:
    - {id: web, title: Web}
    - {id: db, title: Database}
views:
  - id: graph
    kind: canvas
    appearances:
      - {entity: web, at: [300, 200]}
      - {entity: db, at: [700, 200]}
stories:
  - id: main
    scenes:
      - id: one
        view: graph
        actions:
          - spotlight:
              - web
              - db
          - reveal:
              - web # the first
              - db
";
    let applied = edit(
        yaml,
        vec![Operation::set(
            "stories/main/scenes/one/actions/#1/spotlight/duration",
            Value::written("300ms"),
        )],
    );
    assert!(
        applied
            .source
            .contains("          - spotlight: {target: [web, db], duration: 300ms}\n"),
        "{}",
        applied.source
    );
    assert_eq!(
        refused(
            yaml,
            Operation::set(
                "stories/main/scenes/one/actions/#2/reveal/duration",
                Value::written("300ms"),
            ),
        ),
        "`stories/main/scenes/one/actions/#2/reveal` is written on several lines with a comment inside, which one line cannot keep, so `duration` is added to it in the code."
    );
}

#[test]
fn the_data_of_plugins_is_edited_as_its_element() {
    let with = XML.replace(
        "</stories>\n</lcl>",
        "</stories>\n  <ext>\n    <acme-review xmlns=\"https://github.com/ortisun/lonely-chart/lcl/plugin/acme-review\" status=\"draft\"/>\n  </ext>\n</lcl>",
    );
    let ext = describe(&parse(&with), "")
        .and_then(|root| root.keys.into_iter().find(|key| key.name == "ext"))
        .expect("the root has ext");
    assert_eq!(ext.kind, "extensions");
    let applied = edit(
        &with,
        vec![Operation::set(
            "ext",
            Value::written(
                "<ext><acme-review status=\"final\" xmlns=\"https://github.com/ortisun/lonely-chart/lcl/plugin/acme-review\"/></ext>",
            ),
        )],
    );
    assert_eq!(applied.source, with.replace("draft", "final"));
    validates(&applied.source, "ext");
}

#[test]
fn in_yaml_a_text_written_as_a_block_is_shown_and_taken_as_its_block() {
    let yaml = "lcl: 1.0
document: {id: x, title: X}
model:
  entities:
    - id: web
      title: Web
      description: |
        Serves the pages.
          Behind a proxy.
";
    let description = key(yaml, "model/entities/web", "description");
    assert_eq!(
        description.value.as_deref(),
        Some("|\n  Serves the pages.\n    Behind a proxy.")
    );
    let applied = edit(
        yaml,
        vec![Operation::set(
            "model/entities/web/description",
            Value::written("|\n  Serves the pages.\n    Behind a cache."),
        )],
    );
    assert_eq!(applied.source, yaml.replace("proxy", "cache"));
}
