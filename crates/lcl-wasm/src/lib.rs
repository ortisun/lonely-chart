//! The compiler of LCL for the browser.
//!
//! The crate `lcl` is compiled to WebAssembly unchanged, and this crate gives its two answers
//! a browser needs as JSON: [`compile()`], the diagnostics and the plan of a document, and
//! [`format()`], its canonical form. The same functions run natively, which is how the tests
//! prove that the browser and the command line give the same output
//! ([decision record 2](https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/decisions/0002-one-compiler-in-rust-for-native-and-browser.md)).
//!
//! ```
//! let answer: serde_json::Value =
//!     serde_json::from_str(&lcl_wasm::compile("lcl: 1.0\ndocument:\n  id: x\n  title: A story\n", &[]))?;
//! assert_eq!(answer["diagnostics"], serde_json::json!([]));
//! assert_eq!(answer["plan"]["document"]["title"], "A story");
//! # Ok::<(), serde_json::Error>(())
//! ```
//!
//! A studio keeps a document open in an [`Editing`] session, which applies transactions and
//! answers where a path is written and which path holds a place
//! ([design 10](https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/designs/10-the-studio.md),
//! contract 1).
//!
//! The module `exports` gives these functions to JavaScript; `@lonely-chart/compiler` is the
//! TypeScript side. [`compiler_schema`] is the JSON Schema of the answers, from which the
//! TypeScript types are generated.

#[cfg(target_arch = "wasm32")]
mod exports;
mod session;

pub use session::{
    Applied, ApplyAnswer, AssetImports, AssetSets, Described, Editing, Located, OfferedAsset,
    OfferedSet, PatchChange, PathAt, Refused, SetImport, TransactionInput, asset_imports,
    asset_sets,
};

use lcl::{Diagnostic, LineIndex, Severity};
use schemars::JsonSchema;
use serde::Serialize;

/// The answer of [`compile()`], for its schema: [`compile()`] writes it directly, with the
/// text of the plan placed as `lonely-chart build` writes it, never parsed again.
#[derive(JsonSchema)]
pub struct Compiled {
    /// Every diagnostic of the passes that ran, in the order of their spans.
    pub diagnostics: Vec<Reported>,
    /// The plan, as `lonely-chart build` writes it, or `null` when a diagnostic is an error.
    pub plan: Option<serde_json::Value>,
}

/// The answer of [`format()`].
#[derive(Serialize, JsonSchema)]
pub struct Formatted {
    /// The document in the canonical form, or `null` when the parser refuses it.
    pub text: Option<String>,
    /// The errors of the parse that stop the formatter; empty when `text` is given.
    pub diagnostics: Vec<Reported>,
}

/// A diagnostic, with its places given in the ways an editor needs them.
#[derive(Serialize, JsonSchema)]
pub struct Reported {
    /// The stable code, such as `LCL-P008`.
    pub code: String,
    /// How much it matters.
    pub severity: Level,
    /// What is wrong and what to do.
    pub message: String,
    /// Where the part of the source it is about starts.
    pub start: Place,
    /// Where it ends, after its last character.
    pub end: Place,
    /// Other parts of the source that explain it.
    pub related: Vec<RelatedPlace>,
    /// The text that replaces the part from `start` to `end`, when the repair is certain.
    pub fix: Option<String>,
    /// The path of the innermost key or item that holds the start, as a transaction names
    /// it, such as `views/cluster/appearances/web-1/at`, so that a canvas and a storyboard can
    /// mark what it is about; `null` outside every key.
    pub path: Option<String>,
}

/// The severity of a diagnostic.
#[derive(Serialize, JsonSchema, Clone, Copy)]
#[serde(rename_all = "lowercase")]
pub enum Level {
    /// The document cannot be compiled.
    Error,
    /// The document compiles, but probably not as the author meant.
    Warning,
    /// A fact worth knowing.
    Info,
}

/// A related part of the source, with why it is related.
#[derive(Serialize, JsonSchema)]
pub struct RelatedPlace {
    /// Why it is related.
    pub message: String,
    /// Where it starts.
    pub start: Place,
    /// Where it ends.
    pub end: Place,
}

