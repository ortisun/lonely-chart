//! The capture of the running sample (decision record 48): its checkout page is loaded by a
//! headless Chromium inside the sandbox, and a click on `pay` is seen sending the three
//! operations of a payment. Each test needs Node.js, the sandbox of the system and the
//! headless shell of Chrome for Testing; without them it is skipped, unless
//! `LONELY_CHART_CAPTURE_REQUIRED` is set, as in continuous integration, where it fails.

use std::path::{Path, PathBuf};
use std::time::Duration;

use lcl_discover::explore::capture::{Browser, Request};
use lcl_discover::explore::{self, Limits};
use lcl_discover::sandbox::{Sandbox, on_path};
use lcl_discover::{Options, discover};

const REVISION: &str = "076d833c88aebe2da6ed245dddd7b36daf2badcd";

fn sample() -> PathBuf {
    Path::new(env!("CARGO_MANIFEST_DIR")).join("../../examples/repositories/payment-platform")
}

/// The browser, when Node.js, the sandbox and the browser are here; otherwise the test is
/// skipped, or fails where they are required.
fn ready() -> Option<Browser> {
    let browser = Browser::find(None).ok();
    let found = on_path("node").is_some() && Sandbox::find().is_ok() && browser.is_some();
    if !found {
        assert!(
            std::env::var_os("LONELY_CHART_CAPTURE_REQUIRED").is_none(),
            "Node.js, the sandbox and the headless shell of Chrome for Testing are required here, and one is missing"
        );
        eprintln!("skipped: Node.js, the sandbox or the browser is missing");
        return None;
    }
    browser
}

/// The layer of the sample, with the Mermaid files its views name.
fn layer() -> (String, Vec<(String, String)>) {
    let options = Options {
        revision: Some(REVISION.to_owned()),
        ..Options::default()
    };
    let found = discover(&sample(), &options, &lcl_discover::Limits::default()).unwrap();
    (found.document, found.diagrams)
}

#[test]
fn a_click_on_pay_is_seen_sending_the_three_operations_of_a_payment() {
    let Some(browser) = ready() else {
        return;
    };
    let (layer, diagrams) = layer();
    let prepared = explore::prepare(&sample(), &layer, Some(REVISION)).unwrap();
    let request = Request {
        browser: &browser,
        pages: vec!["/".to_owned()],
        pictures: "generated/captures".to_owned(),
        time: Duration::from_secs(120),
    };
    let captured = prepared
        .capture(&layer, &request, &Limits::default())
        .unwrap();
    assert!(
        captured.browser.starts_with("HeadlessChrome/"),
        "{}",
        captured.browser
    );
    assert_eq!(
        captured.pictures.len(),
        1,
        "{:#?} unmatched {}",
        captured.skipped,
        captured.unmatched
    );
    let picture = &captured.pictures[0];
    assert_eq!(picture.path, "generated/captures/root.png");
    assert_eq!(picture.width, 2560, "1280 pixels of the page, twice");
    assert!(picture.bytes.starts_with(b"\x89PNG"));
    let pay = captured
        .seen
        .iter()
        .find(|seen| seen.selector.as_deref() == Some("[data-test=\"pay\"]"))
        .unwrap_or_else(|| panic!("{:#?}", captured.skipped));
    assert_eq!(pay.id, "capture-root-pay");
    assert_eq!(pay.path, "src/page.ts");
    assert_eq!(
        pay.requests,
        [
            "POST /payments",
            "POST /payments/{id}/authorize",
            "POST /payments/{id}/capture"
        ]
    );
    assert_eq!(
        pay.cited_by,
        ["create-payment", "authorize-payment", "capture-payment"]
    );
    let [x, y, w, h] = pay.region;
    assert!(w > 0 && h > 0 && x + w <= picture.width && y + h <= picture.height);
    assert_eq!(captured.blocked, 0);

    // The layer gains the record, cited by the three entities, and compiles.
    assert!(
        captured
            .layer
            .contains(r#"<capture id="capture-root-pay" claim="observed""#),
        "{}",
        captured.layer
    );
    let compiled = lcl::compile_in(
        &captured.layer,
        &Pictures(vec!["generated/captures/root.png".to_owned()], diagrams),
    );
    assert!(
        compiled.diagnostics.is_empty(),
        "{:?}",
        compiled.diagnostics
    );
    let plan = compiled.plan.unwrap();
    for entity in ["create-payment", "authorize-payment", "capture-payment"] {
        let entity = plan.model.entities.iter().find(|e| e.id == entity).unwrap();
        assert!(entity.evidence.contains(&"capture-root-pay".to_owned()));
    }

    // A second capture replaces the first, and leaves the layer as it was.
    let again = prepared
        .capture(&captured.layer, &request, &Limits::default())
        .unwrap();
    assert_eq!(again.layer, captured.layer);
    assert!(again.removed.is_empty());
}

/// A package that holds the pictures it lists and the Mermaid files the layer's views name.
struct Pictures(Vec<String>, Vec<(String, String)>);

impl lcl::resolution::Package for Pictures {
    fn contains(&self, path: &str) -> bool {
        self.0.iter().any(|known| known == path) || self.1.iter().any(|(known, _)| known == path)
    }

    fn text(&self, path: &str, _limit: usize) -> lcl::resolution::Text {
        self.1
            .iter()
            .find(|(known, _)| known == path)
            .map_or(lcl::resolution::Text::NotGiven, |(_, text)| {
                lcl::resolution::Text::Read(text.clone())
            })
    }
}
