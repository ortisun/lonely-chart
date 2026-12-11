//! Measures the built stages on a generated document of 1,000 entities, each with one
//! appearance, for the notes of `docs/verification/` that measure the compiler.
//!
//! cargo run --release -p lcl --example `parse_timing`

use std::fmt::Write as _;
use std::time::Instant;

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
}
