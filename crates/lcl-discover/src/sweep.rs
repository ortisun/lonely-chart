//! The sweep: every file of a repository given a kind before any analyzer reads one, and the
//! inventory that says what happened to each (design 29, Decision 1).
//!
//! In a working tree of Git the files swept are those the index tracks, read without running
//! `git` ([`crate::git::tracked`]); elsewhere they are the files under the folder, the
//! folders of tools counted and not entered. Hidden folders are swept like any other. Each
//! file gets one [`Kind`] from its path and its first 8,000 bytes, and either an analyzer
//! reads it or the inventory says why none did, with a [`Reason`]. Past a budget, the files
//! left are counted by folder with the reason `budget`, and discovery goes on with what was
//! read: a large repository is swept in part, never refused.
//!
//! ```
//! use lcl_discover::sweep::{kind_of, Kind};
//! assert_eq!(kind_of("src/payments.ts", b"export function f() {}"), (Kind::Source, Some("typescript")));
//! assert_eq!(kind_of("test/payments.test.ts", b""), (Kind::Test, Some("typescript")));
//! assert_eq!(kind_of("openapi.json", b"{}"), (Kind::Interface, None));
//! assert_eq!(kind_of(".github/workflows/check.yml", b"on: push"), (Kind::Infrastructure, None));
//! assert_eq!(kind_of("logo.png", b"\x89PNG\r\n\x1a\n\0\0"), (Kind::Binary, None));
//! ```

use std::collections::BTreeMap;
use std::fs;
use std::path::{Path, PathBuf};

use schemars::JsonSchema;
use serde::Serialize;

use crate::Limits;
use crate::git::{self, Checkout, Mode};

/// The version of the form of the inventory, raised when a key changes meaning.
pub const VERSION: u32 = 1;

/// The bytes of a file the sweep reads to give it a kind.
pub const HEAD_BYTES: usize = 8000;

/// The folders never entered when a folder is swept from the disk: what is installed, built
/// or kept by tools. Their files are counted with the reason `ignored`.
pub const IGNORED_FOLDERS: &[&str] = &[
    ".git",
    "node_modules",
    "dist",
    "build",
    "coverage",
    "out",
    "target",
    "__pycache__",
    ".venv",
];

/// What a file is, from its path and its first bytes.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum Kind {
    /// Code of a language.
    Source,
    /// Code of a language that tests the rest.
    Test,
    /// A description of an interface: `OpenAPI`, `AsyncAPI`, `GraphQL`, Protocol Buffers.
    Interface,
    /// A manifest of a build: `package.json`, `Cargo.toml`, `pyproject.toml`, `go.mod`.
    Manifest,
    /// How the project is built, shipped or run: containers, Kubernetes, Terraform, workflows.
    Infrastructure,
    /// Settings read by a tool or by the code.
    Configuration,
    /// A change of the schema of a database.
    Migration,
    /// Words for people: Markdown, reStructuredText, plain text.
    Document,
    /// A picture, a font, a sound or another file a person sees or hears.
    Asset,
    /// Bytes that are not text.
    Binary,
    /// A pointer of Git LFS: the content is stored elsewhere.
    Pointer,
    /// Text a tool wrote: a lockfile, a minified file.
    Generated,
    /// None of the others.
    Unknown,
}

/// Why no analyzer read a file.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum Reason {
    /// The file is not text.
    Binary,
    /// No analyzer of discovery reads its kind or its language.
    NoAnalyzer,
    /// It is larger than one file may be.
    TooLarge,
    /// A budget of the sweep was spent before it.
    Budget,
    /// It is a symbolic link, never followed.
    Link,
    /// It is a submodule: another repository.
    Submodule,
    /// A tool wrote it.
    Generated,
    /// `.gitattributes` marks it `linguist-vendored` or `linguist-generated`.
    Vendored,
    /// It is outside the folder `--scope` names.
    OutsideScope,
    /// Its path cannot be written plainly, or looks like a secret.
    Path,
    /// It cannot be read, or its text is not UTF-8.
    Unreadable,
    /// It is in a folder of tools, which a sweep from the disk does not enter.
    Ignored,
    /// It is a pointer of Git LFS, whose content is not in the repository.
    Pointer,
}

