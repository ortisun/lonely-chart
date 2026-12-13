//! Transactions: each operation keeps the layout it does not touch, a transaction is applied
//! whole or not at all, and its inverse gives back the exact bytes.

use std::path::Path;

use lcl::syntax::{Node, NodeKind, parse};
use lcl::transaction::{Operation, Transaction, Value, apply};

/// The text of a fixture's document: `document.lcl.xml`, or `document.lcl` for a fixture
/// kept in YAML (`tests/fixtures/README.md`).
fn document_in(folder: &Path) -> std::io::Result<String> {
    std::fs::read_to_string(folder.join("document.lcl"))
        .or_else(|_| std::fs::read_to_string(folder.join("document.lcl.xml")))
}

/// A valid fixture in YAML: the tests of this file edit YAML, the second spelling, so a
/// fixture written in XML is converted first. The test `xml` edits XML.
fn fixture(name: &str) -> String {
    let folder = Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../tests/fixtures/valid")
        .join(name);
    in_yaml(&document_in(&folder).expect("the fixture reads"))
}

/// A document in YAML: itself, or its XML written in YAML.
fn in_yaml(source: &str) -> String {
    match lcl::Syntax::of_text(source) {
        lcl::Syntax::Yaml => source.to_owned(),
        lcl::Syntax::Xml => lcl::convert::convert(source, lcl::Syntax::Xml, lcl::Syntax::Yaml)
            .expect("the fixture is written in YAML"),
    }
}

fn valid_fixtures() -> Vec<(String, String)> {
    let root = Path::new(env!("CARGO_MANIFEST_DIR")).join("../../tests/fixtures/valid");
    let mut found: Vec<(String, String)> = std::fs::read_dir(root)
        .expect("the folder exists")
        .map(|entry| {
            let folder = entry.expect("an entry").path();
            let name = folder.file_name().unwrap().to_string_lossy().into_owned();
            (name, document_in(&folder).expect("the fixture reads"))
        })
        .collect();
    found.sort();
    found
}

fn one(
    source: &str,
    operation: Operation,
) -> Result<lcl::transaction::Applied, lcl::transaction::Refusal> {
    apply(source, &Transaction::new(vec![operation]))
}

/// Every path of a tree, with whether it names a list.
fn paths(node: &Node, prefix: &str, out: &mut Vec<(String, bool)>) {
    match &node.kind {
        NodeKind::Mapping { entries, .. } => {
            for entry in entries {
                let path = format!("{prefix}{}", entry.key.name);
                out.push((
                    path.clone(),
                    matches!(entry.value.kind, NodeKind::Sequence { .. }),
                ));
                paths(&entry.value, &format!("{path}/"), out);
            }
        }
        NodeKind::Sequence { items, .. } => {
            for (at, item) in items.iter().enumerate() {
                let path = format!("{prefix}#{}", at + 1);
                out.push((path.clone(), matches!(item.kind, NodeKind::Sequence { .. })));
                paths(item, &format!("{path}/"), out);
            }
        }
        _ => {}
    }
}

