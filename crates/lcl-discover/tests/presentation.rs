//! The expected presentation of the flows of the sample repositories (design 29, Build step
//! 1): the flows the tracer follows, their steps, answers and gaps. The slides of the
//! presentation join this test with the pattern `flows` (Build step 7).

use std::path::{Path, PathBuf};

use lcl_discover::facts::{Argument, Facts, Target};
use lcl_discover::flows::{Flow, FlowKind, Flows, GapKind, Match, StepKind};
use lcl_discover::{Limits, Options, discover};

/// The commit the payment platform was added at, so the flows do not change with each commit.
const REVISION: &str = "076d833c88aebe2da6ed245dddd7b36daf2badcd";

fn sample(name: &str) -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR"))
        .join("../../examples/repositories")
        .join(name)
}

fn read(name: &str) -> (Facts, Flows) {
    let options = Options {
        revision: Some(REVISION.to_owned()),
        ..Options::default()
    };
    let found = discover(&sample(name), &options, &Limits::default()).unwrap();
    (found.facts, found.flows)
}

/// The steps of a flow, each as `<from> -> <to>` by the names of the symbols.
fn path(flow: &Flow) -> Vec<String> {
    let name = |id: &str| id.rsplit('#').next().unwrap_or(id).to_owned();
    flow.steps
        .iter()
        .map(|step| format!("{} -> {}", name(&step.from), name(&step.to)))
        .collect()
}

#[test]
fn every_request_reads_the_body_finds_the_route_and_answers_the_errors() {
    let (_, flows) = read("payment-platform");
    let every = &flows.flows[0];
    assert_eq!(every.id, "flow-every-request");
    assert_eq!(every.kind, FlowKind::EveryRequest);
    assert_eq!(
        path(every),
        [
            "anonymous@34:23 -> readBody",
            "anonymous@41:13 -> route",
            "anonymous@34:23 -> answerError",
            "anonymous@43:13 -> send",
        ]
    );
    // The body too large or not JSON, the method not allowed, the operation that does not
    // exist, and each error by its class.
    assert_eq!(every.answers, [413, 400, 405, 404, 422, 409, 500]);
    assert!(every.gaps.is_empty());
}

#[test]
fn each_operation_is_a_flow_from_its_branch_of_the_dispatch() {
    let (_, flows) = read("payment-platform");
    let ids: Vec<(&str, Match)> = flows
        .flows
        .iter()
        .skip(1)
        .map(|f| (f.id.as_str(), f.matched))
        .collect();
    assert_eq!(
        ids,
        [
            ("flow-create-payment", Match::Matched),
            ("flow-get-payment", Match::Matched),
            ("flow-authorize", Match::Matched),
            ("flow-capture", Match::Matched),
            ("flow-refund", Match::Matched),
        ]
    );
    assert!(flows.unmatched.is_empty());
    // Capture is reached through the dispatch of `change`, and keeps the store and the
    // answers in the flow.
    let capture = flows.flow("flow-capture").unwrap();
    assert_eq!(
        path(capture),
        [
            "anonymous@41:13 -> route",
            "route -> PaymentStore.find",
            "route -> change",
            "change -> capturePayment",
            "route -> PaymentStore.save",
        ]
    );
    assert_eq!(capture.answers, [404, 409, 422]);
    // Create is a branch of `route` on the method, with its store calls in the order they
    // run.
    let create = flows.flow("flow-create-payment").unwrap();
    assert_eq!(
        path(create),
        [
            "anonymous@41:13 -> route",
            "route -> PaymentStore.nextId",
            "route -> createPayment",
            "createPayment -> money",
            "route -> PaymentStore.save",
        ]
    );
    // Reading a payment is an inline branch of `route`, with no function of its own.
    let get = flows.flow("flow-get-payment").unwrap();
    assert_eq!(
        path(get),
        ["anonymous@41:13 -> route", "route -> PaymentStore.find"]
    );
    assert_eq!(get.answers, [404]);
}

#[test]
fn a_guard_reads_the_literal_the_flow_passes() {
    let (facts, flows) = read("payment-platform");
    let capture = flows.flow("flow-capture").unwrap();
    let step = capture
        .steps
        .iter()
        .find(|s| s.to.ends_with("#capturePayment"))
        .unwrap();
    // `requireStatus(payment, "authorized", "capture")` folds into the step of
    // `capturePayment`, and reads "authorized" where its parameter was.
    assert!(step.guards.iter().any(|g| {
        g.compares.as_ref().is_some_and(|c| {
            c.left == "payment.status" && c.right == Argument::Text("authorized".to_owned())
        })
    }));
    // Authorize branches to `failed` or `authorized`.
    let authorize = flows.flow("flow-authorize").unwrap();
    let states: Vec<&str> = authorize
        .steps
        .iter()
        .flat_map(|s| s.transitions.iter())
        .filter_map(|id| facts.transitions.iter().find(|t| t.id == *id))
        .filter(|t| t.field == "status")
        .map(|t| t.to.as_str())
        .collect();
    assert_eq!(states, ["failed", "authorized"]);
}

