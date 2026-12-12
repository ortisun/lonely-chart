//! The states a component of the document declares, and the states it names: each state is
//! declared once (`LCL-V018`), and its `initial` state and the two ends of each transition
//! are states it declares (`LCL-V019`). The XSD of LCL says the same with a key and three
//! key references, so a document the XSD refuses for them is one the compiler refuses.

use std::collections::HashMap;

use crate::diagnostic::Diagnostic;
use crate::schema::nearest;
use crate::span::Span;
use crate::syntax::Node;

fn list<'a>(node: &'a Node, key: &str) -> &'a [Node] {
    node.get(key).and_then(Node::items).unwrap_or_default()
}

fn scalar<'a>(node: &'a Node, key: &str) -> Option<(&'a str, Span)> {
    let value = node.get(key)?;
    value
        .scalar()
        .map(|scalar| (scalar.value.as_str(), value.span))
}

/// Check the states of every component of the document.
pub(super) fn check(root: &Node, diagnostics: &mut Vec<Diagnostic>) {
    for component in list(root, "components") {
        let id = scalar(component, "id").map_or("", |(id, _)| id);
        let mut declared: HashMap<&str, Span> = HashMap::new();
        let mut names: Vec<&str> = Vec::new();
        for state in list(component, "states") {
            let Some((name, span)) = scalar(state, "name") else {
                continue;
            };
            if let Some(&first) = declared.get(name) {
                diagnostics.push(
                    Diagnostic::error(
                        "LCL-V018",
                        span,
                        format!("The component `{id}` already has the state `{name}`. Give this state another name, or remove it."),
                    )
                    .with_related(format!("The state `{name}` is here."), first),
                );
            } else {
                declared.insert(name, span);
                names.push(name);
            }
        }
        let mut mentioned: Vec<(&str, Span, &str)> = Vec::new();
        if let Some((name, span)) = scalar(component, "initial") {
            mentioned.push((name, span, "Make its `initial` one of them."));
        }
        for transition in list(component, "transitions") {
            for (key, words) in [
                ("from", "Start the transition from one of them."),
                ("to", "End the transition at one of them."),
            ] {
                if let Some((name, span)) = scalar(transition, key) {
                    mentioned.push((name, span, words));
                }
            }
        }
        for (name, span, words) in mentioned {
            if declared.contains_key(name) {
                continue;
            }
            let states = names.join("`, `");
            let mut diagnostic = Diagnostic::error(
                "LCL-V019",
                span,
                format!(
                    "`{name}` is not a state of the component `{id}`, whose states are `{states}`. {words}"
                ),
            );
            diagnostic.fix = nearest(name, names.iter().copied()).map(str::to_owned);
            diagnostics.push(diagnostic);
        }
    }
}
