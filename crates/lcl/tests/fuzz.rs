//! The fuzzer of design 1, verification 4: hostile input ends in diagnostics, within a
//! bounded time, the same way twice, and the formatter keeps the meaning of what it formats.
//!
//! It mutates the documents the project already has, the language fixtures and the golden
//! presentations, with the changes a careless or hostile author makes: a byte flipped, a line
//! deleted, duplicated, swapped or moved in or out, a token of YAML that the subset refuses,
//! a splice of two documents, a block repeated, a nesting or a scalar past the limits. Every
//! mutant goes through the whole compiler and the formatter.
//!
//! `cargo test -p lcl --test fuzz` runs 1,500 mutants from a fixed seed in every check. A
//! longer run takes its count and its seed from the environment, and `make fuzz` runs one:
//! `LCL_FUZZ_ITERATIONS=200000 LCL_FUZZ_SEED=7 cargo test --release -p lcl --test fuzz`.
//! A failure writes the mutant to a file and names it, with the seed and the iteration.

use std::panic::{AssertUnwindSafe, catch_unwind};
use std::path::{Path, PathBuf};
use std::time::{Duration, Instant};

/// How long one mutant may take through the compiler and the formatter, twice. A debug build
/// compiles the largest fixture in a few milliseconds, so this leaves a wide margin and fails
/// only on time that grows with the input faster than it should.
const BUDGET: Duration = Duration::from_secs(2);

/// The mutants of a run of `make check`.
const DEFAULT_ITERATIONS: u64 = 1_500;

/// The seed of a run of `make check`.
const DEFAULT_SEED: u64 = 0x5eed_1c10_ff00_d0d0;

/// The diagnostic of a version line that is not the first key, which formatting corrects.
const ORDER: &str = "LCL-S003";

/// Tokens of YAML and of LCL that a mutation inserts: the ones the subset refuses, the ones
/// that change the structure, and values at the edges of their types.
const TOKENS: &[&str] = &[
    "- ",
    ": ",
    "[",
    "]",
    "{",
    "}",
    ",",
    "&anchor ",
    "*anchor",
    "!!str ",
    "\t",
    "# ",
    "\"",
    "'",
    "|",
    ">",
    "~",
    "null",
    "yes",
    "1e999",
    "-0",
    "0x1F",
    "1.5s",
    "500ms",
    "2x",
    "#ff00ff",
    "\u{feff}",
    "\u{0}",
    "\r",
    "---\n",
    "...\n",
    "?",
    "%YAML 1.2\n",
    "<<: *a",
    "é",
    "日本",
    "view/",
    "/",
    "@",
    "=a+b",
    "$x",
    "`",
    "\\",
    "\u{202e}",
];

struct Random(u64);

impl Random {
    fn next(&mut self) -> u64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        self.0
    }

    fn below(&mut self, bound: usize) -> usize {
        if bound == 0 {
            return 0;
        }
        usize::try_from(self.next() % u64::try_from(bound).unwrap()).unwrap()
    }
}

fn repository() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../..")
}

/// The documents the mutations start from, sorted by path so a seed always gives the same run.
fn corpus() -> Vec<(String, String)> {
    let mut found = Vec::new();
    for folder in [
        "tests/fixtures/valid",
        "tests/fixtures/invalid",
        "examples/golden",
    ] {
        let Ok(entries) = std::fs::read_dir(repository().join(folder)) else {
            continue;
        };
        for entry in entries.flatten() {
            let path = ["document.lcl.xml", "document.lcl"]
                .iter()
                .map(|name| entry.path().join(name))
                .find(|path| path.is_file())
                .unwrap_or_default();
            if let Ok(text) = std::fs::read_to_string(&path) {
                found.push((
                    format!("{folder}/{}", entry.file_name().to_string_lossy()),
                    text,
                ));
            }
        }
    }
    found.sort();
    found
}

fn environment(name: &str, default: u64) -> u64 {
    std::env::var(name)
        .ok()
        .and_then(|value| value.parse().ok())
        .unwrap_or(default)
}

