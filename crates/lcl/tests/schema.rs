//! The schema stage on its own: the root, the pipeline's order, and hostile input.

fn codes(source: &str) -> Vec<&'static str> {
    lcl::check(source)
        .iter()
        .map(|diagnostic| diagnostic.code)
        .collect()
}

#[test]
fn an_empty_file_and_a_file_that_is_not_a_mapping_say_how_a_document_starts() {
    let empty = lcl::check("");
    assert_eq!(empty[0].code, "LCL-S001");
    assert!(empty[0].message.contains("`lcl: 1.0`"));
    assert_eq!(codes("- one\n- two\n"), ["LCL-S001"]);
}

#[test]
fn the_schema_does_not_run_after_a_parse_error() {
    // An unknown key and a tab: only the tab is reported, until it is corrected.
    assert_eq!(
        codes("lcl: 1.0\ndocument:\n\tid: x\n\ttitel: y\n"),
        ["LCL-P008", "LCL-P008"]
    );
}

#[test]
fn the_same_text_is_a_different_value_in_two_fields() {
    let source = "lcl: 1.0\ndocument:\n  id: x\n  title: no\nstories:\n  - id: main\n    loop: false\n    scenes: []\n";
    assert!(lcl::check(source).is_empty());
    let refused = source.replace("loop: false", "loop: no");
    assert_eq!(lcl::check(&refused)[0].fix.as_deref(), Some("false"));
    let source = "lcl: 1.0\ndocument:\n  id: x\n  title: no\nstories:\n  - id: main\n    loop: maybe\n    scenes: []\n";
    let diagnostics = lcl::check(source);
    assert_eq!(diagnostics[0].code, "LCL-S010");
    assert_eq!(diagnostics[0].fix, None);
}

#[test]
fn a_misspelled_action_is_named_with_the_nearest_one() {
    let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nstories:\n  - id: main\n    scenes:\n      - id: one\n        actions:\n          - revael: a\n";
    let diagnostics = lcl::check(source);
    assert_eq!(
        diagnostics[0].message,
        "`revael` is not an action. Did you mean `reveal`?"
    );
    assert_eq!(diagnostics[0].fix.as_deref(), Some("reveal"));
}

#[test]
fn an_appearance_must_name_what_it_shows() {
    let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nviews:\n  - id: board\n    kind: canvas\n    appearances:\n      - {shape: rectangle}\n";
    assert_eq!(codes(source), ["LCL-S005"]);
}

struct Random(u64);

impl Random {
    fn next(&mut self) -> u64 {
        self.0 ^= self.0 << 13;
        self.0 ^= self.0 >> 7;
        self.0 ^= self.0 << 17;
        self.0
    }
}

#[test]
fn any_document_shaped_text_is_checked_without_panic() {
    let pieces = [
        "lcl: 1.0\n",
        "document:\n",
        "  id: x\n",
        "  title: y\n",
        "views:\n",
        "  - id: v\n",
        "    kind: canvas\n",
        "    kind: \n",
        "    appearances:\n",
        "      - {entity: a, at: [1, =2]}\n",
        "      - fill: #fff\n",
        "stories:\n",
        "  - id: s\n",
        "    loop: yes\n",
        "    scenes:\n",
        "      - id: c\n",
        "        actions:\n",
        "          - reveal: a\n",
        "          - wait: 3\n",
        "          - together:\n",
        "              - then: x\n",
        "          - {}\n",
        "ext:\n",
        "  a: 1\n",
        "model: []\n",
        "  entities: 4\n",
        "    - {id: É}\n",
    ];
    let mut random = Random(0x9e37_79b9_7f4a_7c15);
    for _ in 0..5_000 {
        let length = usize::try_from(random.next() % 12).unwrap();
        let source: String = (0..length)
            .map(|_| pieces[usize::try_from(random.next() % pieces.len() as u64).unwrap()])
            .collect();
        let diagnostics = lcl::check(&source);
        for diagnostic in &diagnostics {
            assert!(diagnostic.span.end <= source.len(), "{source:?}");
            assert!(!diagnostic.message.is_empty(), "{source:?}");
        }
    }
}
