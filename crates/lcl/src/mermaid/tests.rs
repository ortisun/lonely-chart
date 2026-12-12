use super::*;

fn problems(text: &str) -> Vec<(usize, bool, String)> {
    read(text)
        .findings
        .into_iter()
        .map(|f| (f.line, f.problem.is_error(), f.problem.what().to_owned()))
        .collect()
}

fn flowchart(text: &str) -> Diagram {
    let reading = read(text);
    assert!(
        reading.findings.iter().all(|f| !f.problem.is_error()),
        "{:?}",
        reading.findings
    );
    reading.diagram.expect("a diagram")
}

#[test]
fn a_flowchart_reads_its_nodes_shapes_and_edges() {
    let diagram = flowchart(
        "flowchart TD\n  a[Ask] --> b{Valid?}\n  b -->|yes| c(Store)\n  b -- no --> d((Refuse))\n  c -.-> e([Done]) ==> f\n  c --- f\n",
    );
    assert_eq!(
        diagram.kind,
        Kind::Flowchart(crate::layout::Direction::Down)
    );
    let shapes: Vec<(&str, Shape, Option<&str>)> = diagram
        .nodes
        .iter()
        .map(|n| (n.id.as_str(), n.shape, n.label.as_deref()))
        .collect();
    assert_eq!(
        shapes,
        [
            ("a", Shape::Rectangle, Some("Ask")),
            ("b", Shape::Diamond, Some("Valid?")),
            ("c", Shape::Rounded, Some("Store")),
            ("d", Shape::Ellipse, Some("Refuse")),
            ("e", Shape::Rounded, Some("Done")),
            ("f", Shape::Rectangle, None),
        ]
    );
    let edges: Vec<(String, Option<&str>, Line, Head)> = diagram
        .edges
        .iter()
        .map(|e| (e.address(), e.label.as_deref(), e.line, e.head))
        .collect();
    assert_eq!(
        edges,
        [
            ("a>b".to_owned(), None, Line::Solid, Head::Arrow),
            ("b>c".to_owned(), Some("yes"), Line::Solid, Head::Arrow),
            ("b>d".to_owned(), Some("no"), Line::Solid, Head::Arrow),
            ("c>e".to_owned(), None, Line::Dashed, Head::Arrow),
            ("e>f".to_owned(), None, Line::Thick, Head::Arrow),
            ("c>f".to_owned(), None, Line::Solid, Head::None),
        ]
    );
}

#[test]
fn an_ampersand_expands_from_left_to_right_and_counts_each_pair() {
    let diagram = flowchart("graph LR\n  a & b --> c & d\n  a --> c\n");
    let addresses: Vec<String> = diagram.edges.iter().map(Edge::address).collect();
    assert_eq!(addresses, ["a>c#1", "a>d", "b>c", "b>d", "a>c#2"]);
}

#[test]
fn statements_split_at_semicolons_outside_labels() {
    let diagram = flowchart("flowchart LR; a[\"x; y\"] --> b; b --> c\n");
    assert_eq!(diagram.nodes[0].label.as_deref(), Some("x; y"));
    assert_eq!(diagram.edges.len(), 2);
}

#[test]
fn a_later_definition_gives_a_node_its_label() {
    let diagram = flowchart("flowchart LR\n  a --> b\n  b[Bee]\n");
    assert_eq!(diagram.nodes[1].label.as_deref(), Some("Bee"));
}

#[test]
fn longer_arrows_are_the_same_arrow() {
    let diagram = flowchart("flowchart LR\n  a ---> b\n  b ----- c\n  c -..-> d\n  d ====> e\n");
    let kinds: Vec<(Line, Head)> = diagram.edges.iter().map(|e| (e.line, e.head)).collect();
    assert_eq!(
        kinds,
        [
            (Line::Solid, Head::Arrow),
            (Line::Solid, Head::None),
            (Line::Dashed, Head::Arrow),
            (Line::Thick, Head::Arrow)
        ]
    );
}

#[test]
fn a_label_inside_an_arrow_is_read_for_each_style() {
    let diagram = flowchart(
        "flowchart LR\n  a -- one --> b\n  b -. two .-> c\n  c == three ==> d\n  d -- four --- e\n",
    );
    let labels: Vec<(&str, Line, Head)> = diagram
        .edges
        .iter()
        .map(|e| (e.label.as_deref().unwrap_or(""), e.line, e.head))
        .collect();
    assert_eq!(
        labels,
        [
            ("one", Line::Solid, Head::Arrow),
            ("two", Line::Dashed, Head::Arrow),
            ("three", Line::Thick, Head::Arrow),
            ("four", Line::Solid, Head::None)
        ]
    );
}

