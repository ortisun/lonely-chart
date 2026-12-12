//! Discovery: a repository of TypeScript read into a document of LCL whose every entity and
//! relation cites its evidence (design 26, Build step 3).
//!
//! [`discover`] walks a folder within [`Limits`], reads each file of TypeScript with
//! Tree-sitter ([`typescript`]) and the interface description `openapi.json`, and writes a
//! document: one entity for each exported function and class, one relation for each direct
//! call between them, and records of evidence that point at the source, the operations and
//! the tests. Records read but not run are `unverified`, operations `documented`
//! ([decision record 32]). Every text is scanned for secrets ([`secrets`]) before the
//! document is given, and the document is compiled, so a discovery never gives a document
//! with an error. Nothing of the repository is run, and its comments are never read.
//! [`regenerate()`] runs it again over the generated layer it replaces, keeping that layer's
//! identifiers and what the author's documents name ([`regenerate::Previous`]).
//! [`explore`] runs the repository's own tests inside the operating system's [`sandbox`] and
//! marks `test-backed` each record whose test passed: the one place a repository's code runs.
//!
//! [decision record 32]: https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md
//!
//! ```no_run
//! use lcl_discover::{discover, Limits, Options};
//! let options = Options { id: Some("payment-platform".into()), ..Options::default() };
//! let found = discover(std::path::Path::new("examples/repositories/payment-platform"), &options, &Limits::default())?;
//! println!("{}", found.document);
//! # Ok::<(), lcl_discover::Refusal>(())
//! ```

pub mod explore;
pub mod git;
pub mod names;
pub mod regenerate;
pub mod sandbox;
pub mod secrets;
pub mod typescript;

use std::collections::{BTreeMap, BTreeSet, HashMap, HashSet};
use std::fmt::Write as _;
use std::fs;
use std::path::{Component, Path, PathBuf};
use std::time::Duration;

use names::{identifier, plain, quoted, shortened};
use regenerate::{Kept, Pointer, Previous};
use typescript::{Declaration, File, Unread};

/// How much of a repository discovery reads. A repository is untrusted, so every count has
/// a limit.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub struct Limits {
    /// The most bytes of one file; a larger file is skipped.
    pub file_bytes: u64,
    /// The most bytes of all the files read; past it, discovery stops.
    pub total_bytes: u64,
    /// The most files read; past it, discovery stops.
    pub files: usize,
    /// The most folders deep under the repository's folder.
    pub depth: usize,
    /// The most time one file is parsed; a slower file is skipped.
    pub parse_time: Duration,
    /// The most records of evidence in the document.
    pub records: usize,
}

impl Default for Limits {
    fn default() -> Self {
        Self {
            file_bytes: 1024 * 1024,
            total_bytes: 64 * 1024 * 1024,
            files: 5000,
            depth: 32,
            parse_time: Duration::from_secs(2),
            records: 10_000,
        }
    }
}

/// What the author says about the repository.
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Options {
    /// The identifier of the repository in the document; by default made from its folder's
    /// name.
    pub id: Option<String>,
    /// The full hash of the commit the files are at; by default read from Git.
    pub revision: Option<String>,
    /// The `https` address of the repository's home page.
    pub url: Option<String>,
}

/// A file discovery did not read, and why.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Skipped {
    /// The path, relative to the repository's folder.
    pub path: String,
    /// Why, in words that finish "skipped: ...".
    pub why: &'static str,
}

/// What discovery found and the document it wrote.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Discovery {
    /// The document, in the canonical form of LCL in XML, the primary spelling (decision
    /// record 42).
    pub document: String,
    /// The identifier of the repository.
    pub repository: String,
    /// The commit the claims were read at.
    pub revision: String,
    /// The files of TypeScript read.
    pub files: usize,
    /// The files read with a part the parser could not read.
    pub broken: Vec<String>,
    /// The files not read.
    pub skipped: Vec<Skipped>,
    /// The entities written.
    pub entities: usize,
    /// The relations written.
    pub relations: usize,
    /// The records of evidence written.
    pub records: usize,
    /// The tests found that call no exported function, which no entity cites and the
    /// document leaves out.
    pub uncited_tests: usize,
    /// What a regeneration kept, dropped and has to tell, when this discovery replaces a
    /// layer.
    pub regeneration: Option<Regeneration>,
}

/// What a regeneration did to the layer it replaces ([`regenerate()`]).
#[derive(Debug, Clone, Default, PartialEq, Eq)]
pub struct Regeneration {
    /// The entities kept although their code is gone, because an author's document names
    /// them.
    pub entities: Vec<String>,
    /// The relations kept although the call is gone, because an author's document names
    /// them.
    pub relations: Vec<String>,
    /// The records kept with `stale`, because an author's document names them or an entity
    /// that cites them.
    pub stale: Vec<String>,
    /// Each kept entity and the new entity that is likely the same code under a new name.
    pub renamed: Vec<(String, String)>,
    /// The identifiers of the old layer that the new one does not carry.
    pub dropped: Vec<String>,
    /// What the author must hear about their overrides.
    pub report: regenerate::Report,
}

