//! The page of the player: the offline file, one HTML page that holds the player and the plan
//! of one document and plays with no network, and the page `serve` sends for a document.
//!
//! The template is the player built by `packages/player/scripts/offline.mjs` (`pnpm offline`),
//! committed in `apps/cli/assets/offline-player.html`; `pnpm offline:check` fails when it
//! differs from the player. Its content security policy allows only its own script and style
//! sheet; the command line fills in what each kind of page adds ([`Mode`]): the compiler's
//! WebAssembly where the page edits the document, and requests to the server only in the page
//! `serve` sends. An offline file makes no request.

/// The built player, with one marker for each part the command line fills.
const TEMPLATE: &str = include_str!("../assets/offline-player.html");

/// The marker inside the `script-src` of the page's policy, filled with what the page may do
/// beyond running its own script: one of [`Mode::policy`].
const POLICY_MARKER: &str = "<!--lonely-chart:policy-->";

/// The marker of the title, inside `<title>`.
const TITLE_MARKER: &str = "<!--lonely-chart:title-->";

/// The marker of the plan, inside `<script id="lc-plan" type="application/json">`.
const PLAN_MARKER: &str = "<!--lonely-chart:plan-->";

/// The marker of what the editor of the page edits, inside `<script id="lc-edit"
/// type="application/json">`.
const EDIT_MARKER: &str = "<!--lonely-chart:edit-->";

/// The marker of the pictures of the plan's captures, inside `<script id="lc-pictures"
/// type="application/json">`: each path with its `data:image/png` address (decision record 48).
const PICTURES_MARKER: &str = "<!--lonely-chart:pictures-->";

/// The most bytes of one picture a page carries: its `data:` address stays under the 8 MiB the
/// player draws.
pub const MOST_PICTURE: usize = 6 * 1024 * 1024;

/// The marker of the compiler, inside `<script id="lc-compiler" type="application/wasm">`,
/// filled with the module in base 64 in an editable file and left empty otherwise.
const COMPILER_MARKER: &str = "<!--lonely-chart:compiler-->";

/// The marker of the images of the plan, a JSON object from a path to a `data:` address.
const IMAGES_MARKER: &str = "<!--lonely-chart:images-->";

/// What the policy of a page served by `serve` adds: the compiler's WebAssembly, and requests
/// to the server it came from, which reads and saves the document.
pub const SERVED_POLICY: &str = " 'wasm-unsafe-eval'; connect-src 'self'";

/// What the policy of an editable offline file adds: the compiler's WebAssembly, and still no
/// request.
pub const FILE_POLICY: &str = " 'wasm-unsafe-eval'; connect-src 'none'";

/// What the policy of an offline file written with `--play-only` adds: no request.
pub const PLAY_ONLY_POLICY: &str = "; connect-src 'none'";

/// How the page lets the document be edited
/// ([design 28](https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/designs/28-edit-a-presentation.md)).
#[derive(Clone, Copy, Debug)]
pub enum Mode<'a> {
    /// The page `serve` sends: the editor reads and saves the document through the server.
    Served,
    /// The offline file, carrying the document's text, the files it names and the texts it
    /// reads, the bundles of the asset sets it imports, and the compiler, so that it edits
    /// itself and saves a new copy.
    File(&'a Source),
    /// The offline file of `build --html --play-only`: it carries neither the text nor the
    /// compiler, and offers no editor.
    PlayOnly,
}

/// What an editable offline file carries of its document.
#[derive(Clone, Debug, Default, PartialEq, Eq)]
pub struct Source {
    /// The name of the document's file, such as `document.lcl`.
    pub path: String,
    /// The text of the document, comments included.
    pub text: String,
    /// The files the document names that exist, by their path from its folder.
    pub files: Vec<String>,
    /// The texts of the files it reads, such as the Mermaid file of a view, by path.
    pub texts: std::collections::BTreeMap<String, String>,
}