#[test]
fn a_sequence_diagram_reads_participants_messages_and_notes() {
    let reading = read(
        "sequenceDiagram\n  autonumber\n  actor you as You\n  participant api as API server\n  you->>api: kubectl apply\n  api->>db: store\n  db-->>api: stored\n  api-)you: created\n  Note over api,db: one transaction\n  api->>api: validate\n  api-xdb: cancel\n  api->>db: store again\n",
    );
    assert!(reading.findings.is_empty(), "{:?}", reading.findings);
    let diagram = reading.diagram.expect("a diagram");
    let participants: Vec<(&str, Option<&str>, bool)> = diagram
        .participants
        .iter()
        .map(|p| (p.id.as_str(), p.label.as_deref(), p.actor))
        .collect();
    assert_eq!(
        participants,
        [
            ("you", Some("You"), true),
            ("api", Some("API server"), false),
            ("db", None, false)
        ]
    );
    let rows: Vec<String> = diagram
        .rows
        .iter()
        .map(|row| match row {
            Row::Message(m) => format!("{} {:?} {:?}", m.address(), m.line, m.head),
            Row::Note(n) => format!("note {:?} {}", n.over, n.label),
        })
        .collect();
    assert_eq!(
        rows,
        [
            "you>api Solid Arrow",
            "api>db#1 Solid Arrow",
            "db>api Dashed Arrow",
            "api>you Solid Open",
            "note [\"api\", \"db\"] one transaction",
            "api>api Solid Arrow",
            "api>db#2 Solid Cross",
            "api>db#3 Solid Arrow",
        ]
    );
    assert!(diagram.autonumber);
}

#[test]
fn other_diagrams_and_unknown_first_lines_are_refused() {
    assert_eq!(
        problems("gantt\n  title A plan\n"),
        [(
            1,
            true,
            "a `gantt` diagram: the reader draws flowcharts and sequence diagrams".to_owned()
        )]
    );
    assert!(problems("hello\n")[0].1);
    assert!(problems("%% only a comment\n")[0].1);
    assert!(problems("flowchart UP\n  a\n")[0].1);
}

#[test]
fn clicks_links_directives_and_styles_are_dropped_with_a_warning() {
    let text = "%%{init: {\"securityLevel\": \"loose\", \"themeCSS\": \"* {background: url(//evil)}\"}}%%\nflowchart LR\n  a --> b\n  click a callback\n  click a call alert(1)\n  click b href \"javascript:alert(1)\"\n  click b \"https://evil.example\" _blank\n  classDef x fill:url(//evil);\n  style a background:expression(alert(1))\n  linkStyle 0 stroke:url(#x)\n  class a x\n  a:::x --> b\n";
    let reading = read(text);
    let diagram = reading.diagram.expect("still a diagram");
    assert_eq!(diagram.nodes.len(), 2);
    let found: Vec<(usize, bool, &str)> = reading
        .findings
        .iter()
        .map(|f| (f.line, f.problem.is_error(), f.problem.what()))
        .collect();
    assert_eq!(
        found,
        [
            (1, false, "a `%%{init}%%` directive"),
            (4, false, "`click`"),
            (5, false, "`click`"),
            (6, false, "`click`"),
            (7, false, "`click`"),
            (8, false, "a style: `classDef`, `style` or `linkStyle`"),
            (9, false, "a style: `classDef`, `style` or `linkStyle`"),
            (10, false, "a style: `classDef`, `style` or `linkStyle`"),
        ]
    );
}

#[test]
fn front_matter_keeps_only_its_title() {
    let reading =
        read("---\ntitle: A flow\nconfig:\n  htmlLabels: true\n---\nflowchart LR\n  a --> b\n");
    let diagram = reading.diagram.expect("a diagram");
    assert_eq!(diagram.title.as_deref(), Some("A flow"));
    assert_eq!(reading.findings.len(), 1);
    assert_eq!(reading.findings[0].line, 3);
    assert!(!reading.findings[0].problem.is_error());
}

#[test]
fn sequence_links_and_activations_are_dropped() {
    let reading = read(
        "sequenceDiagram\n  participant p\n  link p: x @ javascript:alert(1)\n  links p: {\"x\": \"data:text/html,hi\"}\n  p->>+q: go\n  activate q\n",
    );
    assert!(reading.diagram.is_some());
    let what: Vec<&str> = reading.findings.iter().map(|f| f.problem.what()).collect();
    assert_eq!(
        what,
        [
            "a link: `link` or `links`",
            "a link: `link` or `links`",
            "an activation: `activate`, `deactivate`, `+` or `-`",
            "an activation: `activate`, `deactivate`, `+` or `-`",
        ]
    );
}