/// One file of the inventory.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct File {
    /// The path from the repository's folder, with `/`.
    pub path: String,
    /// Its kind.
    pub kind: Kind,
    /// Its language, for source and tests.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub language: Option<&'static str>,
    /// Its lines, for source and tests whose text was read.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub lines: Option<usize>,
    /// The analyzer that read it, or `null`.
    pub read: Option<&'static str>,
    /// Why no analyzer read it.
    #[serde(skip_serializing_if = "Option::is_none")]
    pub reason: Option<Reason>,
    /// Whether its content on disk differs from the content Git tracks, so its lines are cited
    /// as they are on disk and may not hold at the revision.
    #[serde(skip_serializing_if = "std::ops::Not::not")]
    pub modified: bool,
}

/// Files not listed one by one: those of one folder, not read for one reason.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Folder {
    /// The folder, from the repository's folder.
    pub folder: String,
    /// How many files it holds that were not listed.
    pub files: usize,
    /// Why.
    pub reason: Reason,
}

/// A count of what was read out of all there was.
#[derive(Debug, Clone, Copy, Default, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Share {
    /// What an analyzer read.
    pub read: usize,
    /// All there was.
    pub total: usize,
}

/// The coverage of one language.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Language {
    /// The language.
    pub language: &'static str,
    /// Its files.
    pub files: Share,
    /// Its lines of source and tests.
    pub lines: Share,
}

/// The coverage of one kind.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct KindShare {
    /// The kind.
    pub kind: Kind,
    /// Its files.
    pub files: Share,
}

/// How much of the repository an analyzer read.
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Coverage {
    /// The files, listed and counted by folder.
    pub files: Share,
    /// The lines of source and tests.
    pub source_lines: Share,
    /// By kind, in the order of [`Kind`].
    pub kinds: Vec<KindShare>,
    /// By language, by name.
    pub languages: Vec<Language>,
}

/// Every file of a repository at a revision and what happened to it (design 29, Contract 1).
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Inventory {
    /// The version of this form, [`VERSION`].
    pub version: u32,
    /// The identifier of the repository.
    pub repository: String,
    /// The commit the files are at.
    pub revision: String,
    /// The folder `--scope` limits the sweep to, or `null`.
    pub scope: Option<String>,
    /// Where the files came from: `index`, the files the index of Git tracks, or `disk`.
    pub source: &'static str,
    /// Each file listed, by path.
    pub files: Vec<File>,
    /// The files not listed, by folder.
    pub unread_by_folder: Vec<Folder>,
    /// The shares read.
    pub coverage: Coverage,
}

impl Inventory {
    /// The inventory as JSON, in the form `discovery.schema.json` gives it.
    ///
    /// # Panics
    ///
    /// Never: every value of an inventory has a form of JSON.
    #[must_use]
    pub fn to_json(&self) -> String {
        let mut text = serde_json::to_string_pretty(self).expect("an inventory is JSON");
        text.push('\n');
        text
    }

    /// Mark the file at `path` read by `analyzer`.
    pub fn mark_read(&mut self, path: &str, analyzer: &'static str) {
        if let Some(file) = self.files.iter_mut().find(|file| file.path == path) {
            file.read = Some(analyzer);
            file.reason = None;
        }
    }

    /// Give a file that no analyzer read a reason, unless it has one.
    pub fn mark_unread(&mut self, path: &str, reason: Reason) {
        if let Some(file) = self.files.iter_mut().find(|file| file.path == path) {
            file.read = None;
            file.reason = Some(reason);
        }
    }

    /// Give every file no analyzer read and no reason holds the reason `no-analyzer`, and
    /// count the coverage.
    pub fn finish(&mut self) {
        for file in &mut self.files {
            if file.read.is_none() && file.reason.is_none() {
                file.reason = Some(Reason::NoAnalyzer);
            }
        }
        let mut coverage = Coverage::default();
        let mut kinds: BTreeMap<Kind, Share> = BTreeMap::new();
        let mut languages: BTreeMap<&'static str, (Share, Share)> = BTreeMap::new();
        for file in &self.files {
            let read = usize::from(file.read.is_some());
            coverage.files.total += 1;
            coverage.files.read += read;
            let share = kinds.entry(file.kind).or_default();
            share.total += 1;
            share.read += read;
            if let Some(language) = file.language {
                let (files, lines) = languages.entry(language).or_default();
                files.total += 1;
                files.read += read;
                let count = file.lines.unwrap_or(0);
                lines.total += count;
                lines.read += count * read;
                coverage.source_lines.total += count;
                coverage.source_lines.read += count * read;
            }
        }
        for folder in &self.unread_by_folder {
            coverage.files.total += folder.files;
        }
        coverage.kinds = kinds
            .into_iter()
            .map(|(kind, files)| KindShare { kind, files })
            .collect();
        coverage.languages = languages
            .into_iter()
            .map(|(language, (files, lines))| Language {
                language,
                files,
                lines,
            })
            .collect();
        self.coverage = coverage;
    }

