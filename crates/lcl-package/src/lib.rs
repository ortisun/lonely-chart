//! Bundles of lonely-chart: a story with every file it names, in one archive that another
//! machine checks before it uses a byte (design 21, decision record 27).
//!
//! A bundle, `<name>.lcpkg`, is a ZIP of one strict form. Its first entry is
//! `manifest.yaml`, written in the LCL subset of YAML, which lists every other file with its
//! size and SHA-256, and locks each imported library to the version and the text it was
//! written with. Then come `document.lcl` and the files its views name with `source`, and
//! nothing else. [`write()`] makes one from a document and its files; [`read`] checks one
//! whole, in memory, and refuses a hostile archive with a code `LCL-R020` to `LCL-R031`
//! before anything is compiled or written. A [`Bundle`] that was read is a
//! [`lcl::resolution::Package`], so the compiler checks its document against it.
//!
//! This crate reads no file and writes none: the command line does, and a browser could.
//!
//! ```
//! use std::collections::BTreeMap;
//!
//! let document = "lcl: 1.0\ndocument: {id: tiny, title: Tiny, language: en}\n";
//! let bytes = lcl_package::write(document, &BTreeMap::new(), "lonely-chart 0.0.0")
//!     .expect("a document with no file packs");
//! let reading = lcl_package::read(&bytes);
//! let bundle = reading.bundle.expect("what the writer gives, the reader takes");
//! assert_eq!(bundle.document(), document.as_bytes());
//! assert!(reading.refusals.is_empty());
//!
//! // One byte changed in the archive, and the bundle is refused.
//! let mut broken = bytes.clone();
//! let last = broken.len() - 30;
//! broken[last] ^= 1;
//! assert!(lcl_package::read(&broken).bundle.is_none());
//! ```

pub mod content;
mod zip;

use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Write as _;

use lcl::Severity;
use lcl::syntax::Node;
use sha2::{Digest, Sha256};

use content::{Kind, refused_content, refused_path};

/// The name of the manifest, the first entry of every bundle.
pub const MANIFEST: &str = "manifest.yaml";
/// The name of the document in a bundle, whatever its name was in its folder.
pub const DOCUMENT: &str = "document.lcl";
/// The version of the bundle format that this crate writes and reads. A reader refuses a
/// higher one.
pub const FORMAT: &str = "1";
/// The largest archive, in bytes, checked before a byte of it is read.
pub const MAX_ARCHIVE_BYTES: usize = 64 * 1024 * 1024;
/// The most entries an archive may have.
pub const MAX_ENTRIES: usize = 1024;
/// The most bytes the files of a bundle may hold once inflated, all together.
pub const MAX_EXPANDED_BYTES: usize = 128 * 1024 * 1024;
/// The most an entry larger than [`RATIO_FROM`] bytes may grow when inflated.
pub const MAX_RATIO: u64 = 100;
/// The size from which [`MAX_RATIO`] applies, so that a small, very regular file passes.
pub const RATIO_FROM: u64 = 64 * 1024;

/// Why a bundle, or a file that would go into one, is refused, or a warning about it. The
/// codes and their explanations are in the reference of diagnostics.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Refusal {
    /// The stable code, `LCL-R020` to `LCL-R032`.
    pub code: &'static str,
    /// An error, or a warning that leaves the bundle usable.
    pub severity: Severity,
    /// The entry of the archive, or the path of the file, it is about.
    pub entry: Option<String>,
    /// What is wrong and what to do, in one or two sentences.
    pub message: String,
}

impl Refusal {
    /// An error about an entry, or about the whole archive.
    #[must_use]
    pub fn error(code: &'static str, entry: Option<&str>, message: impl Into<String>) -> Self {
        Self {
            code,
            severity: Severity::Error,
            entry: entry.map(str::to_owned),
            message: message.into(),
        }
    }
}

/// A library a bundle was written with: the version its document asks for, the version the
/// compiler held, and the SHA-256 of that library's text.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Lock {
    /// The name, such as `lonely-chart/networking`.
    pub library: String,
    /// The version the document's import asks for.
    pub version: String,
    /// The version the compiler that wrote the bundle held.
    pub resolved: String,
    /// The SHA-256 of the library's text in that compiler, in lowercase hexadecimal.
    pub sha256: String,
}