#[test]
fn markup_in_a_label_stays_text() {
    let label = |text: &str| {
        let reading = read(&format!("flowchart LR\n  a[\"{text}\"]\n"));
        let warned = reading
            .findings
            .iter()
            .map(|f| f.problem.what().to_owned())
            .collect::<Vec<_>>();
        (
            reading.diagram.expect("read").nodes[0]
                .label
                .clone()
                .unwrap_or_default(),
            warned,
        )
    };
    let (text, warned) = label("<img src=x onerror=alert(1)>");
    assert_eq!(text, "<img src=x onerror=alert(1)>");
    assert_eq!(warned.len(), 1);
    assert_eq!(
        label("<script>alert(1)</script>").0,
        "<script>alert(1)</script>"
    );
    assert_eq!(label("one<br>two <b>bold</b>").0, "one two bold");
    assert_eq!(label("`**x**`").0, "**x**");
    // An entity code is decoded once: `#35;60;` is `#60;`, not `<`.
    assert_eq!(label("#60;script#62;").0, "<script>");
    assert_eq!(label("#35;60;").0, "#60;");
    assert_eq!(label("#quot;quoted#quot; #9829;").0, "\"quoted\" \u{2665}");
}

#[test]
fn hidden_characters_are_removed_from_a_label() {
    for code in [0x202e_u32, 0x200b, 0xe0041, 0x0007, 0x2066] {
        let hidden = char::from_u32(code).expect("a character");
        let reading = read(&format!("flowchart LR\n  a[\"ab{hidden}cd\"]\n"));
        assert_eq!(reading.findings.len(), 1, "{code:x}");
        assert_eq!(
            reading.diagram.expect("read").nodes[0].label.as_deref(),
            Some("abcd")
        );
    }
    // A decoded entity cannot bring a hidden character back.
    let reading = read("flowchart LR\n  a[\"ab#8238;cd\"]\n");
    assert_eq!(
        reading.diagram.expect("read").nodes[0].label.as_deref(),
        Some("abcd")
    );
    // The joiners stay: scripts and emoji need them.
    let joined = format!("a{}b", char::from_u32(0x200d).expect("joiner"));
    let reading = read(&format!("flowchart LR\n  a[\"{joined}\"]\n"));
    assert!(reading.findings.is_empty());
}

#[test]
fn an_icon_is_dropped_from_a_label() {
    let reading = read("flowchart LR\n  a[fa:fa-car Car]\n");
    assert_eq!(
        reading.findings[0].problem.what(),
        "a Font Awesome icon, such as `fa:fa-car`"
    );
    assert_eq!(
        reading.diagram.expect("read").nodes[0].label.as_deref(),
        Some("Car")
    );
}

#[test]
fn names_are_ascii_and_not_reserved() {
    let cyrillic = format!("{}pi", char::from_u32(0x0430).expect("a"));
    for text in [
        format!("flowchart LR\n  {cyrillic} --> b\n"),
        "flowchart LR\n  api-server --> b\n".to_owned(),
        "flowchart LR\n  end --> a\n".to_owned(),
        format!("flowchart LR\n  {} --> b\n", "n".repeat(65)),
    ] {
        let found = problems(&text);
        assert!(
            found.iter().any(|(_, error, _)| *error),
            "{text}: {found:?}"
        );
    }
    let found = problems("flowchart LR\n  Node --> node\n");
    assert_eq!(found.len(), 1);
    assert!(found[0].2.contains("differ only in case"));
}

#[test]
fn names_that_join_alike_get_addresses_apart() {
    // The pair `a_b --> c` and `a --> b_c` broke Mermaid 12.4.1 in the spike: here the
    // addresses keep the two names apart.
    let diagram = flowchart("flowchart LR\n  a_b --> c\n  a --> b_c\n");
    let addresses: Vec<String> = diagram.edges.iter().map(Edge::address).collect();
    assert_eq!(addresses, ["a_b>c", "a>b_c"]);
}

