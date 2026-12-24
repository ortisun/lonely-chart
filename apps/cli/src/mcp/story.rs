//! The three tools of `lonely-chart mcp` that let an agent write a story from a subject, with
//! no repository to read (decision record 50): `guide`, `storyboard` and `draft`.
//!
//! `guide` teaches the language. Everything it gives is read from what the compiler and the
//! libraries hold, compiled into this program: the schema, the official libraries of
//! components, the asset sets, the words of the themes' colors, the templates of the studio's
//! home page and the diagnostic codes. It reads nothing of the root, so no text of a person's
//! project is in its answers.
//!
//! `storyboard` gives the scenes of each story of a document in order, as the plan plays
//! them: the text of what the studio's storyboard shows, for an agent that cannot see the
//! canvas.
//!
//! `draft` starts a new document under the root, from a template or from a text the agent
//! wrote. The text is outside data: it has a limit, it is scanned for secrets, it is compiled
//! and refused with an error, and it is written in the canonical form, only as a new file
//! with the name of a document, never in `generated/`, `proposals/` or a hidden folder. A
//! document that exists changes only through `propose`.

use std::path::{Component, Path};

use lcl::lowering::{Plan, Scene, Step};
use lcl::syntax::Node;
use lcl::transaction::{Operation, Transaction};
use lcl::{Severity, Syntax};
use serde_json::{Value, json};

use super::tools::{Arguments, diagnostics_of, document, no_plan};
use super::{Answer, Root};
use crate::report;

/// The most bytes of a text `draft` takes: more than ten times the largest golden
/// presentation, which has about 20,000.
pub(super) const MOST_DRAFT: usize = 256 * 1024;

/// The longest title a story drafted from a template takes, in characters, as on the home
/// page of the studio.
const MOST_TITLE: usize = 120;

/// The longest name a drafted file takes before its extension, in characters, as on the home
/// page of the studio.
const MOST_NAME: usize = 60;

/// The longest path `draft` takes for its document, in bytes: `draft` makes the folders of
/// the path that do not exist, so the path is bounded before any is made.
const MOST_PATH: usize = 512;

/// The most drawings `guide` lists in one answer; the rest are counted in `more`.
const MOST_ASSETS: usize = 100;

/// A part with at most this many keys is given whole by `guide` when asked nothing.
const MOST_KEYS_IN_SHORT: usize = 5;

/// The manifest of the library `lonely-chart/templates`.
const TEMPLATES: &str = include_str!("../../../../libraries/templates/templates.json");

/// The text of each template, by its identifier.
const TEMPLATE_TEXTS: [(&str, &str); 4] = [
    (
        "blank",
        include_str!("../../../../libraries/templates/blank/document.lcl.xml"),
    ),
    (
        "an-order-on-the-web",
        include_str!("../../../../libraries/templates/an-order-on-the-web/document.lcl.xml"),
    ),
    (
        "parts-of-a-whole",
        include_str!("../../../../libraries/templates/parts-of-a-whole/document.lcl.xml"),
    ),
    (
        "a-process-with-a-decision",
        include_str!("../../../../libraries/templates/a-process-with-a-decision/document.lcl.xml"),
    ),
];

/// The template `guide` shows whole when asked nothing: the smallest one that writes every
/// part a first story needs.
const EXAMPLE: &str = "an-order-on-the-web";

/// The diagnostic codes, each with its pass, its severity and its title.
const CODES: &str = include_str!("../../../../tests/fixtures/codes.json");

/// The words a document may write for a color.
const COLORS: &str = include_str!("../../../../libraries/themes/colors.json");

/// The themes, each with its tokens.
const THEMES: [(&str, &str); 2] = [
    (
        "light",
        include_str!("../../../../libraries/themes/light/tokens.json"),
    ),
    (
        "dark",
        include_str!("../../../../libraries/themes/dark/tokens.json"),
    ),
];

/// How the parts of a document fit, in the order a story is written. A test checks that
/// every word in backticks is a key, an action or a tool that exists.
const HOW: [&str; 7] = [
    "A document is one file: `.lcl.xml` in XML, the primary spelling, or `.lcl` in YAML. It holds a `document` with an `id` and a `title`, then `imports`, a `model`, `views` and `stories`.",
    "The `model` says what exists, once: `entities`, the things, and `relations`, each `from` one entity `to` another. A thing is named by its `id` everywhere else.",
    "A view draws things of the model. A view of kind `canvas` holds `appearances`: one shows an `entity` as a box `at` a point with a `size`, and one shows a `relation` as a `connector` between the boxes of its two ends.",
    "A story tells the model to an `audience`, in `scenes`. A scene names the `view` it starts in and runs its `actions` in order, such as `reveal`, `spotlight` and `move`, each on a `target` named by identifier.",
    "Nothing of a view is on screen until an action reveals it, and what a scene reveals stays for the scenes after it. Show a few things a scene, and name the parts before showing how they work together.",
    "State what the viewer should be able to do after the story in `objectives`, and name in the `covers` of each scene the objective it serves.",
    "Write the document after the example, call `draft` with `dry_run` until it has no error, call `validate` for what the story teaches badly, `storyboard` to read it scene by scene, and `build` for the offline file.",
];

