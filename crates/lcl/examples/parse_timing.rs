//! Measures the built stages, the writing of the plan and two transactions on a generated document of 1,000 entities, each with one
//! appearance, for the notes of `docs/verification/` that measure the compiler.
//!
//! cargo run --release -p lcl --example `parse_timing`

use std::fmt::Write as _;
use std::time::Instant;

use lcl::transaction::{Operation, Transaction, Value, apply};

fn main() {
    let mut source = String::from(
        "lcl: 1.0\ndocument:\n  id: timing\n  title: One thousand entities\nmodel:\n  entities:\n",
    );
    for i in 0..1_000 {
        let _ = writeln!(source, "    - {{id: entity-{i}, title: Entity number {i}}}");
    }
    source.push_str(
        "views:\n  - id: board\n    kind: canvas\n    size: [1920, 1080]\n    appearances:\n",
    );
    for i in 0..1_000 {
        let _ = writeln!(
            source,
            "      - entity: entity-{i}\n        shape: rectangle\n        at: [{}, {}]\n        size: [40, 20]\n        text: Entity {i} # a comment",
            (i % 40) * 48,
            (i / 40) * 40
        );
    }
    let runs = 200;
    let measure = |name: &str, run: &dyn Fn() -> usize| {
        let mut times = Vec::with_capacity(runs);
        for _ in 0..runs {
            let start = Instant::now();
            let found = run();
            times.push(start.elapsed());
            assert_eq!(found, 0, "the generated document is valid");
        }
        times.sort();
        println!(
            "{name}: {} bytes, {} lines: median {:?}, slowest {:?} over {runs} runs",
            source.len(),
            source.lines().count(),
            times[runs / 2],
            times[runs - 1]
        );
    };
    measure("parse", &|| lcl::parse(&source).diagnostics.len());
    measure("format", &|| {
        usize::from(lcl::format::format(&source).is_err())
    });
    measure("every stage, plan included", &|| {
        lcl::compile(&source).diagnostics.len()
    });
    let plan = lcl::compile(&source)
        .plan
        .expect("the generated document has a plan");
    let json = plan.to_json();
    println!("the written plan: {} bytes", json.len());
    measure("writing the plan as JSON", &|| {
        usize::from(plan.to_json().len() != json.len())
    });
    // A drag: the place of the 500th appearance, with the inverse, the plan and the patch.
    let drag = Transaction::new(vec![Operation::set(
        "views/board/appearances/entity-500/at",
        Value::source("[100, 200]"),
    )]);
    measure("a transaction that moves one appearance", &|| {
        let applied = apply(&source, &drag).expect("the drag applies");
        assert_eq!(applied.patch.map(|patch| patch.changes.len()), Some(1));
        applied.diagnostics.len()
    });
    let rename = Transaction::new(vec![Operation::rename("entity-500", "the-middle-one")]);
    measure("a transaction that renames one entity", &|| {
        apply(&source, &rename)
            .expect("the rename applies")
            .diagnostics
            .len()
    });
}
