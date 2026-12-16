//! The recipes of design 29 (Build step 6) on the two sample repositories: which views each
//! one draws, what they hold, and that every Mermaid file reads with the compiler's reader.

use std::path::{Path, PathBuf};

use lcl_discover::recipes::{self, Drawn, Part, View};
use lcl_discover::{Discovery, Limits, Options, discover};

/// The commit the payment sample was added at, so the layer does not change with each commit.
const REVISION: &str = "076d833c88aebe2da6ed245dddd7b36daf2badcd";

fn sample(name: &str) -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../examples/repositories")
        .join(name)
}

fn discovered(name: &str) -> Discovery {
    let options = Options {
        revision: Some(REVISION.to_owned()),
        ..Options::default()
    };
    discover(&sample(name), &options, &Limits::default()).unwrap()
}

fn drawn(found: &Discovery) -> Vec<Drawn> {
    recipes::draw(&found.facts, &found.flows)
}

fn ids(views: &[Drawn]) -> Vec<&str> {
    views.iter().map(|view| view.id.as_str()).collect()
}

fn view<'a>(views: &'a [Drawn], id: &str) -> &'a Drawn {
    views
        .iter()
        .find(|view| view.id == id)
        .unwrap_or_else(|| panic!("no view `{id}` in {:?}", ids(views)))
}

fn entities(view: &Drawn) -> Vec<&str> {
    view.entities.iter().map(|e| e.id.as_str()).collect()
}

fn mermaid(view: &Drawn) -> &str {
    match &view.view {
        View::Mermaid { text } => text,
        View::Canvas => panic!("`{}` is a canvas", view.id),
    }
}

#[test]
fn the_payment_sample_gets_every_kind_of_view_in_the_order_of_the_recipes() {
    let views = drawn(&discovered("payment-platform"));
    assert_eq!(
        ids(&views),
        [
            "map",
            "record-payment",
            "states-payment-status",
            "every-request",
            "sequence-create-payment",
            "sequence-authorize",
            "sequence-capture",
            "sequence-refund",
            "decision-authorize",
            "decision-capture",
            "decision-refund",
        ]
    );
}

#[test]
fn the_map_draws_each_module_and_who_calls_whom() {
    let views = drawn(&discovered("payment-platform"));
    let map = view(&views, "map");
    assert_eq!(map.view, View::Canvas);
    assert_eq!(
        entities(map),
        [
            "module-src-config",
            "module-src-issuer",
            "module-src-main",
            "module-src-money",
            "module-src-payments",
            "module-src-server",
            "module-src-store",
        ]
    );
    let calls: Vec<(&str, &str)> = map
        .relations
        .iter()
        .map(|r| (r.from.as_str(), r.to.as_str()))
        .collect();
    assert!(calls.contains(&("module-src-server", "module-src-payments")));
    assert!(calls.contains(&("module-src-payments", "module-src-issuer")));
    // A module never calls itself on the map: a call inside a module is no arrow.
    assert!(calls.iter().all(|(from, to)| from != to));
}

#[test]
fn the_record_draws_the_record_the_flows_change_and_the_record_it_holds() {
    let views = drawn(&discovered("payment-platform"));
    let record = view(&views, "record-payment");
    assert_eq!(entities(record), ["payment-record", "money-record"]);
    let holds = &record.relations[0];
    assert_eq!(
        (holds.from.as_str(), holds.to.as_str()),
        ("payment-record", "money-record")
    );
    let shown: Vec<&str> = record
        .appearances
        .iter()
        .filter_map(|a| a.text.as_deref())
        .collect();
    assert_eq!(
        shown,
        [
            "Payment: id, status, money, captured, refunded",
            "Money: amount, currency"
        ]
    );
}