/// The topics `guide` takes, each with what it gives.
const TOPICS: [(&str, &str); 6] = [
    (
        "language",
        "Every part of a document and every action, with every key, its type and an example. `name` gives one part, such as `scene` or `views/appearances`, or one action, such as `reveal`.",
    ),
    (
        "components",
        "The official libraries of components, and the states and transitions of each component. `name` gives one library, such as `lonely-chart/networking`.",
    ),
    (
        "assets",
        "The official asset sets. `name` gives the drawings of one set, such as `lonely-chart/shapes`, and `find` those whose identifier, title or tags hold a word.",
    ),
    (
        "themes",
        "The themes of the player, and the words a document may write for a color.",
    ),
    (
        "templates",
        "The templates the studio's home page offers, which `draft` starts a story from. `name` gives the text of one, such as `parts-of-a-whole`.",
    ),
    (
        "diagnostics",
        "Every diagnostic code with its pass, its severity and what it means. `name` gives one, such as `LCL-D004`.",
    ),
];

/// The parts of a first story, by where they are written, which `guide` gives when asked
/// nothing.
const FIRST_PARTS: [&str; 10] = [
    "document",
    "imports",
    "model/entities",
    "model/relations",
    "views",
    "views/appearances",
    "stories",
    "stories/objectives",
    "stories/scenes",
    "stories/scenes/choices",
];

fn list<'a>(node: &'a Node, key: &str) -> &'a [Node] {
    node.get(key).and_then(Node::items).unwrap_or_default()
}

fn text_at<'a>(node: &'a Node, key: &str) -> Option<&'a str> {
    node.get(key)
        .and_then(Node::scalar)
        .map(|scalar| scalar.value.as_str())
}

/// Names in backticks, joined for a sentence.
fn named<'a>(names: impl IntoIterator<Item = &'a str>) -> String {
    names
        .into_iter()
        .map(|name| format!("`{name}`"))
        .collect::<Vec<_>>()
        .join(", ")
}

fn parsed(json: &str) -> Value {
    serde_json::from_str(json).unwrap_or(Value::Null)
}

// ----------------------------------------------------------------------------- guide

/// The tool `guide`: how to write a story, from what the compiler and the libraries hold.
pub(super) fn guide(arguments: &Arguments) -> Answer {
    let spelling = Syntax::Xml;
    // The example of a revision is a commit's hash, which has the form of a token.
    let allowed = lcl::schema::parts(spelling)
        .iter()
        .flat_map(|part| part.keys.iter())
        .filter(|key| key.kind == "revision")
        .filter_map(|key| key.example.map(str::to_owned))
        .collect();
    Answer {
        value: guided(arguments, spelling),
        allowed,
    }
}

fn guided(arguments: &Arguments, spelling: Syntax) -> Result<Value, String> {
    let topic = arguments.text("topic")?;
    let name = arguments.text("name")?;
    let find = arguments.text("find")?;
    let topics = || named(TOPICS.iter().map(|(topic, _)| *topic));
    if find.is_some() && topic != Some("assets") {
        return Err(
            "`find` goes with the topic `assets`: it finds drawings by a word. Leave it out, or ask `{\"topic\": \"assets\", \"find\": \"database\"}`.".to_owned(),
        );
    }
    match topic {
        None if name.is_some() => Err(format!(
            "`name` narrows a `topic`, and none was given. Give one of {}, or call `guide` with no argument for the language in short.",
            topics()
        )),
        None => Ok(first(spelling)),
        Some("language") => language(name, spelling),
        Some("components") => components(name),
        Some("assets") => assets(name, find),
        Some("themes") => themes(name),
        Some("templates") => templates(name),
        Some("diagnostics") => diagnostics(name),
        Some(other) => Err(format!(
            "`guide` has no topic `{other}`. Its topics are {}; with no topic it gives the language in short.",
            topics()
        )),
    }
}

fn key_of(key: &lcl::schema::Key) -> Value {
    json!({
        "name": key.name,
        "kind": key.kind,
        "choices": key.choices,
        "required": key.required,
        "basic": key.basic,
        "example": key.example,
    })
}

fn part_of(part: &lcl::schema::Part, keep: impl Fn(&lcl::schema::Key) -> bool) -> Value {
    json!({
        "part": part.name,
        "at": part.at,
        "kinds": part.kinds,
        "keys": part.keys.iter().filter(|key| keep(key)).map(key_of).collect::<Vec<_>>(),
    })
}

fn action_of(action: &lcl::schema::ActionPart) -> Value {
    json!({
        "action": action.name,
        "short": action.short,
        "keys": action.keys.iter().map(key_of).collect::<Vec<_>>(),
    })
}