/// Why discovery wrote nothing.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Refusal {
    /// The repository's folder cannot be read.
    Unreadable(String),
    /// No revision was given and none could be read from Git.
    NoRevision,
    /// A given option is not of its form.
    Option(String),
    /// A limit was passed.
    Limit(String),
    /// A text the document would hold looks like a secret: where it came from, and what
    /// it looks like.
    Secret {
        /// The path and line it came from.
        place: String,
        /// The kind of secret it looks like.
        kind: &'static str,
    },
    /// The document written has an error: a fault of discovery.
    Invalid(Vec<lcl::Diagnostic>, String),
}

impl std::fmt::Display for Refusal {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Unreadable(why) | Self::Option(why) | Self::Limit(why) => f.write_str(why),
            Self::NoRevision => f.write_str("No revision: the folder is in no Git repository whose `HEAD` names a commit. Give the commit the files are at with `--revision <full hash>`."),
            Self::Secret { place, kind } => write!(f, "`{place}` holds text that looks like {kind}, and a document would carry it to everyone who reads the story. Nothing was written. Remove the secret from the repository, or rename what holds it."),
            Self::Invalid(diagnostics, _) => write!(f, "The document discovery wrote has {} problems, a fault of discovery. Nothing was written.", diagnostics.len()),
        }
    }
}

impl std::error::Error for Refusal {}

/// The folders never entered: what is installed, built or kept by tools.
const SKIPPED_FOLDERS: &[&str] = &["node_modules", "dist", "build", "coverage", "out", "target"];

/// The interface description discovery reads, at the repository's root.
const OPENAPI: &str = "openapi.json";

/// The most new things a scene of the generated story shows.
const SCENE: usize = 7;

/// The methods of an operation of `OpenAPI`.
const METHODS: &[&str] = &[
    "get", "put", "post", "delete", "options", "head", "patch", "trace",
];

/// Read the repository in `folder` and write its document.
///
/// # Errors
///
/// A [`Refusal`] when the folder cannot be read, no revision is known, a limit is passed,
/// a text looks like a secret, or the document has an error.
pub fn discover(folder: &Path, options: &Options, limits: &Limits) -> Result<Discovery, Refusal> {
    run(folder, options, None, limits)
}

/// Discover the repository in `folder` again, over the layer `previous` replaces: the
/// identifiers of the old layer are kept for what they point at, what the author's documents
/// name is kept while its code is gone, and the [`Regeneration`] says what was kept,
/// dropped and changed under an override ([decision record 34]). The repository's
/// identifier and address default to those of the old layer.
///
/// [decision record 34]: https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md
///
/// # Errors
///
/// As [`discover`], and [`Refusal::Option`] when `--id` names another repository than the
/// old layer's.
pub fn regenerate(
    folder: &Path,
    options: &Options,
    previous: &Previous,
    limits: &Limits,
) -> Result<Discovery, Refusal> {
    run(folder, options, Some(previous), limits)
}