#[test]
fn the_states_draw_each_value_of_the_field_and_each_transition_with_its_flow() {
    let views = drawn(&discovered("payment-platform"));
    let states = view(&views, "states-payment-status");
    assert_eq!(
        entities(states),
        [
            "payment-status-created",
            "payment-status-failed",
            "payment-status-authorized",
            "payment-status-captured",
            "payment-status-refunded",
        ]
    );
    let made: Vec<(&str, &str, &str)> = states
        .relations
        .iter()
        .map(|r| (r.from.as_str(), r.to.as_str(), r.label.as_str()))
        .collect();
    assert!(made.contains(&(
        "payment-status-created",
        "payment-status-authorized",
        "authorize"
    )));
    assert!(made.contains(&(
        "payment-status-created",
        "payment-status-failed",
        "authorize"
    )));
    assert!(made.contains(&(
        "payment-status-captured",
        "payment-status-refunded",
        "refund"
    )));
}

#[test]
fn every_request_draws_the_shared_path_and_the_answer_of_each_error() {
    let views = drawn(&discovered("payment-platform"));
    let text = mermaid(view(&views, "every-request"));
    assert!(text.starts_with("sequenceDiagram\n"), "{text}");
    for answer in [
        "422 for a MoneyError",
        "409 or 422 for a PaymentError",
        "404 from route",
    ] {
        assert!(text.contains(answer), "{answer} is not in\n{text}");
    }
}

#[test]
fn a_sequence_writes_each_guard_on_its_message_and_binds_its_participants() {
    let views = drawn(&discovered("payment-platform"));
    let sequence = view(&views, "sequence-authorize");
    let text = mermaid(sequence);
    assert!(
        text.contains("m_src_server_ts->>m_src_payments_ts: authorizePayment, only if payment.status is created"),
        "{text}"
    );
    // Every participant is the module's entity, the same as on the map, so it morphs.
    let bound: Vec<&str> = sequence
        .appearances
        .iter()
        .filter_map(|a| match &a.part {
            Part::Entity(id) => Some(id.as_str()),
            Part::Relation(_) => None,
        })
        .collect();
    let map = view(&views, "map");
    assert!(
        bound.iter().all(|id| entities(map).contains(id)),
        "{bound:?}"
    );
    assert_eq!(bound.len(), 5);
}

#[test]
fn a_decision_draws_the_refusals_and_the_branch_to_each_outcome() {
    let views = drawn(&discovered("payment-platform"));
    let text = mermaid(view(&views, "decision-authorize"));
    assert!(text.starts_with("flowchart TD\n"), "{text}");
    assert!(text.contains("payment.status is created?"), "{text}");
    assert!(
        text.contains("refused: PaymentError invalid_transition"),
        "{text}"
    );
    assert!(text.contains("answer.approved?"), "{text}");
    assert!(
        text.contains("status: failed") && text.contains("status: authorized"),
        "{text}"
    );
    // A flow with neither two refusals nor two outcomes has no decision.
    assert!(!ids(&views).contains(&"decision-create-payment"));
}

#[test]
fn every_mermaid_file_of_both_samples_reads_with_the_compilers_reader() {
    for name in ["payment-platform", "lending-library"] {
        let views = drawn(&discovered(name));
        let mut read = 0;
        for view in &views {
            let View::Mermaid { text } = &view.view else {
                continue;
            };
            let reading = lcl::mermaid::read(text);
            assert!(
                reading.diagram.is_some() && reading.findings.is_empty(),
                "{name} {}: {:?}\n{text}",
                view.id,
                reading.findings
            );
            read += 1;
        }
        assert!(read > 0, "{name} draws no Mermaid file");
    }
}

#[test]
fn the_lending_library_draws_a_record_and_states_for_each_of_its_three_records() {
    let found = discovered("lending-library");
    let views = drawn(&found);
    for record in ["book", "loan", "member"] {
        view(&views, &format!("record-{record}"));
        view(&views, &format!("states-{record}-status"));
    }
    // Its layer, with the Mermaid files beside it, compiles with no diagnostic.
    assert!(found.diagrams.len() > 30, "{}", found.diagrams.len());
}

#[test]
fn the_views_are_the_same_when_discovery_runs_twice() {
    let first = drawn(&discovered("payment-platform"));
    let second = drawn(&discovered("payment-platform"));
    assert_eq!(first, second);
}