/// What `guide` gives when asked nothing: the language in short and a whole small story.
fn first(spelling: Syntax) -> Value {
    let parts = lcl::schema::parts(spelling);
    // In short: the name, the type and the need of each key, and for a part with many keys
    // only those it needs and those that matter first. The topic `language` gives the rest.
    let first: Vec<Value> = FIRST_PARTS
        .iter()
        .filter_map(|at| {
            parts.iter().find(|part| {
                part.at == *at && (part.kinds.is_empty() || part.kinds.contains(&"canvas"))
            })
        })
        .map(|part| {
            let few = part.keys.len() <= MOST_KEYS_IN_SHORT;
            json!({
                "part": part.name,
                "at": part.at,
                "keys": part
                    .keys
                    .iter()
                    .filter(|key| few || key.required || key.basic)
                    .map(|key| json!({"name": key.name, "kind": key.kind, "required": key.required}))
                    .collect::<Vec<_>>(),
            })
        })
        .collect();
    let actions: Vec<&str> = lcl::schema::actions(spelling)
        .iter()
        .map(|action| action.name)
        .collect();
    let manifest = parsed(TEMPLATES);
    let example = template(&manifest, EXAMPLE).cloned().unwrap_or(Value::Null);
    json!({
        "language": format!("LCL {}", lcl::schema::SUPPORTED_VERSIONS.last().copied().unwrap_or("1.0")),
        "spellings": Syntax::ALL
            .iter()
            .enumerate()
            .map(|(at, syntax)| json!({"spelling": syntax.name(), "extension": syntax.extension(), "primary": at == 0}))
            .collect::<Vec<_>>(),
        "how": HOW,
        "example": {
            "template": EXAMPLE,
            "title": example["title"],
            "pattern": example["pattern"],
            "shows": example["description"],
            "text": text_of_template(EXAMPLE),
        },
        "parts": first,
        "actions": actions,
        "topics": TOPICS
            .iter()
            .map(|(topic, gives)| json!({"topic": topic, "gives": gives}))
            .collect::<Vec<_>>(),
        "next": "Write a document after the example and call `draft` with it as `text`, or call `draft` with a `template` and a `title`. Check with `dry_run` first.",
    })
}

fn language(name: Option<&str>, spelling: Syntax) -> Result<Value, String> {
    let parts = lcl::schema::parts(spelling);
    let actions = lcl::schema::actions(spelling);
    let chosen_parts: Vec<Value> = parts
        .iter()
        .filter(|part| name.is_none_or(|name| part.name == name || part.at == name))
        .map(|part| part_of(part, |_| true))
        .collect();
    let chosen_actions: Vec<Value> = actions
        .iter()
        .filter(|action| name.is_none_or(|name| action.name == name))
        .map(action_of)
        .collect();
    if let Some(name) = name
        && chosen_parts.is_empty()
        && chosen_actions.is_empty()
    {
        // By where each is written: a place holds no mark of its own, and the name of a
        // part may, as "evidence of the kind `source`" does.
        let mut places: Vec<&str> = Vec::new();
        for part in &parts {
            if !part.at.is_empty() && !places.contains(&part.at.as_str()) {
                places.push(&part.at);
            }
        }
        return Err(format!(
            "The language has no part and no action `{name}`. Name a part by where it is written, {}, or by its name, such as `scene`; its actions are {}.",
            named(places),
            named(actions.iter().map(|action| action.name))
        ));
    }
    Ok(json!({"parts": chosen_parts, "actions": chosen_actions}))
}

/// The part of the name of a library or a set after its owner, which a document names its
/// components or its drawings with unless the import gives another alias.
fn alias_of(name: &str) -> &str {
    name.rsplit('/').next().unwrap_or(name)
}

fn components(name: Option<&str>) -> Result<Value, String> {
    let libraries: Vec<Value> = lcl::library::OFFICIAL
        .iter()
        .filter(|library| name.is_none_or(|name| library.name == name))
        .map(|library| {
            let tree = lcl::parse(library.source);
            let alias = alias_of(library.name);
            let components: Vec<Value> = list(&tree.root, "components")
                .iter()
                .map(|component| {
                    let id = text_at(component, "id").unwrap_or_default();
                    json!({
                        "id": id,
                        "name": format!("{alias}.{id}"),
                        "title": text_at(component, "title"),
                        "initial": text_at(component, "initial"),
                        "states": list(component, "states")
                            .iter()
                            .map(|state| json!({"name": text_at(state, "name"), "text": text_at(state, "text")}))
                            .collect::<Vec<_>>(),
                        "transitions": list(component, "transitions")
                            .iter()
                            .map(|transition| json!({"from": text_at(transition, "from"), "to": text_at(transition, "to")}))
                            .collect::<Vec<_>>(),
                    })
                })
                .collect();
            json!({
                "library": library.name,
                "version": library.version(),
                "alias": alias,
                "title": tree.root.get("document").and_then(|document| text_at(document, "title")),
                "components": components,
            })
        })
        .collect();
    if let Some(name) = name
        && libraries.is_empty()
    {
        return Err(format!(
            "There is no official library of components `{name}`. They are {}.",
            named(lcl::library::OFFICIAL.iter().map(|library| library.name))
        ));
    }
    Ok(json!({"libraries": libraries}))
}

