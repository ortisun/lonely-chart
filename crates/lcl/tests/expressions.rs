//! The cases of evaluation that the runtime must agree with: each expression, the values of
//! its signals, its tree and the value `lcl::expression::evaluate` gives, kept in
//! `packages/visual-runtime/test/expressions.json`, which the runtime's test evaluates again.
//!
//! After a change to the evaluation, write the cases again and review them with the change:
//! `LCL_WRITE_CASES=1 cargo test -p lcl --test expressions`.
//!
//! A document of expressions in XML, the primary spelling, gives the plan of its YAML, and a
//! diagnostic of an expression in XML points at the part it is about.

use std::path::Path;

use lcl::expression::{evaluate, parse};
use serde_json::{Value, json};

const CASES: &[(&str, &[(&str, f64)])] = &[
    ("960 + h * unit", &[("h", 0.5), ("unit", 100.0)]),
    (
        "540 - (2 * h + h * h) * unit",
        &[("h", 0.05), ("unit", 100.0)],
    ),
    ("2 ^ 3 ^ 2", &[]),
    ("-2 ^ 2", &[]),
    ("2 ^ -1", &[]),
    ("10 - 4 - 3", &[]),
    ("12 / 3 / 2", &[]),
    ("7 % 4", &[]),
    ("-7 % 4", &[]),
    ("1 / 0", &[]),
    ("-1 / 0", &[]),
    ("0 / 0", &[]),
    ("h < 1", &[("h", 0.5)]),
    ("h >= 1", &[("h", 0.5)]),
    ("h == 0.5", &[("h", 0.5)]),
    ("h != 0.5", &[("h", 0.5)]),
    ("if(h <= 1, 10, 20)", &[("h", 1.0)]),
    ("if(h > 1, 10, 20)", &[("h", 1.0)]),
    ("abs(-3.5)", &[]),
    ("atan2(1, 1)", &[]),
    ("ceil(1.2)", &[]),
    ("floor(-1.2)", &[]),
    ("clamp(h, 0, 1)", &[("h", 1.5)]),
    ("lerp(10, 20, 0.25)", &[]),
    ("max(1, 7, 3)", &[]),
    ("min(4, 2)", &[]),
    ("round(2.5)", &[]),
    ("round(-2.5)", &[]),
    ("round(-2.6)", &[]),
    ("sqrt(2)", &[]),
    ("sin(1)", &[]),
    ("cos(1)", &[]),
    ("tan(1)", &[]),
    ("exp(1)", &[]),
    ("ln(10)", &[]),
    ("sqrt(h) * cos(h * 3.14159) + exp(-h)", &[("h", 0.3)]),
    ("missing + 1", &[]),
];

fn written(value: f64) -> Value {
    if value.is_nan() {
        json!("NaN")
    } else if value.is_infinite() {
        json!(if value > 0.0 { "Infinity" } else { "-Infinity" })
    } else {
        json!(value)
    }
}

#[test]
fn the_cases_the_runtime_evaluates_again_are_the_compilers() {
    let cases: Vec<Value> = CASES
        .iter()
        .map(|(text, signals)| {
            let tree = parse(text).expect("a case is an expression").to_plan();
            let value = evaluate(&tree, &|name| {
                signals
                    .iter()
                    .find(|(signal, _)| *signal == name)
                    .map(|(_, value)| *value)
            });
            let signals: serde_json::Map<String, Value> = signals
                .iter()
                .map(|(name, value)| ((*name).to_owned(), json!(value)))
                .collect();
            json!({"expression": text, "signals": signals, "tree": tree, "value": written(value)})
        })
        .collect();
    let generated = serde_json::to_string_pretty(&cases).expect("json") + "\n";
    let file = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../packages/visual-runtime/test/expressions.json");
    if std::env::var_os("LCL_WRITE_CASES").is_some() {
        std::fs::write(&file, &generated).expect("the cases are written");
    }
    let committed = std::fs::read_to_string(&file).unwrap_or_default();
    assert!(
        committed == generated,
        "packages/visual-runtime/test/expressions.json differs from the evaluation of the compiler. Write it again with LCL_WRITE_CASES=1 cargo test -p lcl --test expressions, and review the change."
    );
}

/// A document of expressions in YAML: a derived signal that compares, functions whose commas
/// sit inside a point, and a `set` whose `to` is an expression.
const IN_YAML: &str = r#"lcl: 1.0
document:
  id: bound
  title: Bound to a signal

model:
  signals:
    - {id: h, initial: 1, range: [0.05, 1]}
    - {id: small, value: "=if(h < 0.5, 1, 0)"}

