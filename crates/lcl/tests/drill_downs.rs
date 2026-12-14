//! The drill-downs of a BPMN view (design 30, decision 12): a collapsed subprocess whose file
//! has a diagram for it dives into a view of that diagram with no line of the document, a hook
//! the document writes on it takes its place, and a story that opens one where the file was
//! not read is not refused.

use lcl::resolution::{Package, Text};

/// A process whose collapsed subprocess `Check` has a diagram of its own, and holds the
/// collapsed `Photos`, which has one too.
const FILE: &str = r#"<?xml version="1.0" encoding="UTF-8"?>
<bpmn:definitions xmlns:bpmn="http://www.omg.org/spec/BPMN/20100524/MODEL" xmlns:bpmndi="http://www.omg.org/spec/BPMN/20100524/DI" xmlns:dc="http://www.omg.org/spec/DD/20100524/DC" id="D">
  <bpmn:process id="P">
    <bpmn:task id="Ask" name="Ask"/>
    <bpmn:subProcess id="Check" name="Check the return">
      <bpmn:task id="Inspect" name="Inspect"/>
      <bpmn:subProcess id="Photos" name="Compare the photos">
        <bpmn:task id="Match" name="Match"/>
      </bpmn:subProcess>
    </bpmn:subProcess>
  </bpmn:process>
  <bpmndi:BPMNDiagram id="Top">
    <bpmndi:BPMNPlane id="Top_plane" bpmnElement="P">
      <bpmndi:BPMNShape id="Ask_di" bpmnElement="Ask"><dc:Bounds x="0" y="0" width="100" height="80"/></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Check_di" bpmnElement="Check" isExpanded="false"><dc:Bounds x="200" y="0" width="100" height="80"/></bpmndi:BPMNShape>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
  <bpmndi:BPMNDiagram id="Inside_check">
    <bpmndi:BPMNPlane id="Check_plane" bpmnElement="Check">
      <bpmndi:BPMNShape id="Inspect_di" bpmnElement="Inspect"><dc:Bounds x="0" y="0" width="100" height="80"/></bpmndi:BPMNShape>
      <bpmndi:BPMNShape id="Photos_di" bpmnElement="Photos" isExpanded="false"><dc:Bounds x="200" y="0" width="100" height="80"/></bpmndi:BPMNShape>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
  <bpmndi:BPMNDiagram id="Inside_photos">
    <bpmndi:BPMNPlane id="Photos_plane" bpmnElement="Photos">
      <bpmndi:BPMNShape id="Match_di" bpmnElement="Match"><dc:Bounds x="0" y="0" width="100" height="80"/></bpmndi:BPMNShape>
    </bpmndi:BPMNPlane>
  </bpmndi:BPMNDiagram>
</bpmn:definitions>"#;

/// A package of the process, whose text it gives or only lists.
struct Folder {
    given: bool,
}

impl Package for Folder {
    fn contains(&self, path: &str) -> bool {
        path == "refund.bpmn"
    }

    fn text(&self, _path: &str, _limit: usize) -> Text {
        if self.given {
            Text::Read(FILE.to_owned())
        } else {
            Text::NotGiven
        }
    }
}

/// A document with the view `process` of the file, holding `hooks`, a canvas `policy`, and
/// a story whose second scene does `actions`.
fn document(hooks: &str, actions: &str) -> String {
    format!(
        r#"<?xml version="1.0" encoding="UTF-8"?>
<lcl xmlns="https://github.com/ortisun/lonely-chart/lcl/1.0" version="1.0">
  <document id="drills" title="Drill-downs" language="en"/>
  <model>
    <entities>
      <entity id="ask" title="Ask"/>
      <entity id="rule" title="The rule"/>
    </entities>
  </model>
  <views>
    <bpmn id="process" source="refund.bpmn">
      <appearances>
        <appearance entity="ask" part="Ask"/>
      </appearances>
      <hooks>{hooks}</hooks>
    </bpmn>
    <canvas id="policy">
      <appearances>
        <appearance entity="rule" shape="rectangle" at="100, 100" size="400, 200"/>
      </appearances>
    </canvas>
  </views>
  <stories>
    <story id="main" audience="support agent">
      <scenes>
        <scene id="start" view="process">
          <actions>
            <reveal target="ask"/>
          </actions>
        </scene>
        <scene id="then">
          <actions>{actions}</actions>
        </scene>
      </scenes>
    </story>
  </stories>
</lcl>"#
    )
}