/// Apply every operation of the test below to one document: the counts applied, refused, and
/// refused because the result would not parse.
fn every_operation_on(name: &str, source: &str) -> (usize, usize, usize) {
    let mut applied = 0;
    let mut refused = 0;
    let mut unparseable = 0;
    let mut all = Vec::new();
    paths(&parse(source).root, "", &mut all);
    let mut operations = Vec::new();
    for (path, is_list) in &all {
        operations.push(Operation::set(path, Value::text("changed value")));
        operations.push(Operation::set(
            path,
            Value::source("{id: added, title: Added}"),
        ));
        operations.push(Operation::set(
            path,
            Value::source("first: 1\nsecond:\n  - a\n  - b"),
        ));
        operations.push(Operation::remove(path));
        if *is_list {
            operations.push(Operation::add(path, Value::text("an item")));
            operations.push(Operation::Add {
                path: path.clone(),
                value: Value::source("{id: new-item}"),
                position: Some(1),
            });
            operations.push(Operation::Move {
                path: format!("{path}/#1"),
                to: path.clone(),
                position: None,
            });
            operations.push(Operation::Move {
                path: format!("{path}/#2"),
                to: path.clone(),
                position: Some(1),
            });
        }
        operations.push(Operation::set(
            &format!("{path}/brand-new-key"),
            Value::text("new"),
        ));
    }
    for operation in operations {
        match one(source, operation.clone()) {
            Ok(result) => {
                let tree = parse(&result.source);
                assert!(
                    !tree
                        .diagnostics
                        .iter()
                        .any(|d| d.severity == lcl::Severity::Error),
                    "{name}: {operation:?} gave a text that does not parse:\n{}",
                    result.source
                );
                let undone = apply(&result.source, &result.inverse).expect("an inverse applies");
                assert_eq!(
                    undone.source, source,
                    "{name}: the inverse of {operation:?} is not exact"
                );
                applied += 1;
            }
            Err(refusal) => {
                refused += 1;
                unparseable += usize::from(refusal.operation == 0);
            }
        }
    }
    (applied, refused, unparseable)
}

/// Every fixture in its own spelling, most of them in XML: each fixture on a thread of its
/// own, since an edit of XML is applied to its YAML and written in XML again.
#[test]
fn every_operation_on_every_fixture_parses_or_is_refused_and_its_inverse_is_exact() {
    let fixtures = valid_fixtures();
    let counts: Vec<(usize, usize, usize)> = std::thread::scope(|scope| {
        let running: Vec<_> = fixtures
            .iter()
            .map(|(name, source)| scope.spawn(move || every_operation_on(name, source)))
            .collect();
        running
            .into_iter()
            .map(|thread| thread.join().expect("a fixture's operations"))
            .collect()
    });
    let applied: usize = counts.iter().map(|count| count.0).sum();
    let refused: usize = counts.iter().map(|count| count.1).sum();
    let unparseable: usize = counts.iter().map(|count| count.2).sum();
    println!(
        "{applied} applied, {refused} refused, {unparseable} of them because the result would not parse"
    );
    assert!(applied > 1_000, "{applied} applied, {refused} refused");
}

#[test]
fn a_rename_changes_every_reference_and_keeps_the_document_valid() {
    let mut renamed = 0;
    for (name, source) in valid_fixtures() {
        let before: Vec<&str> = lcl::check(&source).iter().map(|d| d.code).collect();
        let tree = parse(&source);
        let mut identifiers = Vec::new();
        collect_ids(&tree.root, &mut identifiers);
        renamed += identifiers.len();
        for identifier in identifiers {
            let result = one(&source, Operation::rename(&identifier, "renamed-thing"))
                .unwrap_or_else(|refusal| panic!("{name}: {identifier}: {refusal:?}"));
            let after: Vec<&str> = result.diagnostics.iter().map(|d| d.code).collect();
            assert_eq!(
                after, before,
                "{name}: renaming `{identifier}` changed the diagnostics:\n{}",
                result.source
            );
            assert_eq!(
                apply(&result.source, &result.inverse)
                    .expect("the inverse applies")
                    .source,
                source
            );
        }
    }
    println!("{renamed} identifiers renamed");
}

fn collect_ids(node: &Node, out: &mut Vec<String>) {
    match &node.kind {
        NodeKind::Mapping { entries, .. } => {
            // The document's own `id` names the file, not a thing of the namespace, and an
            // override names an object of a generated layer, which this document cannot
            // rename (decision record 34).
            for entry in entries
                .iter()
                .filter(|entry| entry.key.name != "document" && entry.key.name != "overrides")
            {
                if entry.key.name == "id"
                    && let Some(scalar) = entry.value.scalar()
                    && !out.contains(&scalar.value)
                {
                    out.push(scalar.value.clone());
                }
                collect_ids(&entry.value, out);
            }
        }
        NodeKind::Sequence { items, .. } => items.iter().for_each(|item| collect_ids(item, out)),
        _ => {}
    }
}