views:
  - id: graph
    kind: canvas
    size: [1920, 1080]
    appearances:
      - {id: point, shape: ellipse, at: ["=max(h, 0.5) * 100", "=clamp(h, 0, 1) * 10 + small"], size: [20, 20]}

stories:
  - id: main
    scenes:
      - id: shrink
        view: graph
        actions:
          - reveal: point
          - set: {signal: h, to: =h / 4, duration: 3s}
"#;

/// The same document in XML, the primary spelling: `<` is written `&lt;`, and a comma inside
/// the parentheses of a function belongs to its expression, not to the point.
const IN_XML: &str = r#"<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0"
     xmlns:xsi="http://www.w3.org/2001/XMLSchema-instance"
     xsi:schemaLocation="https://github.com/ortisun/lonely-chart/lcl/1.0 https://raw.githubusercontent.com/ortisun/lonely-chart/main/packages/contracts/lcl-1.0.xsd"
     version="1.0">
  <document id="bound" title="Bound to a signal"/>

  <model>
    <signals>
      <signal id="h" initial="1" range="0.05, 1"/>
      <signal id="small" value="=if(h &lt; 0.5, 1, 0)"/>
    </signals>
  </model>

  <views>
    <canvas id="graph" size="1920, 1080">
      <appearances>
        <appearance id="point" shape="ellipse" at="=max(h, 0.5) * 100, =clamp(h, 0, 1) * 10 + small" size="20, 20"/>
      </appearances>
    </canvas>
  </views>

  <stories>
    <story id="main">
      <scenes>
        <scene id="shrink" view="graph">
          <actions>
            <reveal target="point"/>
            <set signal="h" to="=h / 4" duration="3s"/>
          </actions>
        </scene>
      </scenes>
    </story>
  </stories>
</lcl>
"#;

#[test]
fn a_document_of_expressions_in_xml_gives_the_plan_of_its_yaml() {
    let from_yaml = lcl::compile(IN_YAML);
    let from_xml = lcl::compile(IN_XML);
    assert_eq!(from_yaml.diagnostics, vec![]);
    assert_eq!(from_xml.diagnostics, vec![]);
    let plan = from_xml.plan.expect("a plan").to_json();
    assert_eq!(
        Some(&plan),
        from_yaml.plan.map(|plan| plan.to_json()).as_ref()
    );
    assert!(
        plan.contains("\"expression\": \"=if(h < 0.5, 1, 0)\""),
        "{plan}"
    );
    assert!(
        plan.contains("\"expression\": \"=max(h, 0.5) * 100\""),
        "{plan}"
    );
    // `convert` writes each spelling from the other, both ways.
    let to_xml = lcl::convert::convert(IN_YAML, lcl::Syntax::Yaml, lcl::Syntax::Xml);
    assert_eq!(to_xml.as_deref(), Ok(IN_XML));
    let to_yaml = lcl::convert::convert(IN_XML, lcl::Syntax::Xml, lcl::Syntax::Yaml);
    assert_eq!(to_yaml.as_deref(), Ok(IN_YAML));
}

#[test]
fn a_diagnostic_of_an_expression_in_xml_points_at_its_part() {
    // After `&lt;`, a reference of six bytes for one character, and inside a point.
    let source = IN_XML
        .replace("=if(h &lt; 0.5, 1, 0)", "=if(h &lt; 0.5, 1, 0) + unit")
        .replace("* 10 + small", "* 10 + smal");
    let diagnostics = lcl::compile(&source).diagnostics;
    let shown: Vec<(&str, &str, Option<&str>)> = diagnostics
        .iter()
        .map(|diagnostic| {
            let text = diagnostic.span.text(&source);
            (diagnostic.code, text, diagnostic.fix.as_deref())
        })
        .collect();
    assert_eq!(
        shown,
        [
            ("LCL-R070", "unit", None),
            ("LCL-R070", "smal", Some("small"))
        ]
    );
    assert!(
        diagnostics[0].message.ends_with(
            "Declare it as a `<signal>` of the `<model>`, or read one that is declared."
        ),
        "{}",
        diagnostics[0].message
    );
    // Once the names are known, the count of values of `clamp` is checked, at its name.
    let source = IN_XML.replace("=clamp(h, 0, 1)", "=clamp(h, 0)");
    let diagnostics = lcl::compile(&source).diagnostics;
    let shown: Vec<(&str, &str)> = diagnostics
        .iter()
        .map(|diagnostic| (diagnostic.code, diagnostic.span.text(&source)))
        .collect();
    assert_eq!(shown, [("LCL-V020", "clamp")]);
}