/// One mutation of a text, chosen by the random source. It returns the mutated text and a
/// few words that say what it did, for the message of a failure.
fn mutate(text: &str, others: &[(String, String)], random: &mut Random) -> (String, String) {
    let mut lines: Vec<String> = text.split_inclusive('\n').map(str::to_owned).collect();
    if lines.is_empty() {
        lines.push(String::new());
    }
    let at = random.below(lines.len());
    match random.below(10) {
        0 => {
            // A byte flipped, kept as text: a char boundary is found near the place.
            let mut bytes = text.as_bytes().to_vec();
            if bytes.is_empty() {
                return (text.to_owned(), "nothing to flip".into());
            }
            let place = random.below(bytes.len());
            bytes[place] = u8::try_from(random.below(128)).unwrap();
            (
                String::from_utf8_lossy(&bytes).into_owned(),
                format!("byte {place} flipped"),
            )
        }
        1 => {
            lines.remove(at);
            (lines.concat(), format!("line {at} deleted"))
        }
        2 => {
            let copy = lines[at].clone();
            lines.insert(at, copy);
            (lines.concat(), format!("line {at} duplicated"))
        }
        3 => {
            let other = random.below(lines.len());
            lines.swap(at, other);
            (lines.concat(), format!("lines {at} and {other} swapped"))
        }
        4 => {
            lines[at] = format!("  {}", lines[at]);
            (lines.concat(), format!("line {at} indented"))
        }
        5 => {
            let trimmed = lines[at].trim_start_matches(' ').len();
            let start = lines[at].len() - trimmed;
            lines[at].drain(..start);
            (lines.concat(), format!("line {at} unindented"))
        }
        6 => {
            let token = TOKENS[random.below(TOKENS.len())];
            let line = &lines[at];
            let mut place = random.below(line.len() + 1);
            while !line.is_char_boundary(place) {
                place -= 1;
            }
            lines[at] = format!("{}{token}{}", &line[..place], &line[place..]);
            (lines.concat(), format!("{token:?} inserted in line {at}"))
        }
        7 => {
            // A splice: the start of this document and the end of another.
            let (name, other) = &others[random.below(others.len())];
            let theirs: Vec<&str> = other.split_inclusive('\n').collect();
            let from = random.below(theirs.len());
            (
                format!("{}{}", lines[..at].concat(), theirs[from..].concat()),
                format!("lines from {at} replaced by {name} from line {from}"),
            )
        }
        8 => {
            // A block repeated many times: lists and maps grow.
            let end = (at + 1 + random.below(6)).min(lines.len());
            let block = lines[at..end].concat();
            let times = 2 + random.below(50);
            lines.insert(end, block.repeat(times));
            (
                lines.concat(),
                format!("lines {at} to {end} repeated {times} times"),
            )
        }
        _ => {
            // Past a limit: deep nesting, or a long scalar.
            if random.below(2) == 0 {
                let depth = 60 + random.below(40);
                let mut nested = String::new();
                for level in 0..depth {
                    nested.push_str(&"  ".repeat(level));
                    nested.push('k');
                    nested.push_str(&level.to_string());
                    nested.push_str(":\n");
                }
                lines.insert(at, nested);
                (
                    lines.concat(),
                    format!("{depth} levels inserted at line {at}"),
                )
            } else {
                let length = 1_000 + random.below(20_000);
                lines.insert(at, format!("long: {}\n", "x".repeat(length)));
                (
                    lines.concat(),
                    format!("a scalar of {length} bytes at line {at}"),
                )
            }
        }
    }
}

/// What a compilation gives, as text that two runs must give identically.
fn outcome(source: &str) -> (String, Option<String>) {
    let compilation = lcl::compile(source);
    let diagnostics = format!("{:?}", compilation.diagnostics);
    let plan = compilation
        .plan
        .map(|plan| serde_json::to_string(&plan).expect("a plan is written as JSON"));
    (diagnostics, plan)
}

/// The code of the diagnostic that says how many more a document has past the limit.
const LIMIT: &str = "LCL-P017";

/// What a document past the limit of diagnostics shows: the severity of each one in order,
/// and the message of `LCL-P017`, which holds how many more there are.
fn shown(source: &str) -> (Vec<String>, String) {
    let diagnostics = lcl::compile(source).diagnostics;
    let mut severities: Vec<String> = diagnostics
        .iter()
        .map(|diagnostic| diagnostic.severity.as_str().to_owned())
        .collect();
    severities.sort();
    let more = diagnostics
        .iter()
        .find(|diagnostic| diagnostic.code == LIMIT)
        .map(|diagnostic| diagnostic.message.clone())
        .unwrap_or_default();
    (severities, more)
}

fn codes(source: &str) -> Vec<String> {
    let mut found: Vec<String> = lcl::compile(source)
        .diagnostics
        .into_iter()
        .map(|diagnostic| diagnostic.code.to_string())
        .collect();
    found.sort();
    found
}