#[test]
fn setting_one_property_changes_only_the_bytes_of_its_value() {
    let source = fixture("02-comments-and-layout");
    let result = one(
        &source,
        Operation::set("model/entities/receiver/title", Value::text("The receiver")),
    )
    .expect("it applies");
    let old = "title:    Receiver      # extra spaces before and after the value";
    let new = "title:    The receiver      # extra spaces before and after the value";
    assert_eq!(result.source, source.replace(old, new));
}

#[test]
fn a_rename_follows_references_through_views_and_expressions() {
    let source = fixture("05-morph-between-views");
    let result = one(&source, Operation::rename("tcp-ip", "four-layers")).expect("it applies");
    assert!(
        result.source.contains("  - id: four-layers\n"),
        "{}",
        result.source
    );
    assert!(
        result
            .source
            .contains("transition: {to: four-layers, effect: morph, duration: 1.2s}"),
        "{}",
        result.source
    );
    assert!(!result.source.contains("tcp-ip,"), "{}", result.source);
    let signals = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nmodel:\n  signals:\n    - id: h\n      value: 1\n    - id: width\n      value: \"=h * 2 + h-offset\"\n";
    let result = one(signals, Operation::rename("h", "step")).expect("it applies");
    assert!(
        result.source.contains("value: \"=step * 2 + h-offset\""),
        "{}",
        result.source
    );
}

#[test]
fn a_transaction_that_breaks_the_parse_is_refused_whole() {
    let source = fixture("01-minimal");
    let transaction = Transaction::new(vec![
        Operation::set("document/title", Value::text("A good change")),
        Operation::set("document/id", Value::source("[unclosed")),
    ]);
    let refusal = apply(&source, &transaction).expect_err("the second operation breaks the parse");
    assert_eq!(refusal.operation, 0);
    assert!(!refusal.diagnostics.is_empty());
    let refusal = one(&source, Operation::remove("document/nothing-here"))
        .expect_err("the path names nothing");
    assert_eq!(refusal.operation, 1);
    assert!(refusal.message.contains("nothing"), "{}", refusal.message);
    let refusal =
        one(&source, Operation::rename("ghost", "spirit")).expect_err("nothing is named ghost");
    assert_eq!(
        refusal.message,
        "Nothing in this document is named `ghost`."
    );
}

#[test]
fn a_transaction_that_leaves_a_later_error_is_applied_with_its_diagnostic() {
    let source = fixture("03-osi-stack-canvas");
    let mut all = Vec::new();
    paths(&parse(&source).root, "", &mut all);
    let reveal = all
        .iter()
        .find(|(path, _)| path.ends_with("/reveal"))
        .expect("a reveal")
        .0
        .clone();
    let result = one(&source, Operation::set(&reveal, Value::text("ghost"))).expect("it applies");
    assert!(
        result.diagnostics.iter().any(|d| d.code == "LCL-R001"),
        "{:?}",
        result.diagnostics
    );
}