/// A place in the source.
#[derive(Serialize, JsonSchema)]
pub struct Place {
    /// The offset in bytes of UTF-8, as the compiler counts.
    pub offset: usize,
    /// The offset in units of UTF-16, as a JavaScript string counts: `source.slice(index)`.
    pub index: usize,
    /// The line, from 1.
    pub line: usize,
    /// The column, from 1, in characters.
    pub column: usize,
}

/// Compile a document and give its diagnostics and its plan as JSON, in the form of
/// [`Compiled`].
///
/// `files` are the paths of the files the document may name, relative to its folder, as a
/// browser knows them: a path the document names is found when it is in the list.
///
/// # Panics
///
/// Never in practice: the plan and the answer are always written as JSON.
///
/// ```
/// let source = "lcl: 1.0\ndocument:\n  id: x\n  title: A story\n  tittle: A typo\n";
/// let answer: serde_json::Value = serde_json::from_str(&lcl_wasm::compile(source, &[]))?;
/// assert_eq!(answer["diagnostics"][0]["severity"], "error");
/// assert_eq!(answer["diagnostics"][0]["start"]["line"], 5);
/// assert!(answer["plan"].is_null());
/// # Ok::<(), serde_json::Error>(())
/// ```
#[must_use]
pub fn compile(source: &str, files: &[&str]) -> String {
    compile_in(source, &Files::listed(files))
}

/// Compile a document as [`compile()`] does, with the texts of some of its files, as pairs of a
/// path and its text: a view that draws a file, such as a Mermaid view, reads it from here. A
/// file whose text is not given is still found by its path, and the view says that it was not
/// read (LCL-R042).
///
/// # Panics
///
/// Never in practice: the plan and the answer are always written as JSON.
///
/// ```
/// let source = "lcl: 1.0\ndocument:\n  id: x\n  title: y\nviews:\n  - id: flow\n    kind: mermaid\n    source: flow.mmd\n";
/// let flow = "flowchart LR\n  a[Ask] --> b[Answer]\n";
/// let answer: serde_json::Value =
///     serde_json::from_str(&lcl_wasm::compile_with(source, &["flow.mmd"], &[("flow.mmd", flow)]))?;
/// assert_eq!(answer["diagnostics"], serde_json::json!([]));
/// assert_eq!(answer["plan"]["views"][0]["appearances"][0]["part"]["text"], "Ask");
/// # Ok::<(), serde_json::Error>(())
/// ```
#[must_use]
pub fn compile_with(source: &str, files: &[&str], texts: &[(&str, &str)]) -> String {
    compile_in(
        source,
        &Files {
            paths: files,
            texts,
        },
    )
}

/// Compile a document with the files of any package, as [`compile()`] does with a list. The
/// native tests give it the folder of the document, as the command line does, to compare the
/// two.
///
/// # Panics
///
/// Never in practice: the plan and the answer are always written as JSON.
///
/// ```
/// let folder = lcl::resolution::Folder(std::path::PathBuf::from("."));
/// let answer = lcl_wasm::compile_in("lcl: 1.0\ndocument:\n  id: x\n  title: y\n", &folder);
/// assert!(answer.starts_with("{\"diagnostics\":[],\"plan\":{"));
/// ```
#[must_use]
pub fn compile_in(source: &str, package: &dyn lcl::resolution::Package) -> String {
    let compilation = lcl::compile_in(source, package);
    let tree = lcl::syntax::parse(source);
    let diagnostics = report(source, &compilation.diagnostics, Some(&tree));
    let plan = compilation.plan.map(|plan| plan.to_json());
    let plan = plan.as_deref().unwrap_or("null");
    let mut answer = String::with_capacity(plan.len() + 64);
    answer.push_str("{\"diagnostics\":");
    answer.push_str(&serde_json::to_string(&diagnostics).expect("diagnostics are plain JSON"));
    answer.push_str(",\"plan\":");
    answer.push_str(plan);
    answer.push('}');
    answer
}