fn compile(hooks: &str, actions: &str, given: bool) -> lcl::Compilation {
    lcl::compile_as(
        &document(hooks, actions),
        lcl::Syntax::Xml,
        &Folder { given },
    )
}

fn codes(compilation: &lcl::Compilation) -> Vec<&'static str> {
    compilation.diagnostics.iter().map(|d| d.code).collect()
}

/// The views of the plan, each with its hooks as `name > target`.
fn views(compilation: &lcl::Compilation) -> Vec<(String, Vec<String>)> {
    compilation
        .plan
        .as_ref()
        .expect("a plan")
        .views
        .iter()
        .map(|view| {
            let hooks = view
                .hooks
                .iter()
                .map(|hook| format!("{} > {}", hook.id, hook.target))
                .collect();
            (view.id.clone(), hooks)
        })
        .collect()
}

#[test]
fn a_collapsed_subprocess_with_its_own_diagram_dives_into_it_by_itself() {
    let compilation = compile(
        "",
        r#"<open hook="Check"/><open hook="Photos"/><close/><close/>"#,
        true,
    );
    assert_eq!(codes(&compilation), Vec::<&str>::new());
    assert_eq!(
        views(&compilation),
        [
            (
                "process".to_owned(),
                vec!["Check > process.Check".to_owned()]
            ),
            ("policy".to_owned(), vec![]),
            (
                "process.Check".to_owned(),
                vec!["Photos > process.Photos".to_owned()]
            ),
            ("process.Photos".to_owned(), vec![]),
        ]
    );
    let plan = compilation.plan.expect("a plan");
    let check = &plan.views[2];
    let title = check
        .properties
        .iter()
        .find(|(key, _)| key == "title")
        .map(|(_, value)| value);
    assert_eq!(
        title,
        Some(&lcl::lowering::PropertyValue::Text(
            "Check the return".to_owned()
        ))
    );
    assert!(
        check
            .appearances
            .iter()
            .all(|a| a.part.as_ref().is_some_and(|p| p.backdrop))
    );
}

#[test]
fn a_hook_the_document_writes_on_the_subprocess_takes_the_place_of_its_drill_down() {
    let compilation = compile(
        r#"<hook part="Check" view="policy" caption="The rule of a return"/>"#,
        r#"<open hook="Check"/>"#,
        true,
    );
    assert_eq!(codes(&compilation), Vec::<&str>::new());
    assert_eq!(
        views(&compilation),
        [
            ("process".to_owned(), vec!["Check > policy".to_owned()]),
            ("policy".to_owned(), vec![]),
        ]
    );
}

#[test]
fn a_story_may_open_a_drill_down_where_the_file_was_not_read() {
    // A browser that passes the path and not the text: the view is a note, and what it
    // opens is not known, so the `open` is not refused.
    let compilation = compile("", r#"<open hook="Check"/>"#, false);
    assert_eq!(codes(&compilation), ["LCL-R087"]);
    assert_eq!(
        views(&compilation),
        [
            ("process".to_owned(), vec![]),
            ("policy".to_owned(), vec![])
        ]
    );
}

#[test]
fn an_open_is_checked_in_a_document_with_no_hooks() {
    let compilation = compile("", r#"<open hook="Nothing"/>"#, true);
    assert_eq!(codes(&compilation), ["LCL-V023"]);
    assert!(
        compilation.diagnostics[0]
            .message
            .contains("Its hooks are `Check`"),
        "{}",
        compilation.diagnostics[0].message
    );
}

#[test]
fn an_open_is_checked_in_a_document_that_has_no_hook_at_all() {
    // The file is not read, so the document has no hook: the canvas still has none to open.
    let compilation = compile(
        "",
        r#"<transition to="policy"/><open hook="Nothing"/>"#,
        false,
    );
    assert_eq!(codes(&compilation), ["LCL-R087", "LCL-V023"]);
    assert!(
        compilation.diagnostics[1]
            .message
            .starts_with("The view `policy`, on screen here, has no hook `Nothing`."),
        "{}",
        compilation.diagnostics[1].message
    );
}