/// Check one mutant: no panic, the same answer twice, within the budget, and a formatter that
/// keeps the meaning. Returns the time it took, or what is wrong.
fn examine(source: &str) -> Result<Duration, String> {
    let started = Instant::now();
    let first = catch_unwind(|| outcome(source)).map_err(|_| "the compiler panicked".to_owned())?;
    let second = outcome(source);
    if first != second {
        return Err("two compilations gave different answers".into());
    }
    let formatted = catch_unwind(|| lcl::format::format(source))
        .map_err(|_| "the formatter panicked".to_owned())?;
    if let Ok(text) = formatted {
        if lcl::format::format(&text).as_deref() != Ok(text.as_str()) {
            return Err("formatting the formatted text changed it".into());
        }
        let again = outcome(&text);
        if first.1.is_some() && again.1 != first.1 {
            return Err("the formatted text compiles to another plan".into());
        }
        // Putting `lcl` first is the formatter's work (design 4, decision 1). A text without
        // the diagnostic of that order keeps exactly its diagnostics. A text with it loses it,
        // and the passes that it held back then run and may find more.
        let before = codes(source);
        let after = codes(&text);
        if after.iter().any(|code| code == ORDER) {
            return Err("the formatted text still has its version line out of place".into());
        }
        // Past the limit of diagnostics, the ones shown are the first in the order of the
        // text, errors first, and formatting may move a key: the same total and the same
        // severities are what stays.
        let limited = before.iter().any(|code| code == LIMIT);
        if limited && shown(source) != shown(&text) {
            return Err(format!(
                "past the limit, the formatted text shows {:?}, not {:?}",
                shown(&text),
                shown(source)
            ));
        }
        if !limited && !before.iter().any(|code| code == ORDER) && after != before {
            return Err(format!(
                "the formatted text gives the diagnostics {after:?}, not {before:?}"
            ));
        }
    }
    let parsed = catch_unwind(AssertUnwindSafe(|| lcl::parse_bytes(source.as_bytes())));
    if parsed.is_err() {
        return Err("the parser panicked on the bytes".into());
    }
    let elapsed = started.elapsed();
    if elapsed > BUDGET {
        return Err(format!(
            "it took {elapsed:?}, over the budget of {BUDGET:?}"
        ));
    }
    Ok(elapsed)
}

#[test]
fn hostile_mutants_of_every_document_end_in_diagnostics_the_same_way_twice() {
    let documents = corpus();
    assert!(
        documents.len() >= 30,
        "the corpus has {} documents",
        documents.len()
    );
    let iterations = environment("LCL_FUZZ_ITERATIONS", DEFAULT_ITERATIONS);
    let seed = environment("LCL_FUZZ_SEED", DEFAULT_SEED).max(1);
    let mut random = Random(seed);
    // A panic is caught and reported with its mutant: keep the default message quiet.
    let hook = std::panic::take_hook();
    std::panic::set_hook(Box::new(|_| {}));
    // The official asset sets are read once a process, the first time a document imports one:
    // 1,430 icons take about 110 ms in this debug build. Read them into the process's store
    // before the clock starts, so the budget measures a compilation, not the reading of the
    // sets. `check_official` alone reads each set and keeps nothing.
    lcl::assets::check_official().expect("every official set reads");
    for set in lcl::assets::OFFICIAL {
        let _ = (set.assets(), set.version());
    }
    let mut with_a_plan = 0_u64;
    let mut parsed = 0_u64;
    let mut slowest = (Duration::ZERO, 0);
    for iteration in 0..iterations {
        let (name, original) = &documents[random.below(documents.len())];
        let mut text = original.clone();
        let mut steps = Vec::new();
        // One mutation, then each further one half as likely, up to five.
        loop {
            let (next, what) = mutate(&text, &documents, &mut random);
            text = next;
            steps.push(what);
            if steps.len() == 5 || random.below(2) == 0 {
                break;
            }
        }
        let checked = examine(&text);
        if let Ok(elapsed) = checked
            && elapsed > slowest.0
        {
            slowest = (elapsed, text.len());
        }
        if let Err(problem) = checked {
            std::panic::set_hook(hook);
            let file = std::env::temp_dir().join(format!("lcl-fuzz-{seed}-{iteration}.lcl"));
            std::fs::write(&file, &text).expect("the mutant is written");
            panic!(
                "{problem}: mutant {iteration} of seed {seed}, from {name} by {}; written to {}",
                steps.join(", "),
                file.display()
            );
        }
        let codes = codes(&text);
        if codes.iter().all(|code| !code.starts_with("LCL-P")) {
            parsed += 1;
        }
        if lcl::compile(&text).plan.is_some() {
            with_a_plan += 1;
        }
    }
    std::panic::set_hook(hook);
    eprintln!(
        "{iterations} mutants: {parsed} parsed without error, {with_a_plan} compiled to a plan; \
         the slowest took {:?} for {} bytes",
        slowest.0, slowest.1
    );
    // Some mutants must get past the parser and some through every pass, or the run tests
    // the parser's refusals alone. A run of the default seed gives about 22% and 5%.
    assert!(
        parsed * 10 >= iterations,
        "only {parsed} of {iterations} mutants parsed without error"
    );
    assert!(
        with_a_plan * 50 >= iterations,
        "only {with_a_plan} of {iterations} mutants compiled to a plan"
    );
}