/// The answer of [`provide_set`]: the name of the set given, or why it was refused.
#[derive(serde::Serialize, schemars::JsonSchema)]
pub struct Provided {
    /// The name of the set the compiler now has, such as `lonely-chart/icons`.
    pub provided: Option<String>,
    /// Why the bundle was refused, in words for a person.
    pub refused: Option<String>,
}

/// The answer of [`missing_sets`]: the sets a document imports whose drawings the compiler
/// does not have yet.
#[derive(serde::Serialize, schemars::JsonSchema)]
pub struct Missing {
    /// The names of the sets, in the order the document imports them.
    pub sets: Vec<String>,
}

/// Give the compiler the drawings of an official asset set, a bundle in JSON as
/// `lonely-chart serve` gives it at `studio/sets/<folder>.json`. Gives a [`Provided`] in JSON.
/// The WebAssembly module carries no drawing; a page gives it each set a document imports
/// (decision record 42).
///
/// # Panics
///
/// Never in practice: the answer is always written as JSON.
///
/// ```
/// let bundle = lcl::assets::bundle("lonely-chart/shapes").expect("compiled in natively");
/// let answer: serde_json::Value = serde_json::from_str(&lcl_wasm::provide_set(&bundle))?;
/// assert_eq!(answer["provided"], "lonely-chart/shapes");
/// let refused: serde_json::Value = serde_json::from_str(&lcl_wasm::provide_set("{}"))?;
/// assert!(refused["refused"].as_str().unwrap().starts_with("The asset set is not in the form of a bundle"));
/// # Ok::<(), serde_json::Error>(())
/// ```
#[must_use]
pub fn provide_set(bundle: &str) -> String {
    let answer = match lcl::assets::provide(bundle) {
        Ok(name) => Provided {
            provided: Some(name.to_owned()),
            refused: None,
        },
        Err(reason) => Provided {
            provided: None,
            refused: Some(reason),
        },
    };
    serde_json::to_string(&answer).expect("the answer is plain JSON")
}

/// The official asset sets the document `source` imports whose drawings the compiler does not
/// have yet, as a [`Missing`] in JSON: what a page fetches and gives [`provide_set`] before it
/// opens the document.
///
/// # Panics
///
/// Never in practice: the answer is always written as JSON.
///
/// ```
/// let source = "lcl: 1.0\nimports:\n  - {assets: lonely-chart/shapes, version: 0.1.0}\n";
/// assert_eq!(lcl_wasm::missing_sets(source), r#"{"sets":[]}"#);
/// ```
#[must_use]
pub fn missing_sets(source: &str) -> String {
    let sets = lcl::assets::missing(source)
        .into_iter()
        .map(str::to_owned)
        .collect();
    serde_json::to_string(&Missing { sets }).expect("the answer is plain JSON")
}

/// Write a document in the canonical form and give it as JSON, in the form of [`Formatted`].
///
/// # Panics
///
/// Never in practice: the answer is always written as JSON.
///
/// ```
/// let answer: serde_json::Value = serde_json::from_str(&lcl_wasm::format("lcl:   1.0\n"))?;
/// assert_eq!(answer["text"], "lcl: 1.0\n");
/// # Ok::<(), serde_json::Error>(())
/// ```
#[must_use]
pub fn format(source: &str) -> String {
    let answer = match lcl::format::format(source) {
        Ok(text) => Formatted {
            text: Some(text),
            diagnostics: Vec::new(),
        },
        Err(errors) => Formatted {
            text: None,
            diagnostics: report(source, &errors, None),
        },
    };
    serde_json::to_string(&answer).expect("the answer is plain JSON")
}