impl Mode<'_> {
    /// What the policy of the page adds after the hash of its script.
    #[must_use]
    pub const fn policy(&self) -> &'static str {
        match self {
            Self::Served => SERVED_POLICY,
            Self::File(_) => FILE_POLICY,
            Self::PlayOnly => PLAY_ONLY_POLICY,
        }
    }

    /// What the editor of the page reads, as JSON: `{"mode":"served"}`, the source of an
    /// editable file with its keys in order, or `null`.
    fn edit_json(&self) -> String {
        match self {
            Self::Served => r#"{"mode":"served"}"#.to_owned(),
            Self::File(source) => serde_json::json!({
                "files": source.files,
                "mode": "file",
                "path": source.path,
                "sets": sets_of(&source.text),
                "text": source.text,
                "texts": source.texts,
            })
            .to_string(),
            Self::PlayOnly => "null".to_owned(),
        }
    }
}

/// The bundles of the official asset sets a document imports, each once, in the order written:
/// the module an editable file carries holds no drawing, so the file carries the sets its
/// document uses (decision record 42). A set imported later in the file's editor does not
/// arrive, since the file makes no request; the editor says so with `LCL-R063`.
fn sets_of(text: &str) -> Vec<serde_json::Value> {
    let mut names: Vec<String> = Vec::new();
    for import in lcl::assets::imported(text) {
        if !names.contains(&import.name) {
            names.push(import.name);
        }
    }
    names
        .iter()
        .filter_map(|name| lcl::assets::bundle(name))
        .map(|bundle| serde_json::from_str(&bundle).expect("a bundle is JSON"))
        .collect()
}

/// The pictures the captures of `plan` name, as the JSON the page carries: each path once,
/// with its `data:image/png` address, read with `read`. A picture that cannot be read, is not
/// a PNG or is larger than [`MOST_PICTURE`] is left out, and the player shows its record
/// without it.
///
/// ```text
/// pictures(&plan, |path| std::fs::read(folder.join(path)).ok())
/// // {"generated/captures/root.png":"data:image/png;base64,iVBORw0KGgo..."}
/// ```
pub fn pictures(plan: &lcl::lowering::Plan, read: impl Fn(&str) -> Option<Vec<u8>>) -> String {
    let mut found = serde_json::Map::new();
    for path in plan
        .evidence
        .iter()
        .filter_map(|record| record.image.as_deref())
    {
        if found.contains_key(path) {
            continue;
        }
        if let Some(bytes) = read(path)
            .filter(|bytes| bytes.starts_with(b"\x89PNG\r\n\x1a\n") && bytes.len() <= MOST_PICTURE)
        {
            found.insert(
                path.to_owned(),
                serde_json::Value::String(format!("data:image/png;base64,{}", base64(&bytes))),
            );
        }
    }
    serde_json::Value::Object(found).to_string()
}

/// The offline page of a plan: the template with the title, the plan, the policy, what the
/// editor reads, the pictures of its captures, and in an editable file the compiler, each in
/// its place.
///
/// The title is escaped as HTML text. In the plan and in the JSON of the editor every `<`
/// becomes `\u003c`, which JSON reads as the same character, so that no text of the document
/// can end the element that holds it, or open a comment in it, and run as part of the page.
/// The compiler is base 64, which holds no `<`.
pub fn page(
    title: &str,
    plan_json: &str,
    images_json: &str,
    pictures_json: &str,
    mode: Mode,
) -> String {
    let edit = mode.edit_json();
    let compiler = match mode {
        Mode::File(_) => base64(crate::studio::COMPILER),
        Mode::Served | Mode::PlayOnly => String::new(),
    };
    let mut page = String::with_capacity(
        TEMPLATE.len()
            + title.len()
            + plan_json.len()
            + images_json.len()
            + edit.len()
            + pictures_json.len()
            + compiler.len(),
    );
    let rest = TEMPLATE;
    let (before, rest) = split_once_exactly(rest, POLICY_MARKER);
    page.push_str(before);
    page.push_str(mode.policy());
    let (before, rest) = split_once_exactly(rest, TITLE_MARKER);
    page.push_str(before);
    push_escaped_text(&mut page, title);
    let (before, rest) = split_once_exactly(rest, PLAN_MARKER);
    page.push_str(before);
    push_json(&mut page, plan_json);
    let (before, rest) = split_once_exactly(rest, IMAGES_MARKER);
    page.push_str(before);
    push_json(&mut page, images_json);
    let (before, rest) = split_once_exactly(rest, EDIT_MARKER);
    page.push_str(before);
    push_json(&mut page, &edit);
    let (before, rest) = split_once_exactly(rest, PICTURES_MARKER);
    page.push_str(before);
    push_json(&mut page, pictures_json);
    let (before, rest) = split_once_exactly(rest, COMPILER_MARKER);
    page.push_str(before);
    page.push_str(&compiler);
    page.push_str(rest);
    page
}