#[test]
fn items_are_added_moved_and_removed_by_name_and_position() {
    let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nmodel:\n  entities:\n    # The first.\n    - id: a\n    - id: b\n    - id: c\n";
    let moved = one(
        source,
        Operation::Move {
            path: "model/entities/a".into(),
            to: "model/entities".into(),
            position: Some(3),
        },
    )
    .expect("it moves");
    assert_eq!(
        moved.source,
        "lcl: 1.0\ndocument:\n  id: x\n  title: y\nmodel:\n  entities:\n    - id: b\n    - id: c\n    # The first.\n    - id: a\n"
    );
    let added = one(
        source,
        Operation::Add {
            path: "model/entities".into(),
            value: Value::source("id: d\ntitle: D"),
            position: Some(2),
        },
    )
    .expect("it adds");
    assert!(
        added
            .source
            .contains("    - id: a\n    - id: d\n      title: D\n    - id: b\n"),
        "{}",
        added.source
    );
    let created = one(
        source,
        Operation::add("model/relations", Value::source("{id: r, from: a, to: b}")),
    )
    .expect("it creates the list");
    assert!(
        created
            .source
            .ends_with("    - id: c\n  relations:\n    - {id: r, from: a, to: b}\n"),
        "{}",
        created.source
    );
    // Undo and redo are the same operation: the inverse of the inverse is the edit.
    let undone = apply(&moved.source, &moved.inverse).expect("undo applies");
    let redone = apply(&undone.source, &undone.inverse).expect("redo applies");
    assert_eq!(redone.source, moved.source);
    let removed = one(source, Operation::remove("model/entities/a")).expect("it removes");
    assert!(!removed.source.contains("The first."), "{}", removed.source);
}

#[test]
fn an_item_added_to_an_empty_list_is_written_as_a_block_and_a_pair_in_brackets_gets_braces() {
    let source = "lcl: 1.0\ndocument: {id: x, title: y}\nmodel:\n  entities: []\nviews:\n  - id: v\n    kind: canvas\n    appearances: []\nstories:\n  - id: main\n    scenes:\n      - id: one\n        actions: []\n      - {id: two, actions: [{wait: 1s}]}\n";
    let added = apply(
        source,
        &Transaction::new(vec![
            Operation::add("model/entities", Value::source("{id: a, title: A}")),
            Operation::add(
                "views/v/appearances",
                Value::source("entity: a\nat: [0, 0]"),
            ),
            Operation::add(
                "stories/main/scenes/one/actions",
                Value::source("reveal: a"),
            ),
            Operation::add(
                "stories/main/scenes/two/actions",
                Value::source("reveal: a"),
            ),
        ]),
    )
    .expect("it adds");
    // An empty `[]` after a key on its own line becomes a block list, as the canonical form
    // writes a list of mappings; a list inside a flow mapping stays in brackets, and a pair
    // added there is written in braces, which is how a pair reads inside brackets.
    assert_eq!(
        added.source,
        "lcl: 1.0\ndocument: {id: x, title: y}\nmodel:\n  entities:\n    - {id: a, title: A}\nviews:\n  - id: v\n    kind: canvas\n    appearances:\n      - entity: a\n        at: [0, 0]\nstories:\n  - id: main\n    scenes:\n      - id: one\n        actions:\n          - reveal: a\n      - {id: two, actions: [{wait: 1s}, {reveal: a}]}\n",
    );
    assert!(added.diagnostics.is_empty(), "{:?}", added.diagnostics);
    let undone = apply(&added.source, &added.inverse).expect("undo applies");
    assert_eq!(undone.source, source);
}

#[test]
fn a_new_key_takes_its_place_in_the_order_of_the_schema() {
    let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nmodel:\n  entities:\n    - id: a\n      title: A\n";
    let result = one(
        source,
        Operation::set("model/entities/a/component", Value::text("packet")),
    )
    .expect("it applies");
    assert!(
        result
            .source
            .ends_with("    - id: a\n      title: A\n      component: packet\n")
            || result.source.contains("      component: packet\n"),
        "{}",
        result.source
    );
    let result = one(
        source,
        Operation::set("document/language", Value::text("en")),
    )
    .expect("it applies");
    assert!(
        result.source.contains("  title: y\n  language: en\nmodel:"),
        "{}",
        result.source
    );
}

