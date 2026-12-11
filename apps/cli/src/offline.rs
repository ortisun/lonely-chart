//! The offline file: one HTML page that holds the player and the plan of one document, and
//! plays with no network.
//!
//! The template is the player built by `packages/player/scripts/offline.mjs` (`pnpm offline`),
//! committed in `apps/cli/assets/offline-player.html`; `pnpm offline:check` fails when it
//! differs from the player. Its content security policy allows only its own script and style
//! sheet, so the page makes no request.

/// The built player, with one marker for the title and one for the plan.
const TEMPLATE: &str = include_str!("../assets/offline-player.html");

/// The marker of the title, inside `<title>`.
const TITLE_MARKER: &str = "<!--lonely-chart:title-->";

/// The marker of the plan, inside `<script id="lc-plan" type="application/json">`.
const PLAN_MARKER: &str = "<!--lonely-chart:plan-->";

/// The offline page of a plan: the template with the title and the plan in place.
///
/// The title is escaped as HTML text. In the plan every `<` becomes `\u003c`, which JSON
/// reads as the same character, so that no text of the document can end the element that
/// holds the plan, or open a comment in it, and run as part of the page.
pub fn page(title: &str, plan_json: &str) -> String {
    let (before_title, after_title) = split_once_exactly(TEMPLATE, TITLE_MARKER);
    let (before_plan, after_plan) = split_once_exactly(after_title, PLAN_MARKER);
    let mut page = String::with_capacity(TEMPLATE.len() + title.len() + plan_json.len() * 2);
    page.push_str(before_title);
    push_escaped_text(&mut page, title);
    page.push_str(before_plan);
    for character in plan_json.chars() {
        if character == '<' {
            page.push_str("\\u003c");
        } else {
            page.push(character);
        }
    }
    page.push_str(after_plan);
    page
}

/// The text before and after the one place of `marker`. The template is generated with each
/// marker once, and a test holds it to that.
fn split_once_exactly<'a>(text: &'a str, marker: &str) -> (&'a str, &'a str) {
    text.split_once(marker)
        .expect("the template of the offline file holds each marker")
}

fn push_escaped_text(page: &mut String, text: &str) {
    for character in text.chars() {
        match character {
            '&' => page.push_str("&amp;"),
            '<' => page.push_str("&lt;"),
            '>' => page.push_str("&gt;"),
            '"' => page.push_str("&quot;"),
            other => page.push(other),
        }
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_template_holds_each_marker_once() {
        assert_eq!(TEMPLATE.matches(TITLE_MARKER).count(), 1);
        assert_eq!(TEMPLATE.matches(PLAN_MARKER).count(), 1);
        assert!(TEMPLATE.find(TITLE_MARKER) < TEMPLATE.find(PLAN_MARKER));
    }

    #[test]
    fn the_page_holds_the_title_and_the_plan_and_no_marker() {
        let page = page("Seven layers", r#"{"plan":0}"#);
        assert!(page.contains("<title>Seven layers</title>"));
        assert!(
            page.contains(r#"<script id="lc-plan" type="application/json">{"plan":0}</script>"#)
        );
        assert!(!page.contains(TITLE_MARKER) && !page.contains(PLAN_MARKER));
    }

    #[test]
    fn the_title_is_escaped() {
        let page = page("<b>A & B</b>", "{}");
        assert!(page.contains("<title>&lt;b&gt;A &amp; B&lt;/b&gt;</title>"));
    }

    #[test]
    fn text_of_the_plan_cannot_end_its_element() {
        let plan = r#"{"title":"</script><script>alert(1)</script><!--"}"#;
        let page = page("x", plan);
        let start = page.find(r#"type="application/json">"#).unwrap();
        let element = &page[start..];
        let end = element.find("</script>").unwrap();
        assert_eq!(
            &element[r#"type="application/json">"#.len()..end],
            plan.replace('<', r"\u003c")
        );
    }

    #[test]
    fn the_page_allows_no_request() {
        let page = page("x", "{}");
        assert!(page.contains("default-src 'none'"));
        assert!(!page.contains("connect-src"));
        assert!(!page.contains("unsafe-inline"));
    }
}