/// JSON with every `<` written `\u003c`.
fn push_json(page: &mut String, json: &str) {
    for character in json.chars() {
        if character == '<' {
            page.push_str("\\u003c");
        } else {
            page.push(character);
        }
    }
}

/// The `data:` address of a checked image, its type taken from its bytes: what a page's
/// compiler and player read an image from.
///
/// ```text
/// data_address(png) == "data:image/png;base64,iVBORw0KGgo..."
/// ```
pub fn data_address(image: &lcl::image::Image) -> String {
    format!("data:{};base64,{}", image.kind.mime(), base64(&image.bytes))
}

/// The images among the texts a document reads, for the element `lc-images` of a page: a
/// JSON object from each path to the `data:` address of its cleaned bytes, `{}` when there is
/// none.
#[must_use]
pub fn images_json(texts: &std::collections::BTreeMap<String, String>) -> String {
    let addresses: std::collections::BTreeMap<&str, &str> = texts
        .iter()
        .filter(|(_, text)| text.starts_with("data:image/"))
        .map(|(path, text)| (path.as_str(), text.as_str()))
        .collect();
    serde_json::to_string(&addresses).expect("addresses are plain JSON")
}

/// The bytes in base 64, with padding and no line breaks (RFC 4648, section 4).
///
/// ```text
/// base64(b"lcl") == "bGNs"
/// base64(b"lc") == "bGM="
/// ```
fn base64(bytes: &[u8]) -> String {
    const ALPHABET: &[u8; 64] = b"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
    let mut text = String::with_capacity(bytes.len().div_ceil(3) * 4);
    for chunk in bytes.chunks(3) {
        let [a, b, c] = [
            chunk[0],
            *chunk.get(1).unwrap_or(&0),
            *chunk.get(2).unwrap_or(&0),
        ];
        let joined = (u32::from(a) << 16) | (u32::from(b) << 8) | u32::from(c);
        for (index, shift) in [18, 12, 6, 0].into_iter().enumerate() {
            if index <= chunk.len() {
                text.push(char::from(ALPHABET[((joined >> shift) & 63) as usize]));
            } else {
                text.push('=');
            }
        }
    }
    text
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

    fn source() -> Source {
        Source {
            path: "document.lcl".to_owned(),
            text: "lcl: 1.0\n# </script><script>alert(1)</script><!--\n".to_owned(),
            files: vec!["diagrams/order.mmd".to_owned()],
            texts: [(
                "diagrams/order.mmd".to_owned(),
                "flowchart TD\n  a --> b\n".to_owned(),
            )]
            .into(),
        }
    }

    /// The text of the element `<script id="{id}" ...>` of a page.
    fn element<'a>(page: &'a str, id: &str) -> &'a str {
        let start = page
            .find(&format!(r#"<script id="{id}""#))
            .expect("the element");
        let open = start + page[start..].find('>').expect("its tag") + 1;
        let end = open + page[open..].find("</script>").expect("its end");
        &page[open..end]
    }

    /// The content security policy the page carries.
    fn policy(page: &str) -> &str {
        let prefix = r#"http-equiv="Content-Security-Policy" content=""#;
        let start = page.find(prefix).expect("the policy") + prefix.len();
        &page[start..start + page[start..].find('"').expect("its end")]
    }

    #[test]
    fn the_images_of_a_page_are_the_image_addresses_among_its_texts() {
        let texts = std::collections::BTreeMap::from([
            ("flow.mmd".to_owned(), "flowchart TD\n".to_owned()),
            (
                "shot.png".to_owned(),
                "data:image/png;base64,iVBORw0KGgo=".to_owned(),
            ),
        ]);
        assert_eq!(
            images_json(&texts),
            r#"{"shot.png":"data:image/png;base64,iVBORw0KGgo="}"#
        );
        let page = page("x", "{}", &images_json(&texts), "{}", Mode::PlayOnly);
        assert_eq!(
            element(&page, "lc-images"),
            r#"{"shot.png":"data:image/png;base64,iVBORw0KGgo="}"#
        );
    }

    #[test]
    fn the_template_holds_each_marker_once_in_the_order_they_are_filled() {
        let mut at = 0;
        for marker in [
            POLICY_MARKER,
            TITLE_MARKER,
            PLAN_MARKER,
            IMAGES_MARKER,
            EDIT_MARKER,
            COMPILER_MARKER,
        ] {
            assert_eq!(TEMPLATE.matches(marker).count(), 1, "{marker}");
            let found = TEMPLATE.find(marker).expect("the marker");
            assert!(found > at, "{marker} comes after the one before");
            at = found;
        }
    }

    #[test]
    fn the_page_holds_the_title_and_the_plan_and_no_marker() {
        let page = page("Seven layers", r#"{"plan":0}"#, "{}", "{}", Mode::Served);
        assert!(page.contains("<title>Seven layers</title>"));
        assert_eq!(element(&page, "lc-plan"), r#"{"plan":0}"#);
        assert!(!page.contains("<!--lonely-chart:"));
    }

    #[test]
    fn the_title_is_escaped() {
        let page = page("<b>A & B</b>", "{}", "{}", "{}", Mode::PlayOnly);
        assert!(page.contains("<title>&lt;b&gt;A &amp; B&lt;/b&gt;</title>"));
    }

    #[test]
    fn text_of_the_plan_cannot_end_its_element() {
        let plan = r#"{"title":"</script><script>alert(1)</script><!--"}"#;
        let page = page("x", plan, "{}", "{}", Mode::PlayOnly);
        assert_eq!(element(&page, "lc-plan"), plan.replace('<', r"\u003c"));
    }

    #[test]
    fn an_offline_file_allows_no_request() {
        for mode in [Mode::File(&source()), Mode::PlayOnly] {
            let page = page("x", "{}", "{}", "{}", mode);
            let policy = policy(&page);
            assert!(
                policy.starts_with("default-src 'none'; script-src 'sha256-"),
                "{policy}"
            );
            assert_eq!(policy.matches("connect-src").count(), 1);
            assert!(policy.contains("connect-src 'none'"));
            assert!(!policy.contains("'self'"));
            assert!(!policy.contains("unsafe-inline") && !policy.contains("'unsafe-eval'"));
        }
    }

    #[test]
    fn the_page_of_serve_reaches_its_server_and_runs_the_compiler_but_carries_neither_text_nor_module()
     {
        let page = page("x", "{}", "{}", "{}", Mode::Served);
        assert!(policy(&page).contains("'wasm-unsafe-eval'; connect-src 'self'"));
        assert_eq!(element(&page, "lc-edit"), r#"{"mode":"served"}"#);
        assert_eq!(element(&page, "lc-compiler"), "");
    }

    #[test]
    fn a_play_only_file_carries_neither_the_text_nor_the_compiler() {
        let page = page("x", "{}", "{}", "{}", Mode::PlayOnly);
        assert!(!policy(&page).contains("wasm-unsafe-eval"));
        assert_eq!(element(&page, "lc-edit"), "null");
        assert_eq!(element(&page, "lc-compiler"), "");
    }

    #[test]
    fn an_editable_file_carries_its_text_its_files_and_the_compiler_safely() {
        let source = source();
        let page = page("x", "{}", "{}", "{}", Mode::File(&source));
        assert!(policy(&page).contains("'wasm-unsafe-eval'; connect-src 'none'"));
        let edit = element(&page, "lc-edit");
        assert!(!edit.contains('<'), "every < is escaped");
        let read: serde_json::Value = serde_json::from_str(edit).expect("JSON");
        assert_eq!(read["mode"], "file");
        assert_eq!(read["path"], "document.lcl");
        assert_eq!(read["text"], source.text.as_str());
        assert_eq!(read["files"], serde_json::json!(["diagrams/order.mmd"]));
        assert_eq!(
            read["texts"]["diagrams/order.mmd"],
            "flowchart TD\n  a --> b\n"
        );
        // The page has exactly the script elements of the template: none came from the text.
        assert_eq!(page.matches("<script").count(), 6);
        assert_eq!(
            element(&page, "lc-compiler"),
            base64(crate::studio::COMPILER)
        );
    }

    /// A page carries the picture of each capture once, as a `data:` address, and leaves out
    /// a file that cannot be read, is not a PNG or is too large.
    #[test]
    fn a_page_carries_the_pictures_its_captures_name_and_nothing_else() {
        let folder = std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
            .join("../../tests/fixtures/valid/118-capture");
        let source = std::fs::read_to_string(folder.join("document.lcl.xml")).unwrap();
        let plan = lcl::compile_as(
            &source,
            lcl::Syntax::Xml,
            &lcl::resolution::Folder(folder.clone()),
        )
        .plan
        .expect("the fixture compiles");
        let read = |path: &str| std::fs::read(folder.join(path)).ok();
        let carried: serde_json::Value = serde_json::from_str(&pictures(&plan, read)).unwrap();
        let address = carried["captures/checkout.png"].as_str().unwrap();
        assert!(address.starts_with("data:image/png;base64,iVBORw0KGgo"));
        assert_eq!(
            carried.as_object().unwrap().len(),
            1,
            "two records, one picture"
        );
        for bytes in [b"GIF89a".to_vec(), vec![0x89; MOST_PICTURE + 1]] {
            assert_eq!(pictures_of(&plan, &bytes), "{}");
        }
        let mut large = b"\x89PNG\r\n\x1a\n".to_vec();
        large.resize(MOST_PICTURE + 1, 0);
        assert_eq!(pictures_of(&plan, &large), "{}");
        assert_eq!(pictures(&plan, |_| None), "{}");
        let page = page("x", "{}", "{}", &pictures(&plan, read), Mode::PlayOnly);
        assert!(element(&page, "lc-pictures").starts_with(r#"{"captures/checkout.png":"data:"#));
    }

    fn pictures_of(plan: &lcl::lowering::Plan, bytes: &[u8]) -> String {
        pictures(plan, |_| Some(bytes.to_vec()))
    }

    #[test]
    fn an_editable_file_carries_the_sets_its_document_imports_and_no_other() {
        let source = Source {
            path: "document.lcl".to_owned(),
            text: "lcl: 1.0\nimports:\n  - {assets: lonely-chart/shapes, version: 0.1.0}\n  - {assets: lonely-chart/shapes, version: 0.1.0, as: again}\n  - {assets: lonely-chart/nothing}\n".to_owned(),
            ..Source::default()
        };
        let page = page("x", "{}", "{}", "{}", Mode::File(&source));
        let read: serde_json::Value =
            serde_json::from_str(element(&page, "lc-edit")).expect("JSON");
        let sets = read["sets"].as_array().expect("a list of bundles");
        assert_eq!(sets.len(), 1, "each set once, and only an official one");
        assert_eq!(sets[0]["set"], "lonely-chart/shapes");
        assert!(
            sets[0]["files"]["cylinder.svg"]
                .as_str()
                .unwrap()
                .starts_with("<svg")
        );
        let none = page_of_text("lcl: 1.0\n");
        assert_eq!(none["sets"], serde_json::json!([]));
    }

    fn page_of_text(text: &str) -> serde_json::Value {
        let source = Source {
            text: text.to_owned(),
            ..Source::default()
        };
        serde_json::from_str(element(
            &page("x", "{}", "{}", "{}", Mode::File(&source)),
            "lc-edit",
        ))
        .expect("JSON")
    }

    #[test]
    fn base64_follows_rfc_4648() {
        // The test vectors of RFC 4648, section 10.
        for (bytes, text) in [
            ("", ""),
            ("f", "Zg=="),
            ("fo", "Zm8="),
            ("foo", "Zm9v"),
            ("foob", "Zm9vYg=="),
            ("fooba", "Zm9vYmE="),
            ("foobar", "Zm9vYmFy"),
        ] {
            assert_eq!(base64(bytes.as_bytes()), text);
        }
        assert_eq!(base64(&[0xff, 0xfe, 0xfd]), "//79");
    }
}