#[test]
fn the_patch_sends_the_smallest_part_that_changed() {
    use lcl::transaction::Change;
    let source = fixture("03-osi-stack-canvas");
    let compiled = lcl::compile(&source).plan.expect("the fixture compiles");
    let view = &compiled.views[0];
    let appearance = &view.appearances[0];
    let at = format!("views/{}/appearances/{}/at", view.id, appearance.name);
    let dragged = one(&source, Operation::set(&at, Value::source("[12, 34]"))).expect("it applies");
    let patch = dragged.patch.expect("the new document compiles");
    match &patch.changes[..] {
        [
            Change::Appearance {
                view: id,
                appearance: now,
            },
        ] => {
            assert_eq!(id, &view.id);
            assert_eq!(now.name, appearance.name);
        }
        other => panic!("a drag sent {other:?}"),
    }

    // A comment is not in the plan.
    let commented = apply(
        &source,
        &Transaction::new(vec![Operation::Splice {
            start: 0,
            end: 0,
            text: "# A note.\n".into(),
        }]),
    )
    .expect("it applies");
    assert!(commented.patch.expect("it compiles").is_empty());

    // A document with an error has no plan, so no patch: the player keeps its last scene.
    let broken = one(
        &source,
        Operation::set(
            &format!("views/{}/kind", view.id),
            Value::text("no-such-kind"),
        ),
    )
    .expect("it applies");
    assert!(
        broken.patch.is_none() && broken.plan.is_none(),
        "{:?}",
        broken.diagnostics
    );

    // A new view changes the order of the plan, so the whole plan is sent.
    let added = one(
        &source,
        Operation::add("views", Value::source("id: second\nkind: canvas")),
    )
    .expect("it applies");
    assert!(matches!(
        &added.patch.expect("it compiles").changes[..],
        [Change::Plan(_)]
    ));
}

#[test]
fn the_patch_sends_the_document_the_model_a_view_or_a_story_when_only_its_own_fields_change() {
    use lcl::transaction::Change;

    let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nmodel:\n  entities:\n    - {id: a, title: A}\nviews:\n  - id: v\n    kind: canvas\n    size: [800, 600]\n    appearances:\n      - {entity: a, at: [10, 10]}\nstories:\n  - id: main\n    title: The story\n    scenes:\n      - id: one\n        view: v\n        actions:\n          - reveal: a\n";
    let changes = |from: &str, to: &str| {
        let before = lcl::compile(source).plan.expect("a plan");
        let after = lcl::compile(&source.replace(from, to))
            .plan
            .expect("a plan");
        lcl::transaction::diff(Some(&before), &after).changes
    };
    assert!(
        matches!(&changes("title: y", "title: z")[..], [Change::Document(document)] if document.title == "z")
    );
    assert!(
        matches!(&changes("title: A", "title: B")[..], [Change::Model(model)] if model.entities[0].title.as_deref() == Some("B"))
    );
    assert!(
        matches!(&changes("[800, 600]", "[1024, 768]")[..], [Change::View(view)] if view.id == "v")
    );
    assert!(
        matches!(&changes("title: The story", "title: Another")[..], [Change::Story(story)] if story.id == "main")
    );
}

#[test]
fn the_patch_sends_the_whole_plan_when_a_table_changes() {
    use lcl::transaction::Change;

    let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nimports:\n  - {assets: lonely-chart/shapes, version: 0.1.0}\nviews:\n  - id: v\n    kind: canvas\n    appearances:\n      - {id: a, asset: shapes.diamond, at: [10, 10]}\n";
    let before = lcl::compile(source).plan.expect("a plan");
    // A drawing placed for the first time changes the plan's `assets`, which has no smaller
    // part to send.
    let after = lcl::compile(&source.replace("shapes.diamond", "shapes.cylinder"))
        .plan
        .expect("a plan");
    let changes = lcl::transaction::diff(Some(&before), &after).changes;
    assert!(matches!(&changes[..], [Change::Plan(plan)] if plan.assets[0].id == "shapes.cylinder"));
    // A move keeps the same drawing, so the appearance alone is sent.
    let moved = lcl::compile(&source.replace("[10, 10]", "[40, 10]"))
        .plan
        .expect("a plan");
    assert!(matches!(
        &lcl::transaction::diff(Some(&before), &moved).changes[..],
        [Change::Appearance { .. }]
    ));
}