/// The JSON Schema of the answers, kept in `packages/contracts/compiler.schema.json`: its
/// root is [`Compiled`], and [`Formatted`] is among its definitions.
///
/// # Panics
///
/// Never in practice: a schema is always written as JSON.
///
/// ```
/// assert!(lcl_wasm::compiler_schema().contains("\"Formatted\""));
/// ```
#[must_use]
pub fn compiler_schema() -> String {
    let mut generator = schemars::generate::SchemaSettings::default().into_generator();
    generator.subschema_for::<Formatted>();
    generator.subschema_for::<TransactionInput>();
    generator.subschema_for::<ApplyAnswer>();
    generator.subschema_for::<Located>();
    generator.subschema_for::<PathAt>();
    generator.subschema_for::<Described>();
    generator.subschema_for::<AssetSets>();
    generator.subschema_for::<AssetImports>();
    generator.subschema_for::<Provided>();
    generator.subschema_for::<Missing>();
    let schema = generator.into_root_schema_for::<Compiled>();
    let mut schema = serde_json::to_value(&schema).expect("a schema is plain JSON");
    // Every field of an answer is written, `null` included, so every property is required.
    // The plan has its own schema, `plan.schema.json`; here it is an object or `null`.
    schema["properties"]["plan"]["type"] = serde_json::json!(["object", "null"]);
    require_every_property(&mut schema);
    // The transaction a studio sends is not an answer: what it leaves out takes its default.
    if let Some(definitions) = schema["$defs"].as_object_mut() {
        definitions
            .iter_mut()
            .filter(|(name, _)| name.as_str() != "TransactionInput")
            .for_each(|(_, definition)| require_every_property(definition));
    }
    let mut json = serde_json::to_string_pretty(&schema).expect("a schema is plain JSON");
    json.push('\n');
    json
}

fn require_every_property(schema: &mut serde_json::Value) {
    let names: Vec<serde_json::Value> = schema["properties"]
        .as_object()
        .map(|properties| {
            properties
                .keys()
                .cloned()
                .map(serde_json::Value::String)
                .collect()
        })
        .unwrap_or_default();
    if !names.is_empty() {
        schema["required"] = serde_json::Value::Array(names);
    }
}

/// The place of one byte of a source.
fn place_of(source: &str, offset: usize) -> Place {
    let position = LineIndex::new(source).position(source, offset);
    Place {
        offset,
        index: lcl::transaction::unit_of_byte(source, offset),
        line: position.line,
        column: position.column,
    }
}

/// The files a browser gives: a path is in the package when it is in the list, and its text is
/// read when it was given.
struct Files<'a> {
    paths: &'a [&'a str],
    texts: &'a [(&'a str, &'a str)],
}

impl<'a> Files<'a> {
    /// Files known only by their paths.
    fn listed(paths: &'a [&'a str]) -> Self {
        Self { paths, texts: &[] }
    }
}

impl lcl::resolution::Package for Files<'_> {
    fn contains(&self, path: &str) -> bool {
        self.paths.contains(&path)
    }

    fn text(&self, path: &str, limit: usize) -> lcl::resolution::Text {
        match self.texts.iter().find(|(given, _)| *given == path) {
            Some((_, text)) if self.contains(path) => {
                lcl::resolution::Text::of(text.as_bytes(), limit)
            }
            _ => lcl::resolution::Text::NotGiven,
        }
    }

    /// The bytes of an image, given among the texts as a `data:` address in base 64, as
    /// `data:image/png;base64,iVBOR...`: a browser passes an image the way it passes a text,
    /// so the compiler's interface keeps its three parts.
    fn bytes(&self, path: &str, limit: usize) -> lcl::resolution::Bytes {
        let given = self
            .texts
            .iter()
            .find(|(given, _)| *given == path)
            .filter(|_| self.contains(path))
            .and_then(|(_, text)| text.strip_prefix("data:"))
            .and_then(|address| address.split_once(";base64,"));
        match given {
            Some((_, encoded)) => match decode_base64(encoded) {
                Some(bytes) => lcl::resolution::Bytes::of(&bytes, limit),
                None => lcl::resolution::Bytes::Refused(
                    "its address is not base 64 of RFC 4648".to_owned(),
                ),
            },
            None => lcl::resolution::Bytes::NotGiven,
        }
    }
}