fn assets(name: Option<&str>, find: Option<&str>) -> Result<Value, String> {
    let sets = lcl::assets::OFFICIAL;
    if let Some(name) = name
        && !sets.iter().any(|set| set.name == name)
    {
        return Err(format!(
            "There is no asset set `{name}`. The official sets are {}.",
            named(sets.iter().map(|set| set.name))
        ));
    }
    if name.is_none() && find.is_none() {
        return Ok(json!({
            "sets": sets
                .iter()
                .map(|set| json!({
                    "set": set.name,
                    "version": set.version,
                    "alias": alias_of(set.name),
                    "assets": set.assets().len(),
                }))
                .collect::<Vec<_>>(),
        }));
    }
    let word = find.map(str::to_lowercase);
    if word.as_deref().is_some_and(|word| word.trim().is_empty()) {
        return Err("`find` is empty: give a word, such as `database`.".to_owned());
    }
    // How well a drawing answers the word: its identifier is the word, holds it, its title
    // holds it, or a tag does. Without a word every drawing answers alike.
    let rank = |asset: &lcl::assets::Asset| -> Option<u8> {
        let Some(word) = word.as_deref() else {
            return Some(0);
        };
        let id = asset.id.to_lowercase();
        if id == word {
            Some(0)
        } else if id.contains(word) {
            Some(1)
        } else if asset.title.to_lowercase().contains(word) {
            Some(2)
        } else if asset
            .tags
            .iter()
            .any(|tag| tag.to_lowercase().contains(word))
        {
            Some(3)
        } else {
            None
        }
    };
    let mut found = Vec::new();
    for set in sets
        .iter()
        .filter(|set| name.is_none_or(|name| set.name == name))
    {
        let alias = alias_of(set.name);
        let size = set.assets().len();
        for asset in set.assets() {
            if let Some(rank) = rank(asset) {
                found.push((
                    (rank, size),
                    json!({
                        "set": set.name,
                        "name": format!("{alias}.{}", asset.id),
                        "title": asset.title,
                    }),
                ));
            }
        }
    }
    // The best answers first, and among equals those of the smaller sets, which hold the
    // plain drawings rather than the marks of products.
    found.sort_by_key(|(order, _)| *order);
    let more = found.len().saturating_sub(MOST_ASSETS);
    let assets: Vec<Value> = found
        .into_iter()
        .take(MOST_ASSETS)
        .map(|(_, asset)| asset)
        .collect();
    Ok(json!({"assets": assets, "more": more}))
}

fn themes(name: Option<&str>) -> Result<Value, String> {
    if name.is_some() {
        return Err(
            "The topic `themes` takes no `name`: it gives both themes and the words of the colors."
                .to_owned(),
        );
    }
    let colors: Vec<String> = parsed(COLORS)
        .as_object()
        .map(|colors| {
            colors
                .keys()
                .filter(|word| !word.starts_with('$'))
                .cloned()
                .collect()
        })
        .unwrap_or_default();
    Ok(json!({
        "themes": THEMES
            .iter()
            .map(|(theme, tokens)| json!({"theme": theme, "description": parsed(tokens)["$description"]}))
            .collect::<Vec<_>>(),
        "colors": colors,
    }))
}

/// The entry of a template in the manifest of the library.
fn template<'a>(manifest: &'a Value, id: &str) -> Option<&'a Value> {
    manifest["templates"]
        .as_array()?
        .iter()
        .find(|template| template["id"] == id)
}

/// The text of a template, in XML.
fn text_of_template(id: &str) -> Option<&'static str> {
    TEMPLATE_TEXTS
        .iter()
        .find(|(known, _)| *known == id)
        .map(|(_, text)| *text)
}

/// The refusal of a template that does not exist.
fn no_template(id: &str) -> String {
    format!(
        "There is no template `{id}`. The templates are {}.",
        named(TEMPLATE_TEXTS.iter().map(|(id, _)| *id))
    )
}

fn templates(name: Option<&str>) -> Result<Value, String> {
    let manifest = parsed(TEMPLATES);
    let Some(name) = name else {
        return Ok(json!({
            "library": manifest["name"],
            "version": manifest["version"],
            "templates": manifest["templates"]
                .as_array()
                .into_iter()
                .flatten()
                .map(|entry| json!({
                    "id": entry["id"],
                    "title": entry["title"],
                    "pattern": entry["pattern"],
                    "shows": entry["description"],
                    "scenes": entry["scenes"],
                }))
                .collect::<Vec<_>>(),
        }));
    };
    let (Some(entry), Some(text)) = (template(&manifest, name), text_of_template(name)) else {
        return Err(no_template(name));
    };
    Ok(json!({
        "template": name,
        "title": entry["title"],
        "pattern": entry["pattern"],
        "shows": entry["description"],
        "scenes": entry["scenes"],
        "text": text,
    }))
}

fn diagnostics(name: Option<&str>) -> Result<Value, String> {
    let codes = parsed(CODES);
    let entry = |code: &str, entry: &Value| json!({"code": code, "pass": entry["pass"], "severity": entry["severity"], "title": entry["title"]});
    let found: Vec<Value> = codes
        .as_object()
        .into_iter()
        .flatten()
        .filter(|(code, _)| name.is_none_or(|name| code.as_str() == name))
        .map(|(code, value)| entry(code, value))
        .collect();
    if let Some(name) = name
        && found.is_empty()
    {
        return Err(format!(
            "There is no diagnostic `{name}`. A code is `LCL-` then the letter of its pass and three digits, such as `LCL-D004`; the topic `diagnostics` with no `name` lists them all."
        ));
    }
    Ok(json!({"diagnostics": found}))
}

// ------------------------------------------------------------------------ storyboard