#[allow(clippy::too_many_lines)]
fn run(
    folder: &Path,
    options: &Options,
    previous: Option<&Previous>,
    limits: &Limits,
) -> Result<Discovery, Refusal> {
    let folder = fs::canonicalize(folder).map_err(|error| {
        Refusal::Unreadable(format!("`{}` cannot be read: {error}.", folder.display()))
    })?;
    if !folder.is_dir() {
        return Err(Refusal::Unreadable(format!(
            "`{}` is not a folder.",
            folder.display()
        )));
    }
    let checkout = git::checkout(&folder);
    let revision = match (
        &options.revision,
        checkout.as_ref().and_then(|c| c.revision.clone()),
    ) {
        (Some(given), _) => {
            if let Some(problem) = lcl::evidence::revision_problem(given) {
                return Err(Refusal::Option(format!(
                    "`--revision` takes the full hash of a commit, and `{given}` {problem}."
                )));
            }
            given.clone()
        }
        (None, Some(read)) => read,
        (None, None) => return Err(Refusal::NoRevision),
    };
    let root = checkout
        .as_ref()
        .and_then(|c| {
            folder
                .strip_prefix(fs::canonicalize(&c.top).ok()?)
                .ok()
                .map(Path::to_path_buf)
        })
        .and_then(|relative| slashed(&relative))
        .filter(|relative| !relative.is_empty());
    let repository = match (&options.id, previous) {
        (Some(id), Some(previous)) if id != previous.repository() => {
            return Err(Refusal::Option(format!(
                "The layer replaced is the layer of `{}`, not of `{id}`. Give `--id {}`, or another `--out`.",
                previous.repository(),
                previous.repository()
            )));
        }
        (None, Some(previous)) => previous.repository().to_owned(),
        (Some(id), _) if lcl::syntax::is_name(id) => id.clone(),
        (Some(id), _) => {
            return Err(Refusal::Option(format!(
                "`--id` takes an identifier: lowercase letters, digits and hyphens, from a letter, and `{id}` is not one."
            )));
        }
        (None, None) => folder
            .file_name()
            .and_then(|name| identifier(&name.to_string_lossy()))
            .unwrap_or_else(|| "repository".to_owned()),
    };
    let url = options
        .url
        .clone()
        .or_else(|| previous.and_then(Previous::url).map(str::to_owned));
    if let Some(url) = &url
        && let Some(problem) = lcl::evidence::url_problem(url)
    {
        return Err(Refusal::Option(format!(
            "`--url` takes the `https` address of the repository's home page, and `{url}` {problem}."
        )));
    }

    let (paths, mut skipped) = walk(&folder, limits)?;
    let (files, broken) = read_all(&folder, paths, limits, &mut skipped)?;
    let operations = openapi(&folder, limits, &mut skipped);
    let model = Model::build(&files);
    let written = write(
        &model,
        &files,
        &operations,
        &Written {
            repository: &repository,
            revision: &revision,
            root: root.as_deref(),
            url: url.as_deref(),
        },
        previous,
        limits,
    )?;
    let yaml = lcl::format::format(&written.text)
        .map_err(|diagnostics| Refusal::Invalid(diagnostics, written.text.clone()))?;
    // The layer is written in XML, the primary spelling (decision record 42); the conversion
    // refuses a text whose plan or diagnostics it would change.
    let document = lcl::convert::convert(&yaml, lcl::Syntax::Yaml, lcl::Syntax::Xml)
        .map_err(|diagnostics| Refusal::Invalid(diagnostics, yaml.clone()))?;
    let diagnostics = lcl::check(&document);
    if !diagnostics.is_empty() {
        return Err(Refusal::Invalid(diagnostics, document));
    }
    let regeneration = previous.map(|previous| {
        let kept = written.kept;
        Regeneration {
            entities: kept
                .entities
                .iter()
                .map(|entity| entity.id.clone())
                .collect(),
            relations: kept
                .relations
                .iter()
                .map(|relation| relation.id.clone())
                .collect(),
            stale: kept.stale,
            renamed: kept.renamed,
            dropped: kept.dropped,
            report: previous.report(&document),
        }
    });
    Ok(Discovery {
        document,
        repository,
        revision,
        files: files.len(),
        broken,
        skipped,
        entities: written.entities,
        relations: written.relations,
        records: written.records,
        uncited_tests: written.uncited_tests,
        regeneration,
    })
}

/// Read and parse each file found, with the files read with a broken part.
fn read_all(
    folder: &Path,
    paths: Vec<String>,
    limits: &Limits,
    skipped: &mut Vec<Skipped>,
) -> Result<(BTreeMap<String, File>, Vec<String>), Refusal> {
    let mut files: BTreeMap<String, File> = BTreeMap::new();
    let mut broken = Vec::new();
    let mut total = 0u64;
    for path in paths {
        let full = folder.join(&path);
        let Ok(bytes) = fs::read(&full) else {
            skipped.push(Skipped {
                path,
                why: "it cannot be read",
            });
            continue;
        };
        total += bytes.len() as u64;
        if total > limits.total_bytes {
            return Err(Refusal::Limit(format!(
                "The files of TypeScript pass {} bytes in all, the most discovery reads. Give a smaller folder of the repository.",
                limits.total_bytes
            )));
        }
        if std::str::from_utf8(&bytes).is_err() {
            skipped.push(Skipped {
                path,
                why: "it is not UTF-8",
            });
            continue;
        }
        match typescript::read(&bytes, limits.parse_time) {
            Ok(file) => {
                if file.broken {
                    broken.push(path.clone());
                }
                files.insert(path, file);
            }
            Err(Unread::TooSlow) => skipped.push(Skipped {
                path,
                why: "it took longer to parse than discovery allows",
            }),
            Err(Unread::NoTree) => skipped.push(Skipped {
                path,
                why: "the parser gave no tree",
            }),
        }
    }
    Ok((files, broken))
}

/// A relative path written with `/`, or `None` when a part is not UTF-8.
fn slashed(path: &Path) -> Option<String> {
    let mut parts = Vec::new();
    for component in path.components() {
        match component {
            Component::Normal(part) => parts.push(part.to_str()?.to_owned()),
            _ => return None,
        }
    }
    Some(parts.join("/"))
}