/// A bundle that [`read`] checked whole: its document and files, and the libraries it was
/// written with.
#[derive(Clone, Debug)]
pub struct Bundle {
    files: BTreeMap<String, Vec<u8>>,
    imports: Vec<Lock>,
    written_by: String,
}

impl Bundle {
    /// The bytes of `document.lcl`.
    #[must_use]
    pub fn document(&self) -> &[u8] {
        self.files.get(DOCUMENT).map_or(&[], Vec::as_slice)
    }

    /// Every file but the manifest, the document included, by path, in the order of their
    /// paths.
    pub fn files(&self) -> impl Iterator<Item = (&str, &[u8])> {
        self.files
            .iter()
            .map(|(path, bytes)| (path.as_str(), bytes.as_slice()))
    }

    /// The libraries the bundle was written with.
    #[must_use]
    pub fn imports(&self) -> &[Lock] {
        &self.imports
    }

    /// The program that wrote it, as its manifest says, such as `lonely-chart 0.1.0`.
    #[must_use]
    pub fn written_by(&self) -> &str {
        &self.written_by
    }
}

impl lcl::resolution::Package for Bundle {
    fn contains(&self, path: &str) -> bool {
        path != DOCUMENT && self.files.contains_key(path)
    }

    fn text(&self, path: &str, limit: usize) -> lcl::resolution::Text {
        match self.files.get(path) {
            Some(bytes) if path != DOCUMENT => lcl::resolution::Text::of(bytes, limit),
            _ => lcl::resolution::Text::Refused("the bundle holds no such file".to_owned()),
        }
    }
}

/// What [`read`] gave: the bundle when no refusal is an error, and every refusal and
/// warning.
#[derive(Debug)]
pub struct Reading {
    /// The bundle, when it may be used.
    pub bundle: Option<Bundle>,
    /// The errors that refused it, or the warnings about it.
    pub refusals: Vec<Refusal>,
}

impl Reading {
    fn refused(refusals: Vec<Refusal>) -> Self {
        Self {
            bundle: None,
            refusals,
        }
    }
}

/// The SHA-256 of bytes, in lowercase hexadecimal.
///
/// ```
/// assert_eq!(
///     lcl_package::sha256(b"abc"),
///     "ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad"
/// );
/// ```
#[must_use]
pub fn sha256(bytes: &[u8]) -> String {
    Sha256::digest(bytes)
        .iter()
        .fold(String::with_capacity(64), |mut text, byte| {
            let _ = write!(text, "{byte:02x}");
            text
        })
}

/// The paths a document's views name with `source`, in the order written: the files a
/// bundle of it holds beside it.
///
/// ```
/// let document = "views:\n  - {id: flow, kind: mermaid, source: diagrams/payment.mmd}\n";
/// assert_eq!(lcl_package::sources(document), ["diagrams/payment.mmd"]);
/// ```
#[must_use]
pub fn sources(document: &str) -> Vec<String> {
    let tree = lcl::parse(document);
    list(&tree.root, "views")
        .iter()
        .filter_map(|view| text(view, "source"))
        .map(str::to_owned)
        .collect()
}

fn list<'a>(node: &'a Node, key: &str) -> &'a [Node] {
    node.get(key).and_then(Node::items).unwrap_or_default()
}

fn text<'a>(node: &'a Node, key: &str) -> Option<&'a str> {
    node.get(key)
        .and_then(Node::scalar)
        .map(|scalar| scalar.value.as_str())
}

/// The libraries a document imports, locked to what this compiler holds. An import of a
/// library this compiler does not hold is left out: the compiler reports it.
fn locks(document: &str) -> Vec<Lock> {
    let tree = lcl::parse(document);
    list(&tree.root, "imports")
        .iter()
        .filter_map(|import| {
            let name = text(import, "library")?;
            let library = lcl::library::find(name)?;
            Some(Lock {
                library: name.to_owned(),
                version: text(import, "version").unwrap_or_default().to_owned(),
                resolved: library.version().unwrap_or_default(),
                sha256: sha256(library.source.as_bytes()),
            })
        })
        .collect()
}