    /// The coverage in one line, for a person: "Read 14 of 15 files and 432 of 432 lines of
    /// source; not read: 1 binary".
    #[must_use]
    pub fn summary(&self) -> String {
        let c = &self.coverage;
        let mut reasons: BTreeMap<Reason, usize> = BTreeMap::new();
        for file in &self.files {
            if let Some(reason) = file.reason {
                *reasons.entry(reason).or_default() += 1;
            }
        }
        for folder in &self.unread_by_folder {
            *reasons.entry(folder.reason).or_default() += folder.files;
        }
        let mut line = format!(
            "Read {} of {} files and {} of {} lines of source",
            c.files.read, c.files.total, c.source_lines.read, c.source_lines.total
        );
        if !reasons.is_empty() {
            let parts: Vec<String> = reasons
                .iter()
                .map(|(reason, count)| format!("{count} {}", reason_words(*reason)))
                .collect();
            line.push_str("; not read: ");
            line.push_str(&parts.join(", "));
        }
        line
    }
}

/// A reason in words, after a count: "3 binary", "12 with no analyzer".
#[must_use]
pub fn reason_words(reason: Reason) -> &'static str {
    match reason {
        Reason::Binary => "binary",
        Reason::NoAnalyzer => "with no analyzer",
        Reason::TooLarge => "too large",
        Reason::Budget => "past the budget",
        Reason::Link => "links",
        Reason::Submodule => "submodules",
        Reason::Generated => "generated",
        Reason::Vendored => "vendored",
        Reason::OutsideScope => "outside the scope",
        Reason::Path => "with a path that cannot be written",
        Reason::Unreadable => "unreadable",
        Reason::Ignored => "in folders of tools",
        Reason::Pointer => "pointers of Git LFS",
    }
}

/// What a sweep gives: the inventory, and the text of each file an analyzer may read.
#[derive(Debug, Clone, Default)]
pub struct Swept {
    /// The texts of the files listed with no reason yet, by path.
    pub texts: BTreeMap<String, String>,
    /// The files listed and counted.
    pub files: Vec<File>,
    /// The files counted by folder.
    pub unread_by_folder: Vec<Folder>,
    /// Where the files came from.
    pub source: &'static str,
}

/// A file found by the walk of the index or of the disk.
struct Found {
    path: String,
    full: PathBuf,
    mode: Mode,
    hash: Option<String>,
}

