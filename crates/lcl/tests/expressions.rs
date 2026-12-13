//! The cases of evaluation that the runtime must agree with: each expression, the values of
//! its signals, its tree and the value `lcl::expression::evaluate` gives, kept in
//! `packages/visual-runtime/test/expressions.json`, which the runtime's test evaluates again.
//!
//! After a change to the evaluation, write the cases again and review them with the change:
//! `LCL_WRITE_CASES=1 cargo test -p lcl --test expressions`.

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