/// The bytes of a text in base 64 (RFC 4648, section 4), with or without padding, or None
/// when it holds another character.
///
/// ```text
/// decode_base64("bGNs") == Some(b"lcl")
/// decode_base64("bGM=") == Some(b"lc")
/// ```
fn decode_base64(text: &str) -> Option<Vec<u8>> {
    let value = |byte: u8| -> Option<u32> {
        Some(u32::from(match byte {
            b'A'..=b'Z' => byte - b'A',
            b'a'..=b'z' => byte - b'a' + 26,
            b'0'..=b'9' => byte - b'0' + 52,
            b'+' => 62,
            b'/' => 63,
            _ => return None,
        }))
    };
    let text = text.trim_end_matches('=').as_bytes();
    let mut bytes = Vec::with_capacity(text.len() * 3 / 4);
    for chunk in text.chunks(4) {
        if chunk.len() == 1 {
            return None;
        }
        let mut joined = 0u32;
        for (index, &byte) in chunk.iter().enumerate() {
            joined |= value(byte)? << (18 - 6 * index);
        }
        let [_, a, b, c] = joined.to_be_bytes();
        bytes.extend_from_slice(&[a, b, c][..chunk.len() - 1]);
    }
    Some(bytes)
}

/// The texts of files as JavaScript gives them: a JSON object from a path to its text. Anything
/// else gives no text, so a view says that its file was not read.
#[cfg_attr(not(target_arch = "wasm32"), allow(dead_code))]
pub(crate) fn texts_of(json: &str) -> Vec<(String, String)> {
    serde_json::from_str::<std::collections::BTreeMap<String, String>>(json)
        .map(|texts| texts.into_iter().collect())
        .unwrap_or_default()
}

fn report(
    source: &str,
    diagnostics: &[Diagnostic],
    tree: Option<&lcl::syntax::SyntaxTree>,
) -> Vec<Reported> {
    let index = LineIndex::new(source);
    // The offset of each place in units of UTF-16, counted in one pass over the source, so that
    // a document with many diagnostics costs no more than one with a few.
    let mut offsets: Vec<usize> = diagnostics
        .iter()
        .flat_map(|diagnostic| {
            let related = diagnostic.related.iter().map(|related| related.span);
            std::iter::once(diagnostic.span).chain(related)
        })
        .flat_map(|span| [span.start, span.end])
        .collect();
    offsets.sort_unstable();
    offsets.dedup();
    let mut units = std::collections::HashMap::with_capacity(offsets.len());
    let (mut at, mut counted) = (0, 0);
    for &offset in &offsets {
        counted += source[at..offset].encode_utf16().count();
        at = offset;
        units.insert(offset, counted);
    }
    let place = |offset: usize| {
        let position = index.position(source, offset);
        Place {
            offset,
            index: units[&offset],
            line: position.line,
            column: position.column,
        }
    };
    diagnostics
        .iter()
        .map(|diagnostic| Reported {
            code: diagnostic.code.to_owned(),
            severity: match diagnostic.severity {
                Severity::Error => Level::Error,
                Severity::Warning => Level::Warning,
                Severity::Info => Level::Info,
            },
            message: diagnostic.message.clone(),
            start: place(diagnostic.span.start),
            end: place(diagnostic.span.end),
            related: diagnostic
                .related
                .iter()
                .map(|related| RelatedPlace {
                    message: related.message.clone(),
                    start: place(related.span.start),
                    end: place(related.span.end),
                })
                .collect(),
            fix: diagnostic.fix.clone(),
            path: tree.and_then(|tree| lcl::transaction::path_at(tree, diagnostic.span.start)),
        })
        .collect()
}

#[cfg(test)]
mod base64_tests {
    use super::decode_base64;

    #[test]
    fn base_64_decodes_with_and_without_padding_and_refuses_other_characters() {
        assert_eq!(decode_base64("bGNs").as_deref(), Some(&b"lcl"[..]));
        assert_eq!(decode_base64("bGM=").as_deref(), Some(&b"lc"[..]));
        assert_eq!(decode_base64("bA==").as_deref(), Some(&b"l"[..]));
        assert_eq!(decode_base64("bGM").as_deref(), Some(&b"lc"[..]));
        assert_eq!(decode_base64("").as_deref(), Some(&b""[..]));
        assert_eq!(decode_base64("bG<s"), None);
        assert_eq!(decode_base64("b"), None);
    }
}