/// The files of TypeScript under `folder`, sorted, with the files skipped. Links are never
/// followed, and hidden folders and the folders of tools are never entered.
fn walk(folder: &Path, limits: &Limits) -> Result<(Vec<String>, Vec<Skipped>), Refusal> {
    let mut found = Vec::new();
    let mut skipped = Vec::new();
    let mut stack: Vec<(PathBuf, usize)> = vec![(folder.to_path_buf(), 0)];
    while let Some((here, depth)) = stack.pop() {
        let Ok(entries) = fs::read_dir(&here) else {
            continue;
        };
        for entry in entries.flatten() {
            let Ok(meta) = fs::symlink_metadata(entry.path()) else {
                continue;
            };
            let name = entry.file_name();
            let Some(name) = name.to_str() else {
                continue;
            };
            if meta.is_dir() {
                if name.starts_with('.') || SKIPPED_FOLDERS.contains(&name) {
                    continue;
                }
                if depth + 1 > limits.depth {
                    return Err(Refusal::Limit(format!(
                        "The folders go deeper than {} levels, the most discovery enters.",
                        limits.depth
                    )));
                }
                stack.push((entry.path(), depth + 1));
                continue;
            }
            if !meta.is_file() {
                continue;
            }
            let typescript = [".ts", ".mts", ".cts"]
                .iter()
                .any(|end| name.ends_with(end))
                && ![".d.ts", ".d.mts", ".d.cts"]
                    .iter()
                    .any(|end| name.ends_with(end));
            if !typescript {
                continue;
            }
            let Some(path) = entry.path().strip_prefix(folder).ok().and_then(slashed) else {
                continue;
            };
            if lcl::evidence::path_problem(&path).is_some() {
                skipped.push(Skipped {
                    path,
                    why: "its path cannot be written plainly",
                });
                continue;
            }
            if meta.len() > limits.file_bytes {
                skipped.push(Skipped {
                    path,
                    why: "it is larger than discovery reads",
                });
                continue;
            }
            found.push(path);
            if found.len() > limits.files {
                return Err(Refusal::Limit(format!(
                    "The folder holds more than {} files of TypeScript, the most discovery reads. Give a smaller folder of the repository.",
                    limits.files
                )));
            }
        }
    }
    found.sort();
    skipped.sort_by(|a, b| a.path.cmp(&b.path));
    Ok((found, skipped))
}

/// An operation of the interface description.
#[derive(Debug, Clone, PartialEq, Eq)]
struct Operation {
    /// `METHOD /path`.
    operation: String,
    /// Its `operationId`, when it has one of the form of a name.
    id: Option<String>,
}

/// The operations of `openapi.json` at the repository's root, in the order of the file.
fn openapi(folder: &Path, limits: &Limits, skipped: &mut Vec<Skipped>) -> Vec<Operation> {
    let path = folder.join(OPENAPI);
    let Ok(meta) = fs::symlink_metadata(&path) else {
        return Vec::new();
    };
    if !meta.is_file() || meta.len() > limits.file_bytes {
        skipped.push(Skipped {
            path: OPENAPI.to_owned(),
            why: "it is a link or larger than discovery reads",
        });
        return Vec::new();
    }
    let Ok(value) = fs::read(&path)
        .map_err(|_| ())
        .and_then(|bytes| serde_json::from_slice::<serde_json::Value>(&bytes).map_err(|_| ()))
    else {
        skipped.push(Skipped {
            path: OPENAPI.to_owned(),
            why: "it is not JSON",
        });
        return Vec::new();
    };
    let mut out = Vec::new();
    let Some(paths) = value.get("paths").and_then(serde_json::Value::as_object) else {
        return out;
    };
    for (route, item) in paths {
        let Some(item) = item.as_object() else {
            continue;
        };
        for (method, operation) in item {
            if !METHODS.contains(&method.as_str()) {
                continue;
            }
            let written = format!("{} {route}", method.to_ascii_uppercase());
            if !lcl::evidence::is_operation(&written) {
                continue;
            }
            let id = operation
                .get("operationId")
                .and_then(serde_json::Value::as_str)
                .filter(|id| lcl::evidence::is_symbol(id) && !id.contains('.'))
                .map(str::to_owned);
            out.push(Operation {
                operation: written,
                id,
            });
        }
    }
    out
}

/// A declaration, named by its file and its name.
type Key = (String, String);

/// The entities and relations discovery found.
struct Model {
    /// The exported functions and classes outside the tests, in the order of their files.
    entities: Vec<Key>,
    /// The calls between entities, with helpers of a file counted toward the entity that
    /// calls them.
    calls: BTreeSet<(Key, Key)>,
    /// For each entity, the tests that call it: the file and the index of the test.
    tests: BTreeMap<Key, Vec<(String, usize)>>,
}

/// Whether a path is a file of tests.
fn is_test(path: &str) -> bool {
    let name = path.rsplit('/').next().unwrap_or(path);
    [".test.", ".spec."].iter().any(|part| name.contains(part))
        || path
            .split('/')
            .any(|part| matches!(part, "test" | "tests" | "__tests__"))
}