/// The tool `storyboard`: the scenes of each story of a document, in order, as its plan plays
/// them.
pub(super) fn storyboard(root: &Root, arguments: &Arguments) -> Result<Value, String> {
    let (file, shown) = document(root, arguments)?;
    let bytes =
        std::fs::read(&file).map_err(|error| format!("`{shown}` cannot be read: {error}."))?;
    let (source, diagnostics, plan) = crate::compile_plan(&file, &bytes);
    let Some(plan) = plan else {
        return Err(no_plan(&file, &shown, &diagnostics));
    };
    let tree = lcl::syntax::parse_as(&source, crate::syntax_of(&file, &source));
    let count = |severity: Severity| {
        diagnostics
            .iter()
            .filter(|diagnostic| diagnostic.severity == severity)
            .count()
    };
    Ok(json!({
        "document": shown,
        "title": plan.document.title,
        "stories": stories_of(&plan, &tree.root, &diagnostics),
        "warnings": count(Severity::Warning),
        "info": count(Severity::Info),
    }))
}

/// The stories of a plan, each with what its document says of it that the plan does not
/// keep: its audience, its objectives and what each scene covers.
fn stories_of(plan: &Plan, root: &Node, diagnostics: &[lcl::Diagnostic]) -> Vec<Value> {
    plan.stories
        .iter()
        .map(|story| {
            let written = list(root, "stories")
                .iter()
                .find(|node| text_at(node, "id") == Some(story.id.as_str()));
            let scenes = written.map(|node| list(node, "scenes")).unwrap_or_default();
            let scene_node = |id: &str| scenes.iter().find(|node| text_at(node, "id") == Some(id));
            let covers = |id: &str| -> Vec<&str> {
                scene_node(id)
                    .map(|node| list(node, "covers"))
                    .unwrap_or_default()
                    .iter()
                    .filter_map(|cover| cover.scalar().map(|scalar| scalar.value.as_str()))
                    .collect()
            };
            let objectives: Vec<Value> = written
                .map(|node| list(node, "objectives"))
                .unwrap_or_default()
                .iter()
                .filter_map(|objective| {
                    let id = text_at(objective, "id")?;
                    Some(json!({
                        "id": id,
                        "statement": text_at(objective, "statement"),
                        "covered_by": story
                            .scenes
                            .iter()
                            .filter(|scene| covers(&scene.id).contains(&id))
                            .map(|scene| scene.id.as_str())
                            .collect::<Vec<_>>(),
                    }))
                })
                .collect();
            let told: Vec<Value> = story
                .scenes
                .iter()
                .map(|scene| {
                    // The codes of the diagnostics whose place is inside the scene.
                    let problems: Vec<&str> = scene_node(&scene.id)
                        .map(|node| {
                            diagnostics
                                .iter()
                                .filter(|diagnostic| {
                                    node.span.start <= diagnostic.span.start
                                        && diagnostic.span.start < node.span.end
                                })
                                .map(|diagnostic| diagnostic.code)
                                .collect()
                        })
                        .unwrap_or_default();
                    scene_of(scene, &covers(&scene.id), &problems)
                })
                .collect();
            json!({
                "story": story.id,
                "title": story.title,
                "audience": written.and_then(|node| text_at(node, "audience")),
                "objectives": objectives,
                "duration_ms": story.scenes.iter().map(|scene| u64::from(scene.duration_ms)).sum::<u64>(),
                "scenes": told,
            })
        })
        .collect()
}

fn scene_of(scene: &Scene, covers: &[&str], problems: &[&str]) -> Value {
    json!({
        "scene": scene.id,
        "title": scene.title,
        "view": scene.view,
        "covers": covers,
        "starts_from": scene.from_checkpoint,
        "duration_ms": scene.duration_ms,
        "steps": scene.steps.iter().map(step_of).collect::<Vec<_>>(),
        "checkpoints": scene
            .checkpoints
            .iter()
            .map(|checkpoint| json!({"id": checkpoint.id, "at_ms": checkpoint.at_ms}))
            .collect::<Vec<_>>(),
        "next": scene.next,
        "choices": scene
            .choices
            .iter()
            .map(|choice| json!({"label": choice.label, "scene": choice.scene}))
            .collect::<Vec<_>>(),
        "problems": problems,
    })
}

/// One step of a scene: when it starts, how long it lasts, the action as the plan names it,
/// what it acts on, and the path of the action that wrote it.
fn step_of(step: &Step) -> Value {
    let mut value = json!({
        "at_ms": step.start_ms,
        "duration_ms": step.duration_ms,
        "source": step.source,
    });
    // The plan writes an action as its name and its fields, which are kept as they are; what
    // only the player needs of a transition is left out.
    let action = serde_json::to_value(&step.action).unwrap_or(Value::Null);
    if let (Some(value), Some(action)) = (value.as_object_mut(), action.as_object()) {
        for (key, field) in action {
            if !matches!(key.as_str(), "matched" | "reduced" | "anchor") {
                value.insert(key.clone(), field.clone());
            }
        }
    }
    value
}

// ----------------------------------------------------------------------------- draft