#[test]
fn the_store_is_a_component_and_the_page_script_a_gap_of_the_coverage() {
    let (facts, flows) = read("payment-platform");
    // `PaymentStore`, a class over a `Map`, is code: no step is a store by rule.
    assert!(
        flows
            .flows
            .iter()
            .flat_map(|f| f.steps.iter())
            .all(|s| s.kind == StepKind::Call)
    );
    assert!(facts.stores.is_empty());
    // The script of the checkout page is written in a string, and no analyzer reads it.
    assert_eq!(facts.embedded.len(), 1);
    assert_eq!(facts.embedded[0].language, "javascript");
    assert_eq!(facts.embedded[0].place.path, "src/page.ts");
}

#[test]
fn the_routes_of_the_library_are_forty_flows_with_no_gap() {
    let (_, flows) = read("lending-library");
    assert_eq!(flows.flows.len(), 41);
    let every = &flows.flows[0];
    assert_eq!(every.kind, FlowKind::EveryRequest);
    // The router hands each request to the handler of its route.
    assert!(every.steps.iter().any(|s| s.kind == StepKind::Routes));
    assert!(
        flows
            .flows
            .iter()
            .skip(1)
            .all(|f| f.matched == Match::Code && f.gaps.is_empty())
    );
    let returned = flows.flow("flow-give-back").unwrap();
    assert_eq!(returned.path.as_deref(), Some("/loans/{id}/return"));
    assert_eq!(
        path(returned),
        [
            "giveBack -> Library.findLoan",
            "giveBack -> returnLoan",
            "giveBack -> Library.findBook",
            "giveBack -> receiveBook",
            "giveBack -> Library.saveBook",
            "giveBack -> Library.findMember",
            "giveBack -> chargeFine",
            "giveBack -> Library.saveMember",
            "giveBack -> Library.saveLoan",
        ]
    );
    assert_eq!(returned.answers, [404, 409]);
}

#[test]
fn a_walk_ends_in_a_gap_where_it_cannot_go_on() {
    let folder = std::env::temp_dir()
        .join(format!("lcl-discover-gaps-{}", std::process::id()))
        .join("gaps");
    let _ = std::fs::remove_dir_all(&folder);
    std::fs::create_dir_all(folder.join("src")).unwrap();
    std::fs::write(
        folder.join("src/app.ts"),
        r#"import { render } from "./view.js";
import { Router } from "./router.ts";

const app = new Router();

export function first(handlers: Record<string, () => void>): void {
  handlers.get();
  render();
  second();
}

export function second(): void {
  first({});
}

app.get("/first", first);
"#,
    )
    .unwrap();
    std::fs::write(
        folder.join("src/router.ts"),
        "export class Router {\n  get(path: string, handler: unknown): void {}\n}\n",
    )
    .unwrap();
    let options = Options {
        revision: Some(REVISION.to_owned()),
        ..Options::default()
    };
    let found = discover(&folder, &options, &Limits::default()).unwrap();
    let flow = found.flows.flow("flow-first").unwrap();
    let gaps: Vec<(GapKind, &str)> = flow
        .gaps
        .iter()
        .map(|g| (g.kind, g.callee.as_str()))
        .collect();
    assert_eq!(
        gaps,
        [
            (GapKind::Unresolved, "get"),
            (GapKind::OutsideCoverage, "render"),
            (GapKind::Cycle, "first"),
        ]
    );
    // The call into a file no analyzer read is a library of a relative path.
    assert!(
        found.facts.calls.iter().any(|c| c.callee == "render"
            && matches!(&c.target, Target::Library(l) if l.starts_with("./")))
    );
}

#[test]
fn the_flows_of_the_sample_are_kept_beside_this_test() {
    let (_, flows) = read("payment-platform");
    let kept = Path::new(env!("CARGO_MANIFEST_DIR")).join("tests/payment-platform/flows.json");
    let text = flows.to_json();
    if std::env::var_os("LCL_WRITE_DISCOVERY").is_some() {
        std::fs::write(&kept, &text).unwrap();
    }
    let expected = std::fs::read_to_string(&kept).unwrap();
    assert_eq!(
        text, expected,
        "run with LCL_WRITE_DISCOVERY=1 to write it again"
    );
}