#[test]
fn constructs_whose_loss_changes_the_meaning_are_refused() {
    for text in [
        "flowchart LR\n  subgraph one\n    a --> b\n  end\n",
        "sequenceDiagram\n  loop every second\n    a->>b: ping\n  end\n",
        "sequenceDiagram\n  alt ok\n    a->>b: yes\n  else no\n    a->>b: no\n  end\n",
        "flowchart LR\n  a ~~~ b\n",
        "flowchart LR\n  a <--> b\n",
        "flowchart LR\n  a --o b\n",
        "flowchart LR\n  a@{ shape: rect } --> b\n",
        "sequenceDiagram\n  a<<->>b: both\n",
        "sequenceDiagram\n  create participant c\n",
    ] {
        let found = problems(text);
        assert_eq!(
            found.iter().filter(|(_, error, _)| *error).count(),
            1,
            "{text}: {found:?}"
        );
    }
}

#[test]
fn an_ambiguous_label_is_refused_rather_than_guessed() {
    assert!(problems("flowchart LR\n  a[one [two] three]\n")[0].1);
    assert!(problems("flowchart LR\n  a[open\n")[0].1);
    assert!(problems("flowchart LR\n  a -->|open b\n")[0].1);
    assert!(problems("flowchart LR\n  a -- text b\n")[0].1);
    assert!(problems("flowchart LR\n  a -->\n")[0].1);
}

#[test]
fn limits_refuse_before_anything_grows() {
    let mut many = String::from("flowchart LR\n");
    for i in 0..=MAX_NODES {
        std::fmt::Write::write_fmt(&mut many, format_args!("  n{i}\n")).expect("write");
    }
    assert!(
        problems(&many)
            .iter()
            .any(|(_, error, what)| *error && what.contains("nodes"))
    );
    let left: Vec<String> = (0..60).map(|i| format!("a{i}")).collect();
    let right: Vec<String> = (0..60).map(|i| format!("b{i}")).collect();
    let product = format!(
        "flowchart LR\n  {} --> {}\n",
        left.join(" & "),
        right.join(" & ")
    );
    assert!(
        problems(&product)
            .iter()
            .any(|(_, error, what)| *error && what.contains("edges"))
    );
    let long = format!(
        "flowchart LR\n  a[\"{}\"]\n",
        "x".repeat(MAX_LABEL_CHARS + 1)
    );
    assert!(problems(&long)[0].1);
    let wide = format!("flowchart LR\n  a[\"{}\"]\n", "x".repeat(MAX_LINE_BYTES));
    assert!(problems(&wide)[0].1);
    let tall = "flowchart LR\n".to_owned() + &"  a\n".repeat(MAX_LINES);
    assert!(problems(&tall)[0].1);
    let mut crowd = String::from("sequenceDiagram\n");
    for i in 0..=MAX_PARTICIPANTS {
        std::fmt::Write::write_fmt(&mut crowd, format_args!("  participant p{i}\n"))
            .expect("write");
    }
    assert!(problems(&crowd).iter().any(|(_, error, _)| *error));
}

#[test]
fn a_sequence_places_participants_in_a_row_and_rows_going_down() {
    let diagram = read("sequenceDiagram\n  a->>b: a long message between the two\n  b-->>a: ok\n  a->>a: self\n  Note left of a: left\n")
        .diagram
        .expect("read");
    let placed = place(&diagram);
    let kinds: Vec<(&str, &str)> = placed
        .parts
        .iter()
        .map(|p| (p.kind.word(), p.address.as_str()))
        .collect();
    assert_eq!(
        kinds,
        [
            ("participant", "a"),
            ("participant", "b"),
            ("note", "note-1"),
            ("message", "a>b"),
            ("message", "b>a"),
            ("message", "a>a"),
        ]
    );
    let a = &placed.parts[0];
    let b = &placed.parts[1];
    // The note stands left of zero before the move, so everything moved right of it.
    assert!(placed.parts[2].at[0] >= 0);
    // The columns are far enough apart for the long label.
    let gap = (b.at[0] + b.size[0] / 2) - (a.at[0] + a.size[0] / 2);
    assert!(gap >= 30 * 13, "{gap}");
    // Each message is a row lower than the one before.
    let ys: Vec<i64> = placed.parts[3..].iter().map(|p| p.route[0][1]).collect();
    assert!(ys.windows(2).all(|w| w[1] > w[0]), "{ys:?}");
    assert!(a.lifeline.is_some_and(|length| length > 0));
    assert_eq!(placed.parts[3].route.len(), 2);
    assert_eq!(placed.parts[5].route.len(), 4);
}

#[test]
fn the_same_file_gives_the_same_places() {
    let text = "flowchart TD\n  a --> b & c\n  b --> d\n  c --> d\n  d --> a\n";
    let one = place(&read(text).diagram.expect("read"));
    let two = place(&read(text).diagram.expect("read"));
    assert_eq!(one, two);
}