/// Check the name, the size and the content of a file for a bundle. Shared by the writer
/// and the reader, so that whatever one writes the other reads.
fn check_file(path: &str, bytes: &[u8], refusals: &mut Vec<Refusal>) {
    if let Some(problem) = refused_path(path) {
        refusals.push(Refusal::error(
            "LCL-R021",
            Some(path),
            format!("The path `{path}` is refused: {problem}."),
        ));
        return;
    }
    let Some(kind) = Kind::of(path) else {
        refusals.push(Refusal::error(
            "LCL-R027",
            Some(path),
            format!(
                "The file `{path}` is of a kind a bundle does not hold. A bundle holds `{MANIFEST}`, `{DOCUMENT}`, and `.mmd`, `.svg` and `.png` files."
            ),
        ));
        return;
    };
    if bytes.len() > kind.largest() {
        refusals.push(Refusal::error(
            "LCL-R024",
            Some(path),
            format!(
                "The file `{path}` has {} bytes, more than the {} a file of its kind may have in a bundle.",
                bytes.len(),
                kind.largest()
            ),
        ));
        return;
    }
    if let Some((code, problem)) = refused_content(kind, bytes) {
        let message = if code == "LCL-R028" {
            format!(
                "The SVG `{path}` is refused: {problem}. An SVG of a bundle holds only shapes and text, so that it cannot run or load anything."
            )
        } else {
            format!("The file `{path}` is refused: {problem}.")
        };
        refusals.push(Refusal::error(code, Some(path), message));
    }
}

/// Write a bundle of a document and the files its views name, keyed by the path the
/// document writes. `written_by` names the program, such as `lonely-chart 0.1.0`.
///
/// The same document and files give the same bytes. Every file is checked as [`read`]
/// checks it, and the archive is read back before it is given.
///
/// # Errors
///
/// The refusals of a file, or a file the document names that is not given (`LCL-R026`), or
/// one given that it does not name (`LCL-R029`).
pub fn write(
    document: &str,
    files: &BTreeMap<String, Vec<u8>>,
    written_by: &str,
) -> Result<Vec<u8>, Vec<Refusal>> {
    let mut refusals = Vec::new();
    let named: BTreeSet<String> = sources(document).into_iter().collect();
    for path in &named {
        if !files.contains_key(path) {
            refusals.push(Refusal::error(
                "LCL-R026",
                Some(path),
                format!("The document names `{path}`, and it was not given to the bundle."),
            ));
        }
    }
    for (path, bytes) in files {
        if !named.contains(path) {
            refusals.push(not_named(path));
        } else if path == DOCUMENT || path == MANIFEST {
            refusals.push(Refusal::error(
                "LCL-R023",
                Some(path),
                format!("A view names `{path}`, the name a bundle keeps for its own file."),
            ));
        } else {
            check_file(path, bytes, &mut refusals);
        }
    }
    check_file(DOCUMENT, document.as_bytes(), &mut refusals);
    if !refusals.is_empty() {
        return Err(refusals);
    }
    let mut all: BTreeMap<String, Vec<u8>> = files.clone();
    all.insert(DOCUMENT.to_owned(), document.as_bytes().to_vec());
    let manifest = manifest(&all, &locks(document), written_by);
    let mut entries: Vec<(&str, &[u8])> = vec![(MANIFEST, manifest.as_bytes())];
    entries.extend(
        all.iter()
            .map(|(path, bytes)| (path.as_str(), bytes.as_slice())),
    );
    let bytes = zip::archive(&entries);
    let reading = read(&bytes);
    if reading.bundle.is_none() {
        return Err(reading.refusals);
    }
    Ok(bytes)
}

fn not_named(path: &str) -> Refusal {
    Refusal::error(
        "LCL-R029",
        Some(path),
        format!(
            "The bundle holds `{path}`, which the document does not name. A bundle holds only the files its document uses."
        ),
    )
}