/// Sweep the repository in `folder`: its files, each with a kind, the text of those that are
/// text, and those not read by folder. `checkout` is the working tree that holds the folder,
/// and `root` the folder's path within it. `scope`, a folder of the repository, limits the
/// files read.
#[must_use]
#[allow(clippy::too_many_lines)]
pub fn sweep(
    folder: &Path,
    checkout: Option<&Checkout>,
    root: Option<&str>,
    scope: Option<&str>,
    limits: &Limits,
) -> Swept {
    let mut counted: BTreeMap<(String, Reason), usize> = BTreeMap::new();
    // The files the index tracks under the folder; none when the folder is one Git ignores,
    // such as a copy under `target`, which is then swept from the disk like a folder outside
    // Git.
    let indexed: Option<Vec<Found>> = checkout
        .and_then(|checkout| Some((checkout, git::tracked(checkout)?)))
        .map(|(checkout, tracked)| {
            let prefix = root.map(|root| format!("{root}/"));
            tracked
                .into_iter()
                .filter_map(|entry| {
                    let path = match &prefix {
                        Some(prefix) => entry.path.strip_prefix(prefix.as_str())?.to_owned(),
                        None => entry.path.clone(),
                    };
                    Some(Found {
                        full: checkout.top.join(&entry.path),
                        path,
                        mode: entry.mode,
                        hash: Some(entry.hash),
                    })
                })
                .collect()
        })
        .filter(|found: &Vec<Found>| !found.is_empty());
    let (found, source) = match indexed {
        Some(found) => (found, "index"),
        None => (walk(folder, &mut counted), "disk"),
    };
    let attributes = Attributes::read(folder);
    let mut files = Vec::new();
    let mut texts = BTreeMap::new();
    let mut bytes_read = 0u64;
    let mut listed = 0usize;
    for item in found {
        let folder_of = top_folder(&item.path);
        if let Some(scope) = scope
            && !(item.path == scope || item.path.starts_with(&format!("{scope}/")))
        {
            *counted
                .entry((folder_of, Reason::OutsideScope))
                .or_default() += 1;
            continue;
        }
        if item.path.split('/').count() > limits.depth || listed >= limits.files {
            *counted.entry((folder_of, Reason::Budget)).or_default() += 1;
            continue;
        }
        listed += 1;
        let mut file = File {
            path: item.path.clone(),
            kind: Kind::Unknown,
            language: None,
            lines: None,
            read: None,
            reason: None,
            modified: false,
        };
        if lcl::evidence::path_problem(&item.path).is_some()
            || crate::secrets::found(&item.path).is_some()
        {
            file.reason = Some(Reason::Path);
            files.push(file);
            continue;
        }
        match item.mode {
            Mode::Link => {
                file.reason = Some(Reason::Link);
                files.push(file);
                continue;
            }
            Mode::Submodule => {
                file.reason = Some(Reason::Submodule);
                files.push(file);
                continue;
            }
            Mode::File => {}
        }
        let Ok(meta) = fs::symlink_metadata(&item.full) else {
            file.reason = Some(Reason::Unreadable);
            files.push(file);
            continue;
        };
        if meta.file_type().is_symlink() {
            file.reason = Some(Reason::Link);
            files.push(file);
            continue;
        }
        if !meta.is_file() {
            file.reason = Some(Reason::Unreadable);
            files.push(file);
            continue;
        }
        let large = meta.len() > limits.file_bytes;
        let budget = bytes_read + meta.len() > limits.total_bytes;
        let head = read_head(&item.full);
        let Some(head) = head else {
            file.reason = Some(Reason::Unreadable);
            files.push(file);
            continue;
        };
        let (kind, language) = kind_of(&item.path, &head);
        file.kind = kind;
        file.language = language;
        file.reason = match kind {
            Kind::Binary => Some(Reason::Binary),
            Kind::Pointer => Some(Reason::Pointer),
            Kind::Generated => Some(Reason::Generated),
            _ if attributes.vendored(&item.path) => Some(Reason::Vendored),
            _ if large => Some(Reason::TooLarge),
            _ if budget => Some(Reason::Budget),
            _ => None,
        };
        if file.reason.is_none() {
            match fs::read(&item.full) {
                Ok(bytes) => {
                    bytes_read += bytes.len() as u64;
                    if let Some(hash) = &item.hash {
                        file.modified = git::blob_hash(&bytes) != *hash;
                    }
                    match String::from_utf8(bytes) {
                        Ok(text) => {
                            if language.is_some() {
                                file.lines = Some(text.lines().count());
                            }
                            texts.insert(item.path.clone(), text);
                        }
                        Err(_) => file.reason = Some(Reason::Unreadable),
                    }
                }
                Err(_) => file.reason = Some(Reason::Unreadable),
            }
        }
        files.push(file);
    }
    files.sort_by(|a, b| a.path.cmp(&b.path));
    let unread_by_folder = counted
        .into_iter()
        .map(|((folder, reason), files)| Folder {
            folder,
            files,
            reason,
        })
        .collect();
    Swept {
        texts,
        files,
        unread_by_folder,
        source,
    }
}

/// The first folder of a path, or `.` for a file at the top.
fn top_folder(path: &str) -> String {
    path.split_once('/')
        .map_or_else(|| ".".to_owned(), |(first, _)| first.to_owned())
}

/// The first [`HEAD_BYTES`] of a file.
fn read_head(path: &Path) -> Option<Vec<u8>> {
    use std::io::Read as _;
    let mut file = fs::File::open(path).ok()?;
    let mut head = vec![0u8; HEAD_BYTES];
    let mut filled = 0;
    while filled < HEAD_BYTES {
        match file.read(&mut head[filled..]) {
            Ok(0) => break,
            Ok(n) => filled += n,
            Err(_) => return None,
        }
    }
    head.truncate(filled);
    Some(head)
}