/// The tool `draft`: start a new document under the root, from a template or from a text.
pub(super) fn draft(root: &Root, arguments: &Arguments) -> Result<Value, String> {
    let given = arguments.required("document")?;
    let template = arguments.text("template")?;
    let text = arguments.text("text")?;
    let title = arguments.text("title")?;
    let dry_run = arguments.flag("dry_run")?;
    if given.len() > MOST_PATH || given.chars().any(char::is_control) {
        return Err(format!(
            "The path of the document has a control character or more than {MOST_PATH} bytes, so nothing was written. Give a short path from the root in plain characters, such as `stories/how-dns-answers.lcl.xml`."
        ));
    }
    let target = root.new_path(given)?;
    let shown = root.shown(&target);
    let (syntax, stem) = place(root, &target, &shown)?;
    // A link counts, where it leads or not: nothing is written through one.
    if std::fs::symlink_metadata(&target).is_ok() {
        return Err(exists(&shown));
    }
    let text = match (template, text) {
        (Some(template), None) => from_template(template, title, &stem, syntax)?,
        (None, Some(text)) => {
            if title.is_some() {
                return Err(
                    "`title` goes with `template`. A text carries its own title, in `document`, so nothing was written: leave `title` out.".to_owned(),
                );
            }
            given_text(text)?.to_owned()
        }
        _ => {
            return Err(
                "Give `template` or `text`, and only one, so nothing was written: `template`, with a `title`, starts the story from a template that `guide` lists, and `text` from a document you wrote.".to_owned(),
            );
        }
    };
    let errors = |diagnostics: &[lcl::Diagnostic]| {
        diagnostics
            .iter()
            .filter(|diagnostic| diagnostic.severity == Severity::Error)
            .count()
    };
    // The text as given first, so that a diagnostic names a line of what the agent wrote.
    let (source, diagnostics, plan) = crate::compile_plan(&target, text.as_bytes());
    if errors(&diagnostics) > 0 {
        return Err(refused(&shown, &source, &diagnostics));
    }
    if plan.is_none() {
        return Err(format!(
            "The text of `{shown}` compiles to no plan, as a library of components does, so nothing was written. `draft` starts a story: give a document with its `document`, `model`, `views` and `stories`, outside `libraries/`."
        ));
    }
    let written = lcl::format::format_as(&source, syntax)
        .map_err(|found| refused(&shown, &source, &found))?;
    let formatted = written != source;
    let (written, diagnostics, _) = crate::compile_plan(&target, written.as_bytes());
    if errors(&diagnostics) > 0 {
        return Err(refused(&shown, &written, &diagnostics));
    }
    if !dry_run {
        if let Some(folder) = target.parent() {
            std::fs::create_dir_all(folder)
                .map_err(|error| format!("`{}` cannot be made: {error}.", root.shown(folder)))?;
        }
        crate::create_file(&target, written.as_bytes()).map_err(|error| {
            if error.kind() == std::io::ErrorKind::AlreadyExists {
                exists(&shown)
            } else {
                format!("`{shown}` cannot be written: {error}.")
            }
        })?;
    }
    let count = |severity: Severity| {
        diagnostics
            .iter()
            .filter(|diagnostic| diagnostic.severity == severity)
            .count()
    };
    let next = if dry_run {
        "Nothing was written. Call `draft` without `dry_run` to write the document."
    } else {
        "The story is a new file. Call `validate` and `storyboard` to check it, then `build` for its offline file. From now on it changes through `propose`, which the person accepts."
    };
    Ok(json!({
        "document": shown,
        "bytes": written.len(),
        "formatted": formatted,
        "errors": 0,
        "warnings": count(Severity::Warning),
        "info": count(Severity::Info),
        "diagnostics": diagnostics_of(&written, &diagnostics),
        "text": dry_run.then_some(&written),
        "written": !dry_run,
        "next": next,
    }))
}

/// The refusal of a name that a file, a folder or a link already has.
fn exists(shown: &str) -> String {
    format!(
        "`{shown}` already exists, and `draft` never writes over a file, so nothing was written. Give a name that no file has, or change the document that exists with `propose`, which a person accepts."
    )
}

/// The refusal of a text the compiler refuses, with each error as `validate` prints it.
fn refused(shown: &str, source: &str, diagnostics: &[lcl::Diagnostic]) -> String {
    let index = lcl::LineIndex::new(source);
    let found: Vec<&lcl::Diagnostic> = diagnostics
        .iter()
        .filter(|diagnostic| diagnostic.severity == Severity::Error)
        .collect();
    let rendered: String = found
        .iter()
        .map(|diagnostic| report::render(Path::new(shown), source, &index, diagnostic))
        .collect();
    format!(
        "The text has {}, so nothing was written. Correct it and call `draft` again.\n{}",
        report::plural(found.len(), "error", "errors"),
        rendered.trim_end()
    )
}