/// The text of a manifest, in the canonical form of LCL.
fn manifest(files: &BTreeMap<String, Vec<u8>>, imports: &[Lock], written_by: &str) -> String {
    let mut text = String::from(
        "# The manifest of a bundle of lonely-chart (design 21): every other file of the archive,\n# with its size and SHA-256, and the libraries it was written with.\n",
    );
    let _ = writeln!(text, "bundle: {FORMAT}");
    text.push_str("kind: presentation\n");
    let _ = writeln!(text, "document: {DOCUMENT}");
    let _ = writeln!(text, "written-by: {written_by}");
    text.push_str("files:\n");
    for (path, bytes) in files {
        let _ = writeln!(
            text,
            "  - {{path: {path}, size: {}, sha256: {}}}",
            bytes.len(),
            sha256(bytes)
        );
    }
    if imports.is_empty() {
        text.push_str("imports: []\n");
    } else {
        text.push_str("imports:\n");
        for lock in imports {
            let _ = writeln!(
                text,
                "  - {{library: {}, version: {}, resolved: {}, sha256: {}}}",
                lock.library, lock.version, lock.resolved, lock.sha256
            );
        }
    }
    text
}

/// Read a bundle: check the archive, every name, size and content, the manifest against the
/// archive and the document, and the libraries against this compiler's, all in memory and
/// before anything is used.
///
/// The document itself is not compiled: give the bundle to [`lcl::compile_in`] as its
/// package, so that a `source` the bundle does not hold is `LCL-R004`.
#[must_use]
pub fn read(bytes: &[u8]) -> Reading {
    if bytes.len() > MAX_ARCHIVE_BYTES {
        return Reading::refused(vec![Refusal::error(
            "LCL-R024",
            None,
            format!(
                "The archive has {} bytes, more than the {MAX_ARCHIVE_BYTES} a bundle may have.",
                bytes.len()
            ),
        )]);
    }
    let raws = match zip::entries(bytes, MAX_ENTRIES) {
        Ok(raws) => raws,
        Err((code, problem)) => {
            let message = if code == "LCL-R020" {
                format!(
                    "The archive is not a bundle that this version reads: {problem}. Write it again with `lonely-chart build --package`."
                )
            } else {
                format!("The archive is refused: {problem}.")
            };
            return Reading::refused(vec![Refusal::error(code, None, message)]);
        }
    };
    let names = match names(&raws) {
        Ok(names) => names,
        Err(refusals) => return Reading::refused(refusals),
    };
    let files = match contents(&raws, &names) {
        Ok(files) => files,
        Err(refusals) => return Reading::refused(refusals),
    };
    let Some(manifest) = files.get(MANIFEST).filter(|_| names[0] == MANIFEST) else {
        return Reading::refused(vec![Refusal::error(
            "LCL-R025",
            None,
            format!(
                "The archive does not start with `{MANIFEST}`. Write it again with `lonely-chart build --package`."
            ),
        )]);
    };
    let manifest = String::from_utf8_lossy(manifest).into_owned();
    let (listed, imports, written_by) = match read_manifest(&manifest) {
        Ok(read) => read,
        Err(problem) => {
            return Reading::refused(vec![Refusal::error(
                "LCL-R025",
                Some(MANIFEST),
                format!("The manifest is refused: {problem}."),
            )]);
        }
    };
    let mut files = files;
    files.remove(MANIFEST);
    let mut refusals = agree(&listed, &files);
    if refusals.is_empty() {
        refusals = against_document(&files, &imports, &written_by);
    }
    let bundle = refusals
        .iter()
        .all(|refusal| refusal.severity != Severity::Error)
        .then_some(Bundle {
            files,
            imports,
            written_by,
        });
    Reading { bundle, refusals }
}