impl Model {
    fn build(files: &BTreeMap<String, File>) -> Self {
        let declared = |path: &str, name: &str| -> Option<&Declaration> {
            files
                .get(path)?
                .declarations
                .iter()
                .find(|d| d.name == name)
        };
        // What a name called in a file names: a declaration of the file, or an exported
        // declaration of a file it imports by a relative path.
        let resolve = |path: &str, name: &str| -> Option<Key> {
            if declared(path, name).is_some() {
                return Some((path.to_owned(), name.to_owned()));
            }
            let import = files.get(path)?.imports.iter().find(|i| i.local == name)?;
            let target = relative(path, &import.from, files)?;
            declared(&target, &import.imported)
                .filter(|d| d.exported)
                .map(|_| (target, import.imported.clone()))
        };
        // The entities a list of calls reaches, through the helpers of the files it passes.
        let reached = |path: &str, first: &[String]| -> BTreeSet<Key> {
            let mut out = BTreeSet::new();
            let mut seen: BTreeSet<Key> = BTreeSet::new();
            let mut stack: Vec<Key> = first
                .iter()
                .filter_map(|name| resolve(path, name))
                .collect();
            while let Some(key) = stack.pop() {
                if !seen.insert(key.clone()) {
                    continue;
                }
                let Some(declaration) = declared(&key.0, &key.1) else {
                    continue;
                };
                if declaration.exported && !is_test(&key.0) {
                    out.insert(key);
                } else {
                    stack.extend(
                        declaration
                            .calls
                            .iter()
                            .filter_map(|name| resolve(&key.0, name)),
                    );
                }
            }
            out
        };
        let mut entities = Vec::new();
        let mut calls = BTreeSet::new();
        for (path, file) in files {
            if is_test(path) {
                continue;
            }
            for declaration in file.declarations.iter().filter(|d| d.exported) {
                let key = (path.clone(), declaration.name.clone());
                for callee in reached(path, &declaration.calls) {
                    if callee != key {
                        calls.insert((key.clone(), callee));
                    }
                }
                entities.push(key);
            }
        }
        let mut tests: BTreeMap<Key, Vec<(String, usize)>> = BTreeMap::new();
        for (path, file) in files.iter().filter(|(path, _)| is_test(path)) {
            for (index, test) in file.tests.iter().enumerate() {
                for key in reached(path, &test.calls) {
                    tests.entry(key).or_default().push((path.clone(), index));
                }
            }
        }
        Self {
            entities,
            calls,
            tests,
        }
    }
}

/// The file a relative import names, among the files read: `./x.ts`, `./x.js` for
/// `./x.ts`, `./x` for `./x.ts` or `./x/index.ts`.
fn relative(from: &str, module: &str, files: &BTreeMap<String, File>) -> Option<String> {
    if !module.starts_with("./") && !module.starts_with("../") {
        return None;
    }
    let mut parts: Vec<&str> = from.split('/').collect();
    parts.pop();
    for part in module.split('/') {
        match part {
            "." | "" => {}
            ".." => {
                parts.pop()?;
            }
            _ => parts.push(part),
        }
    }
    let joined = parts.join("/");
    let base = joined
        .strip_suffix(".js")
        .or_else(|| joined.strip_suffix(".mjs"))
        .or_else(|| joined.strip_suffix(".cjs"))
        .unwrap_or(&joined);
    [
        joined.clone(),
        format!("{base}.ts"),
        format!("{base}.mts"),
        format!("{base}.cts"),
        format!("{base}/index.ts"),
    ]
    .into_iter()
    .find(|candidate| files.contains_key(candidate))
}

/// What the document says about the repository.
struct Written<'a> {
    repository: &'a str,
    revision: &'a str,
    root: Option<&'a str>,
    url: Option<&'a str>,
}

/// The document's text and its counts.
struct Generated {
    text: String,
    entities: usize,
    relations: usize,
    records: usize,
    uncited_tests: usize,
    kept: Kept,
}

/// Identifiers made unique within one document: a second use gains `-2`, a third `-3`, and
/// an identifier reserved, one of the layer a regeneration replaces, is never taken.
#[derive(Default)]
struct Unique {
    counts: HashMap<String, usize>,
    used: HashSet<String>,
}

impl Unique {
    fn reserve(&mut self, id: &str) {
        self.used.insert(id.to_owned());
    }

    fn take(&mut self, wanted: &str) -> String {
        loop {
            let count = self.counts.entry(wanted.to_owned()).or_insert(0);
            *count += 1;
            let candidate = if *count == 1 {
                wanted.to_owned()
            } else {
                format!("{wanted}-{count}")
            };
            if self.used.insert(candidate.clone()) {
                return candidate;
            }
        }
    }
}

/// The identifier the old layer gave to what `found` points at, once: a second object that
/// points at the same thing gets a new identifier.
fn sticky(found: Option<&str>, reused: &mut HashSet<String>) -> Option<String> {
    found
        .filter(|id| reused.insert((*id).to_owned()))
        .map(str::to_owned)
}

/// A record of evidence to write, with the place its texts came from, for the scan.
struct Record {
    id: String,
    lines: Vec<String>,
    place: String,
    texts: Vec<String>,
}