/// The files under `folder`, sorted, with no link followed; the folders of tools are counted
/// into `counted` and not listed.
fn walk(folder: &Path, counted: &mut BTreeMap<(String, Reason), usize>) -> Vec<Found> {
    let mut found = Vec::new();
    let mut stack: Vec<PathBuf> = vec![folder.to_path_buf()];
    while let Some(here) = stack.pop() {
        let Ok(entries) = fs::read_dir(&here) else {
            continue;
        };
        for entry in entries.flatten() {
            let Ok(meta) = fs::symlink_metadata(entry.path()) else {
                continue;
            };
            let Some(path) = entry
                .path()
                .strip_prefix(folder)
                .ok()
                .and_then(crate::slashed)
            else {
                continue;
            };
            let name = entry.file_name();
            let name = name.to_string_lossy();
            if meta.is_dir() {
                if IGNORED_FOLDERS.contains(&name.as_ref()) {
                    let files = count_files(&entry.path());
                    if files > 0 {
                        *counted.entry((path, Reason::Ignored)).or_default() += files;
                    }
                    continue;
                }
                stack.push(entry.path());
                continue;
            }
            let mode = if meta.file_type().is_symlink() {
                Mode::Link
            } else {
                Mode::File
            };
            found.push(Found {
                path,
                full: entry.path(),
                mode,
                hash: None,
            });
        }
    }
    found.sort_by(|a, b| a.path.cmp(&b.path));
    found
}

/// The files under a folder, links not followed, up to a million.
fn count_files(folder: &Path) -> usize {
    let mut count = 0;
    let mut stack = vec![folder.to_path_buf()];
    while let Some(here) = stack.pop() {
        let Ok(entries) = fs::read_dir(&here) else {
            continue;
        };
        for entry in entries.flatten() {
            let Ok(meta) = fs::symlink_metadata(entry.path()) else {
                continue;
            };
            if meta.is_dir() {
                stack.push(entry.path());
            } else {
                count += 1;
                if count >= 1_000_000 {
                    return count;
                }
            }
        }
    }
    count
}

/// The languages of source, by the ending of a file's name.
const LANGUAGES: &[(&str, &str)] = &[
    (".ts", "typescript"),
    (".mts", "typescript"),
    (".cts", "typescript"),
    (".tsx", "typescript"),
    (".js", "javascript"),
    (".mjs", "javascript"),
    (".cjs", "javascript"),
    (".jsx", "javascript"),
    (".py", "python"),
    (".go", "go"),
    (".rs", "rust"),
    (".java", "java"),
    (".kt", "kotlin"),
    (".kts", "kotlin"),
    (".scala", "scala"),
    (".rb", "ruby"),
    (".php", "php"),
    (".cs", "csharp"),
    (".fs", "fsharp"),
    (".c", "c"),
    (".h", "c"),
    (".cc", "cpp"),
    (".cpp", "cpp"),
    (".hpp", "cpp"),
    (".m", "objective-c"),
    (".swift", "swift"),
    (".dart", "dart"),
    (".ex", "elixir"),
    (".exs", "elixir"),
    (".erl", "erlang"),
    (".hs", "haskell"),
    (".ml", "ocaml"),
    (".clj", "clojure"),
    (".lua", "lua"),
    (".r", "r"),
    (".jl", "julia"),
    (".sh", "shell"),
    (".bash", "shell"),
    (".zsh", "shell"),
    (".ps1", "powershell"),
    (".vue", "vue"),
    (".svelte", "svelte"),
    (".html", "html"),
    (".css", "css"),
    (".scss", "css"),
    (".sql", "sql"),
    (".mk", "make"),
];