/// The names of the entries, each checked, with collisions and limits refused before a byte
/// is inflated.
fn names<'a>(raws: &[zip::Raw<'a>]) -> Result<Vec<&'a str>, Vec<Refusal>> {
    let mut refusals = Vec::new();
    let mut names = Vec::with_capacity(raws.len());
    let mut folded: BTreeMap<String, &str> = BTreeMap::new();
    let mut expanded = 0u64;
    for raw in raws {
        let Ok(name) = std::str::from_utf8(raw.name) else {
            refusals.push(Refusal::error(
                "LCL-R021",
                None,
                format!(
                    "An entry's name is not text in UTF-8: {}.",
                    String::from_utf8_lossy(raw.name)
                ),
            ));
            continue;
        };
        names.push(name);
        if let Some(problem) = refused_path(name) {
            refusals.push(Refusal::error(
                "LCL-R021",
                Some(name),
                format!("The entry `{name}` has a name a bundle refuses: {problem}."),
            ));
            continue;
        }
        let key = name.to_ascii_lowercase();
        if let Some(other) = folded.insert(key.clone(), name) {
            let how = if other == name {
                "the same name twice"
            } else {
                "names that differ only in case"
            };
            refusals.push(Refusal::error(
                "LCL-R023",
                Some(name),
                format!("The entries `{other}` and `{name}` collide: {how}. A bundle holds each file once."),
            ));
        }
        let Some(kind) = Kind::of(name) else {
            refusals.push(Refusal::error(
                "LCL-R027",
                Some(name),
                format!("The entry `{name}` is of a kind a bundle does not hold. A bundle holds `{MANIFEST}`, `{DOCUMENT}`, and `.mmd`, `.svg` and `.png` files."),
            ));
            continue;
        };
        let (size, compressed) = (u64::from(raw.size), u64::from(raw.compressed));
        if size > kind.largest() as u64 {
            refusals.push(Refusal::error(
                "LCL-R024",
                Some(name),
                format!("The entry `{name}` declares {size} bytes, more than the {} a file of its kind may have.", kind.largest()),
            ));
        } else if size > RATIO_FROM && size > compressed.saturating_mul(MAX_RATIO) {
            refusals.push(Refusal::error(
                "LCL-R024",
                Some(name),
                format!("The entry `{name}` grows from {compressed} to {size} bytes, more than {MAX_RATIO} times, as an archive bomb does."),
            ));
        }
        expanded += size;
    }
    // A file named where another one's folder is: `a` and `a/b`.
    for name in &names {
        let mut prefix = String::new();
        for part in name
            .split('/')
            .collect::<Vec<_>>()
            .split_last()
            .map_or(&[][..], |(_, parts)| parts)
        {
            if !prefix.is_empty() {
                prefix.push('/');
            }
            prefix.push_str(&part.to_ascii_lowercase());
            if let Some(other) = folded.get(&prefix) {
                refusals.push(Refusal::error(
                    "LCL-R023",
                    Some(name),
                    format!("The entry `{name}` lies in a folder named like the file `{other}`. A bundle holds no file where a folder is."),
                ));
            }
        }
    }
    if expanded > MAX_EXPANDED_BYTES as u64 {
        refusals.push(Refusal::error(
            "LCL-R024",
            None,
            format!("The files of the archive declare {expanded} bytes together, more than the {MAX_EXPANDED_BYTES} a bundle may hold."),
        ));
    }
    if refusals.is_empty() {
        Ok(names)
    } else {
        Err(refusals)
    }
}