#[allow(clippy::too_many_lines)]
fn write(
    model: &Model,
    files: &BTreeMap<String, File>,
    operations: &[Operation],
    about: &Written<'_>,
    previous: Option<&Previous>,
    limits: &Limits,
) -> Result<Generated, Refusal> {
    let prefix = about
        .root
        .map_or_else(String::new, |root| format!("{root}/"));
    let mut ids = Unique::default();
    for id in previous.map(Previous::ids).into_iter().flatten() {
        ids.reserve(id);
    }
    let mut reused: HashSet<String> = HashSet::new();
    let mut records: Vec<Record> = Vec::new();
    let mut entity_ids: BTreeMap<Key, String> = BTreeMap::new();
    let mut cited: BTreeMap<String, Vec<String>> = BTreeMap::new();
    let mut titles: BTreeMap<String, String> = BTreeMap::new();
    let mut entity_order: Vec<String> = Vec::new();

    let source = |id: &str, path: &str, symbol: &str, lines: (usize, usize)| Record {
        id: id.to_owned(),
        lines: vec![
            "kind: source".to_owned(),
            "claim: unverified".to_owned(),
            format!("repository: {}", about.repository),
            format!("path: {}", quoted(path)),
            format!("symbol: {symbol}"),
            format!("lines: [{}, {}]", lines.0, lines.1),
        ],
        place: format!("{prefix}{path}:{}", lines.0),
        texts: vec![path.to_owned(), symbol.to_owned()],
    };

    // The entities: one for each exported function and class, named by it.
    let collides: BTreeSet<&str> = {
        let mut seen = BTreeSet::new();
        let mut twice = BTreeSet::new();
        for (_, name) in &model.entities {
            if !seen.insert(name.as_str()) {
                twice.insert(name.as_str());
            }
        }
        twice
    };
    for key in &model.entities {
        let (path, name) = key;
        let Some(declaration) = files[path].declarations.iter().find(|d| &d.name == name) else {
            continue;
        };
        if !lcl::evidence::is_symbol(name) {
            continue;
        }
        let stem = path
            .rsplit('/')
            .next()
            .unwrap_or(path)
            .split('.')
            .next()
            .unwrap_or(path);
        let wanted = if collides.contains(name.as_str()) {
            identifier(&format!("{stem} {name}"))
        } else {
            identifier(name)
        };
        let Some(wanted) = wanted else { continue };
        let pointer = Pointer::Source(path.clone(), name.clone());
        let id = sticky(previous.and_then(|p| p.entity(&pointer)), &mut reused)
            .unwrap_or_else(|| ids.take(&wanted));
        let path_id = identifier(path.trim_end_matches(".ts")).unwrap_or_else(|| "file".to_owned());
        let record_id = sticky(previous.and_then(|p| p.record(&pointer)), &mut reused)
            .unwrap_or_else(|| {
                ids.take(&format!(
                    "{path_id}-{}",
                    identifier(name).unwrap_or_default()
                ))
            });
        records.push(source(&record_id, path, name, declaration.lines));
        let mut evidence = vec![record_id];
        for (method, lines) in &declaration.methods {
            let symbol = format!("{name}.{method}");
            let pointer = Pointer::Source(path.clone(), symbol.clone());
            let method_id = sticky(previous.and_then(|p| p.record(&pointer)), &mut reused)
                .unwrap_or_else(|| {
                    ids.take(&format!(
                        "{path_id}-{}",
                        identifier(&symbol).unwrap_or_default()
                    ))
                });
            records.push(source(&method_id, path, &symbol, *lines));
            evidence.push(method_id);
        }
        titles.insert(id.clone(), name.clone());
        cited.insert(id.clone(), evidence);
        entity_ids.insert(key.clone(), id.clone());
        entity_order.push(id);
    }

    // The operations of the interface description: on the function of the same name, or
    // on an entity of their own.
    for operation in operations {
        let pointer = Pointer::Interface(operation.operation.clone());
        let record_id = sticky(previous.and_then(|p| p.record(&pointer)), &mut reused)
            .unwrap_or_else(|| {
                ids.take(&format!(
                    "openapi-{}",
                    identifier(&operation.operation).unwrap_or_default()
                ))
            });
        let (method, route) = operation.operation.split_once(' ').unwrap_or_default();
        records.push(Record {
            id: record_id.clone(),
            lines: vec![
                "kind: interface".to_owned(),
                "claim: documented".to_owned(),
                format!("repository: {}", about.repository),
                format!("path: {OPENAPI}"),
                format!("operation: {}", quoted(&operation.operation)),
            ],
            place: format!("{prefix}{OPENAPI}, {method} {route}"),
            texts: vec![
                operation.operation.clone(),
                operation.id.clone().unwrap_or_default(),
            ],
        });
        let owner = operation.id.as_ref().and_then(|op| {
            model
                .entities
                .iter()
                .find(|(path, name)| {
                    name == op
                        && !files[path]
                            .declarations
                            .iter()
                            .any(|d| &d.name == name && d.class)
                })
                .and_then(|key| entity_ids.get(key).cloned())
        });
        if let Some(owner) = owner {
            cited
                .get_mut(&owner)
                .expect("an entity has its list")
                .push(record_id);
        } else {
            let wanted = operation
                .id
                .as_deref()
                .and_then(identifier)
                .or_else(|| identifier(&operation.operation))
                .unwrap_or_else(|| "operation".to_owned());
            let id = sticky(previous.and_then(|p| p.entity(&pointer)), &mut reused)
                .unwrap_or_else(|| ids.take(&wanted));
            titles.insert(id.clone(), operation.operation.clone());
            cited.insert(id.clone(), vec![record_id]);
            entity_order.push(id);
        }
    }

    // The tests, each cited by every entity it calls.
    let mut test_ids: BTreeMap<(String, usize), String> = BTreeMap::new();
    for (key, calls) in &model.tests {
        let Some(entity) = entity_ids.get(key) else {
            continue;
        };
        for (path, index) in calls {
            let id = if let Some(id) = test_ids.get(&(path.clone(), *index)) {
                id.clone()
            } else {
                let test = &files[path].tests[*index];
                let stem = path
                    .rsplit('/')
                    .next()
                    .unwrap_or(path)
                    .split('.')
                    .next()
                    .unwrap_or(path);
                let words = identifier(&test.names.join(" ")).unwrap_or_else(|| "test".to_owned());
                let pointer = Pointer::Test(path.clone(), test.names.clone());
                let id = sticky(previous.and_then(|p| p.record(&pointer)), &mut reused)
                    .unwrap_or_else(|| {
                        ids.take(&shortened(
                            &format!("test-{}-{words}", identifier(stem).unwrap_or_default()),
                            72,
                        ))
                    });
                // A test that passed in a sandboxed run (`explore`) stays `test-backed`
                // while the layer is read again at the same commit, and no longer.
                let claim = previous
                    .filter(|p| p.revision() == about.revision)
                    .and_then(|p| p.claim(&pointer))
                    .filter(|claim| *claim == "test-backed")
                    .unwrap_or("unverified");
                let mut lines = vec![
                    "kind: test".to_owned(),
                    format!("claim: {claim}"),
                    format!("repository: {}", about.repository),
                    format!("path: {}", quoted(path)),
                    "test:".to_owned(),
                ];
                lines.extend(
                    test.names
                        .iter()
                        .map(|name| format!("  - {}", quoted(name))),
                );
                records.push(Record {
                    id: id.clone(),
                    lines,
                    place: format!("{prefix}{path}:{}", test.line),
                    texts: test.names.clone(),
                });
                test_ids.insert((path.clone(), *index), id.clone());
                id
            };
            cited
                .get_mut(entity)
                .expect("an entity has its list")
                .push(id);
        }
    }
    if records.len() > limits.records {
        return Err(Refusal::Limit(format!(
            "Discovery found more than {} records of evidence, the most a document holds. Give a smaller folder of the repository.",
            limits.records
        )));
    }

    // The scan for secrets, over every text the document holds.
    for record in &records {
        for text in record.texts.iter().chain(std::iter::once(&record.id)) {
            if let Some(kind) = secrets::found(text) {
                return Err(Refusal::Secret {
                    place: record.place.clone(),
                    kind,
                });
            }
        }
    }

    let relations: Vec<(String, String, String)> = model
        .calls
        .iter()
        .filter_map(|(from, to)| {
            let (from, to) = (entity_ids.get(from)?, entity_ids.get(to)?);
            let id = sticky(previous.and_then(|p| p.relation(from, to)), &mut reused)
                .unwrap_or_else(|| ids.take(&format!("{from}-calls-{to}")));
            Some((id, from.clone(), to.clone()))
        })
        .collect();
    // A relation cites what it rests on: the source of the entity that calls.
    let relation_evidence: Vec<String> = relations
        .iter()
        .map(|(_, from, _)| cited[from][0].clone())
        .collect();

    // What a regeneration keeps of the layer it replaces.
    let kept = previous.map_or_else(Kept::default, |previous| {
        previous.kept(
            &records.iter().map(|record| record.id.clone()).collect(),
            &entity_order.iter().cloned().collect(),
            &relations.iter().map(|(id, _, _)| id.clone()).collect(),
        )
    });
    let mut kept = kept;
    for entity in &kept.entities {
        let shared: Vec<&String> = entity.evidence.iter().skip(1).collect();
        // The new entity that shares the most of those records, when no other shares as
        // many.
        let mut counts: Vec<(usize, &String)> = entity_order
            .iter()
            .map(|id| {
                let count = cited[id]
                    .iter()
                    .filter(|record| shared.contains(record))
                    .count();
                (count, id)
            })
            .filter(|(count, _)| *count > 0)
            .collect();
        counts.sort_by_key(|(count, _)| std::cmp::Reverse(*count));
        if let Some((best, id)) = counts.first()
            && counts.get(1).is_none_or(|(next, _)| next < best)
        {
            kept.renamed.push((entity.id.clone(), (*id).clone()));
        }
    }
    for (entity, gone) in &kept.cited {
        if let Some(list) = cited.get_mut(entity) {
            list.extend(
                gone.iter()
                    .filter(|id| !list.contains(id))
                    .cloned()
                    .collect::<Vec<_>>(),
            );
        }
    }

    let mut text = String::new();
    let _ = writeln!(text, "lcl: 1.0");
    let _ = writeln!(text, "document:");
    let _ = writeln!(text, "  id: {}-discovered", about.repository);
    let _ = writeln!(
        text,
        "  title: {}",
        quoted(&format!("What discovery read in {}", about.repository))
    );
    let _ = writeln!(text, "repositories:");
    let _ = writeln!(text, "  - id: {}", about.repository);
    let _ = writeln!(text, "    revision: {}", about.revision);
    if let Some(url) = about.url {
        let _ = writeln!(text, "    url: {}", quoted(url));
    }
    if let Some(root) = about.root {
        let _ = writeln!(text, "    root: {}", quoted(root));
    }
    let _ = writeln!(text, "evidence:");
    for record in &records {
        let _ = writeln!(text, "  - id: {}", record.id);
        for line in &record.lines {
            let _ = writeln!(text, "    {line}");
        }
    }
    for block in &kept.records {
        let _ = writeln!(text, "{block}");
    }
    let _ = writeln!(text, "model:");
    let _ = writeln!(text, "  entities:");
    for id in &entity_order {
        let _ = writeln!(text, "    - id: {id}");
        let _ = writeln!(text, "      title: {}", quoted(&plain(&titles[id], 120)));
        let _ = writeln!(text, "      evidence: [{}]", cited[id].join(", "));
    }
    for entity in &kept.entities {
        let _ = writeln!(text, "    - id: {}", entity.id);
        let _ = writeln!(text, "      title: {}", quoted(&entity.title));
        let _ = writeln!(text, "      evidence: [{}]", entity.evidence.join(", "));
    }
    if !relations.is_empty() || !kept.relations.is_empty() {
        let _ = writeln!(text, "  relations:");
        for ((id, from, to), evidence) in relations.iter().zip(&relation_evidence) {
            let _ = writeln!(
                text,
                "    - {{id: {id}, from: {from}, to: {to}, label: calls, evidence: [{evidence}]}}"
            );
        }
        for relation in &kept.relations {
            let _ = writeln!(
                text,
                "    - {{id: {}, from: {}, to: {}, label: {}, evidence: [{}]}}",
                relation.id,
                relation.from,
                relation.to,
                quoted(&relation.label),
                relation.evidence.join(", ")
            );
        }
    }
    let _ = writeln!(text, "views:");
    let _ = writeln!(text, "  - id: code");
    let _ = writeln!(text, "    kind: canvas");
    let _ = writeln!(text, "    size: [1920, 1080]");
    let _ = writeln!(text, "    layout: right");
    let _ = writeln!(text, "    appearances:");
    for id in &entity_order {
        let _ = writeln!(
            text,
            "      - {{entity: {id}, shape: rectangle, text: {}}}",
            quoted(&plain(&titles[id], 40))
        );
    }
    for entity in &kept.entities {
        let _ = writeln!(
            text,
            "      - {{entity: {}, shape: rectangle, text: {}}}",
            entity.id,
            quoted(&entity.text)
        );
    }
    for (id, _, _) in &relations {
        let _ = writeln!(text, "      - {{relation: {id}}}");
    }
    for relation in &kept.relations {
        let _ = writeln!(text, "      - {{relation: {}}}", relation.id);
    }
    // The story reveals the entities in order, each relation as soon as both its ends are
    // shown, at most seven new things a scene: what a viewer takes in at once (LCL-D004).
    let mut shown: BTreeSet<&str> = BTreeSet::new();
    let mut steps: Vec<&str> = Vec::new();
    let mut pending: Vec<&(String, String, String)> = relations.iter().collect();
    for id in &entity_order {
        steps.push(id);
        shown.insert(id);
        pending.retain(|(relation, from, to)| {
            if shown.contains(from.as_str()) && shown.contains(to.as_str()) {
                steps.push(relation);
                false
            } else {
                true
            }
        });
    }
    let _ = writeln!(text, "stories:");
    let _ = writeln!(text, "  - id: main");
    let _ = writeln!(text, "    scenes:");
    for (index, chunk) in steps.chunks(SCENE).enumerate() {
        let _ = writeln!(text, "      - id: part-{}", index + 1);
        let _ = writeln!(text, "        view: code");
        let _ = writeln!(text, "        actions:");
        let _ = writeln!(text, "          - reveal: [{}]", chunk.join(", "));
    }
    let tested: BTreeSet<&(String, usize)> = test_ids.keys().collect();
    let total_tests: usize = files
        .iter()
        .filter(|(path, _)| is_test(path))
        .map(|(_, file)| file.tests.len())
        .sum();
    Ok(Generated {
        text,
        entities: entity_order.len() + kept.entities.len(),
        relations: relations.len() + kept.relations.len(),
        records: records.len() + kept.records.len(),
        uncited_tests: total_tests - tested.len(),
        kept,
    })
}