/// The kind and the language of a file, from its path and its first bytes.
/// Every name is compared in lowercase, so the endings are compared without case.
#[must_use]
#[allow(
    clippy::too_many_lines,
    clippy::case_sensitive_file_extension_comparisons
)]
pub fn kind_of(path: &str, head: &[u8]) -> (Kind, Option<&'static str>) {
    let name = path.rsplit('/').next().unwrap_or(path);
    let lower = name.to_ascii_lowercase();
    let parts: Vec<&str> = path.split('/').collect();
    let folders = &parts[..parts.len().saturating_sub(1)];
    if head.starts_with(b"version https://git-lfs.github.com/spec/") {
        return (Kind::Pointer, None);
    }
    let utf16 = head.starts_with(&[0xff, 0xfe]) || head.starts_with(&[0xfe, 0xff]);
    if !utf16 && head.contains(&0) {
        return (Kind::Binary, None);
    }
    if is_lockfile(&lower) || lower.ends_with(".min.js") || lower.ends_with(".min.css") {
        return (Kind::Generated, None);
    }
    let lines = head.split(|b| *b == b'\n').count().max(1);
    if head.len() >= HEAD_BYTES && head.len() / lines > 1000 {
        return (Kind::Generated, None);
    }
    if matches!(
        lower.as_str(),
        "package.json"
            | "cargo.toml"
            | "pyproject.toml"
            | "setup.py"
            | "setup.cfg"
            | "requirements.txt"
            | "go.mod"
            | "pom.xml"
            | "build.gradle"
            | "build.gradle.kts"
            | "settings.gradle"
            | "gemfile"
            | "composer.json"
            | "mix.exs"
            | "pubspec.yaml"
            | "deno.json"
            | "pnpm-workspace.yaml"
    ) || lower.ends_with(".csproj")
    {
        return (Kind::Manifest, None);
    }
    let stem = lower.split('.').next().unwrap_or("");
    if ((stem == "openapi" || stem == "swagger" || stem == "asyncapi")
        && [".json", ".yaml", ".yml"]
            .iter()
            .any(|e| lower.ends_with(e)))
        || lower.ends_with(".graphql")
        || lower.ends_with(".gql")
        || lower.ends_with(".proto")
        || lower.ends_with(".wsdl")
    {
        return (Kind::Interface, None);
    }
    let in_folder = |names: &[&str]| {
        folders
            .iter()
            .any(|f| names.contains(&f.to_ascii_lowercase().as_str()))
    };
    if lower == "dockerfile"
        || lower.starts_with("dockerfile.")
        || lower.ends_with(".dockerfile")
        || lower.starts_with("docker-compose")
        || lower.starts_with("compose.")
        || lower.ends_with(".tf")
        || lower.ends_with(".tfvars")
        || lower == "procfile"
        || lower == "makefile"
        || lower == "justfile"
        || lower == "vercel.json"
        || lower == "netlify.toml"
        || lower == "fly.toml"
        || (folders.len() >= 2 && folders[0] == ".github" && folders[1] == "workflows")
        || lower == ".gitlab-ci.yml"
        || (in_folder(&[
            "k8s",
            "kubernetes",
            "helm",
            "charts",
            "manifests",
            "deploy",
            "terraform",
        ]) && [".yaml", ".yml", ".json", ".tpl"]
            .iter()
            .any(|e| lower.ends_with(e)))
    {
        return (Kind::Infrastructure, None);
    }
    if in_folder(&["migrations", "migration", "migrate"])
        || (lower.ends_with(".sql") && in_folder(&["db", "schema", "database"]))
    {
        return (Kind::Migration, None);
    }
    if let Some((_, language)) = LANGUAGES.iter().find(|(end, _)| lower.ends_with(end)) {
        if lower.ends_with(".d.ts") || lower.ends_with(".d.mts") || lower.ends_with(".d.cts") {
            return (Kind::Source, Some("typescript-declarations"));
        }
        let kind = if crate::is_test(path) {
            Kind::Test
        } else {
            Kind::Source
        };
        return (kind, Some(language));
    }
    if [".md", ".markdown", ".rst", ".adoc", ".txt", ".org"]
        .iter()
        .any(|e| lower.ends_with(e))
        || matches!(
            lower.as_str(),
            "license" | "licence" | "copying" | "notice" | "authors" | "readme" | "changelog"
        )
    {
        return (Kind::Document, None);
    }
    if [
        ".png", ".jpg", ".jpeg", ".gif", ".webp", ".avif", ".ico", ".svg", ".woff", ".woff2",
        ".ttf", ".otf", ".eot", ".mp3", ".wav", ".ogg", ".mp4", ".webm", ".pdf",
    ]
    .iter()
    .any(|e| lower.ends_with(e))
    {
        return (Kind::Asset, None);
    }
    if [
        ".json",
        ".jsonc",
        ".yaml",
        ".yml",
        ".toml",
        ".ini",
        ".cfg",
        ".conf",
        ".properties",
        ".xml",
        ".xsd",
        ".env",
        ".editorconfig",
        ".gitignore",
        ".gitattributes",
        ".npmrc",
        ".nvmrc",
        ".prettierrc",
        ".eslintrc",
        ".lcl",
    ]
    .iter()
    .any(|e| lower.ends_with(e))
        || lower.starts_with(".env")
        || lower.starts_with('.')
    {
        return (Kind::Configuration, None);
    }
    (Kind::Unknown, None)
}