/// Where a draft may be written: the spelling its name gives and the name before its
/// extension, or why not. The name is the name of a document, in the form of an identifier,
/// and no folder on the way is hidden or one that a tool writes.
fn place(root: &Root, target: &Path, shown: &str) -> Result<(Syntax, String), String> {
    let name = target
        .file_name()
        .map(|name| name.to_string_lossy().into_owned())
        .unwrap_or_default();
    let not_a_document = || {
        format!(
            "`{shown}` is not a name of a document of LCL, so nothing was written. End the name with `.lcl.xml`, for XML, or `.lcl`, for YAML."
        )
    };
    let Some((syntax, stem)) = Syntax::ALL
        .into_iter()
        .find_map(|syntax| syntax.stem(&name).map(|stem| (syntax, stem.to_owned())))
    else {
        return Err(not_a_document());
    };
    if target.is_dir() {
        return Err(not_a_document());
    }
    let plain = stem.len() <= MOST_NAME
        && stem.starts_with(|first: char| first.is_ascii_lowercase())
        && stem
            .bytes()
            .all(|byte| byte.is_ascii_lowercase() || byte.is_ascii_digit() || byte == b'-');
    if !plain {
        return Err(format!(
            "`{shown}` is not a name `draft` gives a document, so nothing was written. Before its extension a name has lowercase letters, digits and hyphens, starts with a letter and has at most {MOST_NAME} characters, such as `how-dns-answers{}`.",
            syntax.extension()
        ));
    }
    let elsewhere = format!("stories/{name}");
    let folders = target
        .strip_prefix(root.path())
        .unwrap_or(target)
        .parent()
        .map(Path::components)
        .into_iter()
        .flatten();
    for folder in folders {
        let Component::Normal(folder) = folder else {
            continue;
        };
        let folder = folder.to_string_lossy();
        let writer = if folder.eq_ignore_ascii_case(lcl::layers::FOLDER) {
            Some((lcl::layers::FOLDER, "`discover` writes its layers"))
        } else if folder.eq_ignore_ascii_case(lcl::transaction::proposal::FOLDER) {
            Some((
                lcl::transaction::proposal::FOLDER,
                "`propose` writes its proposals",
            ))
        } else {
            None
        };
        if let Some((folder, writer)) = writer {
            return Err(format!(
                "`{shown}` is in `{folder}/`, where {writer}, so nothing was written. Give a path outside it, such as `{elsewhere}`."
            ));
        }
        if folder.starts_with('.') {
            return Err(format!(
                "`{shown}` is in a hidden folder, `{folder}`, which holds the settings of a tool, so nothing was written. Give a path outside it, such as `{elsewhere}`."
            ));
        }
    }
    Ok((syntax, stem))
}

/// The text an agent gave, when it is within the limit, not empty, and holds no secret.
fn given_text(text: &str) -> Result<&str, String> {
    if text.len() > MOST_DRAFT {
        return Err(format!(
            "The text has {} bytes, more than the {MOST_DRAFT} a draft may have, so nothing was written. Tell the story in fewer scenes, or in two documents.",
            text.len()
        ));
    }
    if text.trim().is_empty() {
        return Err(
            "The text is empty, so nothing was written. Give the text of a document: `guide` shows one.".to_owned(),
        );
    }
    if let Some(kind) = lcl_discover::secrets::found(text) {
        return Err(secret("text", kind));
    }
    Ok(text)
}

/// The refusal of a text or a title that holds what looks like a secret, which names its
/// kind and never repeats it.
fn secret(what: &str, kind: &str) -> String {
    format!(
        "The {what} holds text that looks like {kind}, so nothing was written. A story is read by people and played by others: leave the secret out."
    )
}

