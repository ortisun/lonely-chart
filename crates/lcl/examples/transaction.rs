//! A worked example of a transaction, for the compiler page: an edit that keeps the author's
//! layout, its patch, and its inverse.
//!
//! cargo run -p lcl --example transaction

use lcl::transaction::{Change, Operation, Transaction, Value, apply};

const SOURCE: &str = "\
lcl: 1.0
document:
  id: payment
  title: A payment
model:
  entities:
    - id: client      # who pays
      title:   Client
    - id: bank
      title: Bank
views:
  - id: flow
    kind: canvas
    appearances:
      - {entity: client, at: [100, 300]}
      - {entity: bank, at: [700, 300]}
";

fn main() {
    // A rename changes the identifier and every reference to it.
    let rename = Transaction::new(vec![Operation::rename("client", "customer")]);
    let renamed = apply(SOURCE, &rename).expect("the rename applies");
    println!("--- after the rename\n{}", renamed.source);
    show("the patch of the rename", renamed.patch.as_ref());

    // A drag changes one value; everything else keeps its bytes.
    let drag = Transaction::new(vec![Operation::set(
        "views/flow/appearances/customer/at",
        Value::source("[160, 300]"),
    )]);
    let dragged = apply(&renamed.source, &drag).expect("the drag applies");
    println!("--- the line the drag changed");
    for (before, after) in renamed.source.lines().zip(dragged.source.lines()) {
        if before != after {
            println!("- {before}\n+ {after}");
        }
    }
    show("the patch of the drag", dragged.patch.as_ref());
    println!(
        "--- the inverse of the drag: {:?}",
        dragged.inverse.operations
    );

    // Undo both, the last first.
    let undone = apply(&dragged.source, &dragged.inverse).expect("the inverse applies");
    let undone = apply(&undone.source, &renamed.inverse).expect("the inverse applies");
    println!(
        "--- undone, the bytes are the same: {}",
        undone.source == SOURCE
    );
}

fn show(title: &str, patch: Option<&lcl::transaction::Patch>) {
    println!("--- {title}");
    for change in &patch.expect("the document compiles").changes {
        match change {
            Change::Plan(_) => println!("the whole plan"),
            Change::Document(_) => println!("the document"),
            Change::Model(_) => println!("the model"),
            Change::View(view) => println!("view `{}`, whole", view.id),
            Change::Appearance { view, appearance } => println!(
                "appearance `{}` of view `{view}`: {}",
                appearance.name,
                serde_json::to_string(appearance).expect("an appearance is JSON")
            ),
            Change::Story(story) => println!("story `{}`, whole", story.id),
            Change::Scene { story, scene } => println!("scene `{}` of story `{story}`", scene.id),
        }
    }
}