/// The content of every entry, inflated and checked for its kind.
fn contents(
    raws: &[zip::Raw<'_>],
    names: &[&str],
) -> Result<BTreeMap<String, Vec<u8>>, Vec<Refusal>> {
    let mut refusals = Vec::new();
    let mut files = BTreeMap::new();
    for (raw, name) in raws.iter().zip(names) {
        match zip::content(raw) {
            Ok(bytes) => {
                check_file(name, &bytes, &mut refusals);
                files.insert((*name).to_owned(), bytes);
            }
            Err(problem) => refusals.push(Refusal::error(
                "LCL-R020",
                Some(name),
                format!("The entry `{name}` is refused: {problem}. Write the bundle again with `lonely-chart build --package`."),
            )),
        }
    }
    if refusals.is_empty() {
        Ok(files)
    } else {
        Err(refusals)
    }
}

/// A file the manifest lists.
struct Listed {
    path: String,
    size: String,
    sha256: String,
}

/// The files, the libraries and the writer a manifest names, or why it is refused.
fn read_manifest(source: &str) -> Result<(Vec<Listed>, Vec<Lock>, String), String> {
    const KEYS: &[&str] = &[
        "bundle",
        "kind",
        "document",
        "written-by",
        "files",
        "imports",
    ];
    let tree = lcl::parse(source);
    if let Some(first) = tree.diagnostics.first() {
        return Err(format!(
            "it is not in the LCL subset of YAML ({}: {})",
            first.code, first.message
        ));
    }
    let entries = tree.root.entries().ok_or("it is not a mapping")?;
    for entry in entries {
        if !KEYS.contains(&entry.key.name.as_str()) {
            return Err(format!(
                "it has the key `{}`, which a manifest of version {FORMAT} does not have",
                entry.key.name
            ));
        }
    }
    let field = |key: &str| text(&tree.root, key).ok_or_else(|| format!("it has no `{key}`"));
    let version = field("bundle")?;
    if version != FORMAT {
        return Err(if version.parse::<u32>().is_ok_and(|number| number > 1) {
            format!(
                "it is of version {version}, written by a newer lonely-chart than this one, which reads version {FORMAT}"
            )
        } else {
            format!("its version `{version}` is not one this lonely-chart reads")
        });
    }
    if field("kind")? != "presentation" {
        return Err(format!(
            "its kind is `{}`, and this version reads only `presentation`",
            field("kind")?
        ));
    }
    if field("document")? != DOCUMENT {
        return Err(format!("its document is not `{DOCUMENT}`"));
    }
    let written_by = field("written-by")?.to_owned();
    let listed = listed_files(&tree.root)?;
    let imports = locked_imports(&tree.root)?;
    Ok((listed, imports, written_by))
}

/// True for 64 lowercase hexadecimal digits, the form of a SHA-256 in a manifest.
fn is_sha256(value: &str) -> bool {
    value.len() == 64
        && value
            .bytes()
            .all(|byte| matches!(byte, b'0'..=b'9' | b'a'..=b'f'))
}

/// The files a manifest lists.
fn listed_files(root: &Node) -> Result<Vec<Listed>, String> {
    let mut listed = Vec::new();
    for file in root
        .get("files")
        .and_then(Node::items)
        .ok_or("it has no list `files`")?
    {
        let (Some(path), Some(size), Some(sum)) =
            (text(file, "path"), text(file, "size"), text(file, "sha256"))
        else {
            return Err("an item of `files` lacks its `path`, `size` or `sha256`".to_owned());
        };
        if !is_sha256(sum) {
            return Err(format!(
                "the SHA-256 of `{path}` is not 64 lowercase hexadecimal digits"
            ));
        }
        listed.push(Listed {
            path: path.to_owned(),
            size: size.to_owned(),
            sha256: sum.to_owned(),
        });
    }
    Ok(listed)
}

/// The libraries a manifest locks.
fn locked_imports(root: &Node) -> Result<Vec<Lock>, String> {
    let mut imports = Vec::new();
    for import in root
        .get("imports")
        .and_then(Node::items)
        .ok_or("it has no list `imports`")?
    {
        let (Some(library), Some(version), Some(resolved), Some(sum)) = (
            text(import, "library"),
            text(import, "version"),
            text(import, "resolved"),
            text(import, "sha256"),
        ) else {
            return Err(
                "an item of `imports` lacks its `library`, `version`, `resolved` or `sha256`"
                    .to_owned(),
            );
        };
        if !is_sha256(sum) {
            return Err(format!(
                "the SHA-256 of the library `{library}` is not 64 lowercase hexadecimal digits"
            ));
        }
        imports.push(Lock {
            library: library.to_owned(),
            version: version.to_owned(),
            resolved: resolved.to_owned(),
            sha256: sum.to_owned(),
        });
    }
    Ok(imports)
}

/// The manifest lists every file of the archive, each with its true size and SHA-256.
fn agree(listed: &[Listed], files: &BTreeMap<String, Vec<u8>>) -> Vec<Refusal> {
    let mut refusals = Vec::new();
    let mut seen = BTreeSet::new();
    for item in listed {
        if !seen.insert(item.path.as_str()) {
            refusals.push(Refusal::error(
                "LCL-R026",
                Some(&item.path),
                format!("The manifest lists `{}` twice.", item.path),
            ));
            continue;
        }
        let Some(bytes) = files.get(&item.path) else {
            refusals.push(Refusal::error(
                "LCL-R026",
                Some(&item.path),
                format!(
                    "The manifest lists `{}`, and the archive does not hold it.",
                    item.path
                ),
            ));
            continue;
        };
        if item.size != bytes.len().to_string() {
            refusals.push(Refusal::error(
                "LCL-R026",
                Some(&item.path),
                format!(
                    "The manifest gives `{}` {} bytes, and the archive holds {}.",
                    item.path,
                    item.size,
                    bytes.len()
                ),
            ));
        } else if item.sha256 != sha256(bytes) {
            refusals.push(Refusal::error(
                "LCL-R026",
                Some(&item.path),
                format!("The SHA-256 of `{}` is not the one the manifest gives: the file changed after the bundle was written.", item.path),
            ));
        }
    }
    for path in files.keys() {
        if !seen.contains(path.as_str()) {
            refusals.push(Refusal::error(
                "LCL-R026",
                Some(path),
                format!("The archive holds `{path}`, which the manifest does not list."),
            ));
        }
    }
    refusals
}

/// The files are the ones the document names, its imports are the ones the manifest locks,
/// and this compiler holds the same text of each library.
fn against_document(
    files: &BTreeMap<String, Vec<u8>>,
    imports: &[Lock],
    written_by: &str,
) -> Vec<Refusal> {
    let mut refusals = Vec::new();
    let Some(document) = files.get(DOCUMENT) else {
        return vec![Refusal::error(
            "LCL-R026",
            Some(DOCUMENT),
            format!("The archive does not hold `{DOCUMENT}`."),
        )];
    };
    let document = String::from_utf8_lossy(document);
    let named: BTreeSet<String> = sources(&document).into_iter().collect();
    for path in files.keys() {
        if path != DOCUMENT && !named.contains(path) {
            refusals.push(not_named(path));
        }
    }
    let asked: BTreeSet<String> = list(&lcl::parse(&document).root, "imports")
        .iter()
        .filter_map(|import| text(import, "library").map(str::to_owned))
        .collect();
    let locked: BTreeSet<String> = imports.iter().map(|lock| lock.library.clone()).collect();
    for name in asked.symmetric_difference(&locked) {
        let (side, other) = if asked.contains(name) {
            ("document imports", "manifest does not lock it")
        } else {
            ("manifest locks", "document does not import it")
        };
        refusals.push(Refusal::error(
            "LCL-R026",
            Some(MANIFEST),
            format!("The {side} the library `{name}`, and the {other}."),
        ));
    }
    for lock in imports {
        let Some(library) = lcl::library::find(&lock.library) else {
            // The compiler reports a library it does not hold, at the import.
            continue;
        };
        let held = library.version().unwrap_or_default();
        if held == lock.resolved && sha256(library.source.as_bytes()) != lock.sha256 {
            refusals.push(Refusal::error(
                "LCL-R030",
                Some(MANIFEST),
                format!(
                    "The bundle was written with another text of the library `{}` {held} than this compiler holds, so the story may not show what its author saw. Read it with the program that wrote it, {written_by}.",
                    lock.library
                ),
            ));
        } else if held != lock.resolved {
            refusals.push(Refusal {
                code: "LCL-R031",
                severity: Severity::Warning,
                entry: Some(MANIFEST.to_owned()),
                message: format!(
                    "The bundle was written with the library `{}` {}, and this compiler holds {held}. Check that the story still shows what its author meant.",
                    lock.library, lock.resolved
                ),
            });
        }
    }
    refusals
}