/// Whether a name, in lowercase, is a lockfile.
#[allow(clippy::case_sensitive_file_extension_comparisons)]
fn is_lockfile(name: &str) -> bool {
    matches!(
        name,
        "package-lock.json"
            | "npm-shrinkwrap.json"
            | "yarn.lock"
            | "pnpm-lock.yaml"
            | "bun.lockb"
            | "cargo.lock"
            | "poetry.lock"
            | "pipfile.lock"
            | "uv.lock"
            | "go.sum"
            | "gemfile.lock"
            | "composer.lock"
            | "mix.lock"
            | "pubspec.lock"
    ) || name.ends_with(".lock")
}

/// The patterns of `.gitattributes` at the repository's folder that mark files vendored or
/// generated, as GitHub's Linguist reads them.
#[derive(Debug, Default)]
struct Attributes {
    patterns: Vec<(String, bool)>,
}

impl Attributes {
    fn read(folder: &Path) -> Self {
        let path = folder.join(".gitattributes");
        let Ok(meta) = fs::symlink_metadata(&path) else {
            return Self::default();
        };
        if !meta.is_file() || meta.len() > 1024 * 1024 {
            return Self::default();
        }
        let Ok(text) = fs::read_to_string(path) else {
            return Self::default();
        };
        let mut patterns = Vec::new();
        for line in text.lines() {
            let line = line.trim();
            if line.is_empty() || line.starts_with('#') {
                continue;
            }
            let mut words = line.split_whitespace();
            let Some(pattern) = words.next() else {
                continue;
            };
            for attribute in words {
                let (name, set) = match attribute.split_once('=') {
                    Some((name, value)) => (name, value != "false"),
                    None => match attribute.strip_prefix('-') {
                        Some(name) => (name, false),
                        None => (attribute, true),
                    },
                };
                if name == "linguist-vendored" || name == "linguist-generated" {
                    patterns.push((pattern.to_owned(), set));
                }
            }
        }
        Self { patterns }
    }

    /// Whether the last pattern that matches the path marks it.
    fn vendored(&self, path: &str) -> bool {
        self.patterns
            .iter()
            .rev()
            .find(|(pattern, _)| matches_pattern(pattern, path))
            .is_some_and(|(_, set)| *set)
    }
}

/// Whether a pattern of `.gitattributes` matches a path: a pattern with no `/` matches the
/// name in any folder, one with `/` matches from the top; `*` takes any characters but `/`,
/// `**` any folders, and a pattern ending in `/**` everything under a folder.
///
/// ```
/// # use lcl_discover::sweep::matches_pattern;
/// assert!(matches_pattern("*.min.js", "web/app.min.js"));
/// assert!(matches_pattern("vendor/**", "vendor/a/b.js"));
/// assert!(matches_pattern("third_party/*.c", "third_party/zlib.c"));
/// assert!(!matches_pattern("third_party/*.c", "src/third_party/zlib.c"));
/// ```
#[must_use]
pub fn matches_pattern(pattern: &str, path: &str) -> bool {
    let pattern = pattern.trim_start_matches('/');
    if !pattern.contains('/') {
        let name = path.rsplit('/').next().unwrap_or(path);
        return glob(pattern.as_bytes(), name.as_bytes());
    }
    let pattern = pattern.trim_end_matches('/');
    glob(pattern.as_bytes(), path.as_bytes())
        || glob(format!("{pattern}/**").as_bytes(), path.as_bytes())
}

fn glob(pattern: &[u8], text: &[u8]) -> bool {
    match pattern.first() {
        None => text.is_empty(),
        Some(b'*') if pattern.get(1) == Some(&b'*') => {
            let rest = pattern[2..].strip_prefix(b"/").unwrap_or(&pattern[2..]);
            (0..=text.len()).any(|at| (at == 0 || text[at - 1] == b'/') && glob(rest, &text[at..]))
                || rest.is_empty()
        }
        Some(b'*') => (0..=text.len())
            .take_while(|at| *at == 0 || text[at - 1] != b'/')
            .any(|at| glob(&pattern[1..], &text[at..])),
        Some(b'?') => text.first().is_some_and(|c| *c != b'/') && glob(&pattern[1..], &text[1..]),
        Some(c) => text.first() == Some(c) && glob(&pattern[1..], &text[1..]),
    }
}