/// The text of a new document made from a template: the template with `title` as the
/// document's title and the title of each story that has one, and `id` as the document's
/// identifier, set by the compiler as the home page of the studio sets them; in YAML when
/// `syntax` asks for it.
fn from_template(
    template: &str,
    title: Option<&str>,
    id: &str,
    syntax: Syntax,
) -> Result<String, String> {
    let Some(text) = text_of_template(template) else {
        return Err(format!(
            "{} Nothing was written.",
            no_template(template).trim_end()
        ));
    };
    let Some(title) = title else {
        return Err(
            "A story from a template needs its `title`, the words a viewer reads as its name, so nothing was written. Give one, such as `How DNS answers`.".to_owned(),
        );
    };
    let title = title.trim();
    if title.is_empty() {
        return Err("A story needs a title, so nothing was written. Give `title` the words a viewer reads as the story's name.".to_owned());
    }
    if title.chars().count() > MOST_TITLE {
        return Err(format!(
            "A title has at most {MOST_TITLE} characters, and this one has {}, so nothing was written. Shorten it.",
            title.chars().count()
        ));
    }
    if title.chars().any(char::is_control) {
        return Err("The title has a control character, so nothing was written. Give it as plain words on one line.".to_owned());
    }
    if let Some(kind) = lcl_discover::secrets::found(title) {
        return Err(secret("title", kind));
    }
    let set = |path: String, text: &str| Operation::Set {
        path,
        value: lcl::transaction::Value::Text(text.to_owned()),
    };
    let tree = lcl::parse(text);
    let mut operations = vec![
        set("document/title".to_owned(), title),
        set("document/id".to_owned(), id),
    ];
    for story in list(&tree.root, "stories") {
        if let (Some(story), Some(_)) = (text_at(story, "id"), text_at(story, "title")) {
            operations.push(set(format!("stories/{story}/title"), title));
        }
    }
    let applied =
        lcl::transaction::apply(text, &Transaction::new(operations)).map_err(|refusal| {
            format!(
                "The template `{template}` does not take this title, so nothing was written: {}",
                refusal.message
            )
        })?;
    if syntax == Syntax::Xml {
        return Ok(applied.source);
    }
    lcl::convert::convert(&applied.source, Syntax::Xml, syntax).map_err(|_| {
        format!(
            "The template `{template}` cannot be written in {}, so nothing was written. Name the document `{id}{}`.",
            syntax.name(),
            Syntax::Xml.extension()
        )
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    /// The words in backticks of a sentence.
    fn quoted(sentence: &str) -> Vec<&str> {
        sentence.split('`').skip(1).step_by(2).collect()
    }

    #[test]
    fn every_template_of_the_library_is_carried_and_compiles() {
        let manifest = parsed(TEMPLATES);
        let listed: Vec<&str> = manifest["templates"]
            .as_array()
            .expect("a list")
            .iter()
            .filter_map(|template| template["id"].as_str())
            .collect();
        let carried: Vec<&str> = TEMPLATE_TEXTS.iter().map(|(id, _)| *id).collect();
        assert_eq!(
            listed, carried,
            "templates.json and the texts the server carries"
        );
        assert!(carried.contains(&EXAMPLE));
        for (id, text) in TEMPLATE_TEXTS {
            let compilation = lcl::compile(text);
            assert!(compilation.diagnostics.is_empty(), "{id}: {compilation:?}");
            let plan = compilation.plan.expect("a plan");
            let scenes: usize = plan.stories.iter().map(|story| story.scenes.len()).sum();
            assert_eq!(
                Some(scenes as u64),
                template(&manifest, id).and_then(|entry| entry["scenes"].as_u64()),
                "{id}"
            );
        }
    }

    #[test]
    fn the_words_of_the_guide_are_words_of_the_language() {
        // What `guide` says in sentences names only what exists: a key or an action of the
        // schema, a kind of view, a tool, an argument of `draft`, or the end of a file's name.
        let parts = lcl::schema::parts(Syntax::Xml);
        let actions = lcl::schema::actions(Syntax::Xml);
        let tools = super::super::tools::list();
        let known =
            |word: &str| {
                parts.iter().any(|part| {
                    part.keys
                        .iter()
                        .any(|key| key.name == word || key.choices.contains(&word))
                }) || actions.iter().any(|action| {
                    action.name == word || action.keys.iter().any(|key| key.name == word)
                }) || tools.iter().any(|tool| {
                    tool["name"] == word || tool["inputSchema"]["properties"].get(word).is_some()
                }) || Syntax::ALL.iter().any(|syntax| syntax.extension() == word)
            };
        for sentence in HOW {
            for word in quoted(sentence) {
                assert!(known(word), "`{word}` in: {sentence}");
            }
        }
        // The example writes every part the guide gives first, so each is seen once.
        let example = lcl::parse(text_of_template(EXAMPLE).expect("the example"));
        for at in FIRST_PARTS {
            if at == "stories/scenes/choices" {
                continue;
            }
            let mut node = Some(&example.root);
            for key in at.split('/') {
                node = node.and_then(|node| {
                    node.get(key)
                        .or_else(|| node.items().and_then(|items| items.first()?.get(key)))
                });
            }
            assert!(node.is_some(), "the example writes `{at}`");
        }
        for (topic, gives) in TOPICS {
            assert!(guided_topic(topic).is_ok(), "{topic}");
            assert!(gives.ends_with('.'), "{topic}");
        }
    }

    fn guided_topic(topic: &str) -> Result<Value, String> {
        let Value::Object(arguments) = json!({"topic": topic}) else {
            unreachable!("an object")
        };
        guided(&Arguments(&arguments), Syntax::Xml)
    }

    #[test]
    fn the_themes_and_the_codes_are_read_from_their_files() {
        let themes = guided_topic("themes").expect("the themes");
        assert_eq!(themes["themes"][0]["theme"], "light");
        assert!(
            themes["themes"][1]["description"]
                .as_str()
                .is_some_and(|d| d.contains("dark"))
        );
        assert!(
            themes["colors"]
                .as_array()
                .is_some_and(|c| !c.iter().any(|w| w == "$description"))
        );
        let codes = guided_topic("diagnostics").expect("the codes");
        for code in codes["diagnostics"].as_array().expect("a list") {
            assert!(
                code["title"].is_string() && code["pass"].is_string(),
                "{code}"
            );
        }
    }

    #[test]
    fn a_name_of_a_draft_is_the_name_of_a_document_outside_what_tools_write() {
        let folder = std::env::temp_dir().join(format!("lc-draft-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&folder);
        std::fs::create_dir_all(&folder).expect("the folder is made");
        let root = Root::open(&folder).expect("a root");
        let placed = |given: &str| {
            let target = root.new_path(given).expect("inside");
            place(&root, &target, &root.shown(&target))
        };
        assert_eq!(placed("a.lcl.xml"), Ok((Syntax::Xml, "a".to_owned())));
        assert_eq!(
            placed("stories/deep/how-dns-answers-2.lcl"),
            Ok((Syntax::Yaml, "how-dns-answers-2".to_owned()))
        );
        for given in [
            "a.xml",
            "a.lcl.json",
            "A.lcl",
            "2fa.lcl",
            "a b.lcl",
            "a_b.lcl",
            "é.lcl",
            "-a.lcl",
            "generated/a.lcl",
            "x/Generated/a.lcl",
            "proposals/a.lcl",
            "x/PROPOSALS/y/a.lcl",
            ".claude/a.lcl",
            "x/.git/a.lcl",
        ] {
            let refusal = placed(given).expect_err(given);
            assert!(
                refusal.contains("nothing was written"),
                "{given}: {refusal}"
            );
            assert!(
                refusal.starts_with(&format!("`{given}` is")),
                "{given}: {refusal}"
            );
        }
        let _ = std::fs::remove_dir_all(folder);
    }
}
