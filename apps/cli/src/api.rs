//! The one way `serve` writes: the documents of its folder, read and saved by the studio
//! ([design 10](https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/designs/10-the-studio.md),
//! decision 7 and contract 3).
//!
//! `GET /<token>/api/documents/` gives the list of the documents, `{"folder", "creates",
//! "total", "documents"}`, each document `{"path", "title", "errors", "readable", "modified"}`,
//! the most recently changed first and at most [`LIST_LIMIT`] of them.
//! `GET /<token>/api/documents/<path>` gives `{"path", "text", "digest", "version", "files",
//! "texts"}`, `files` being the files of the document's folder that it may name and `texts`
//! the texts of the files it reads, such as the Mermaid file of a view, or 304 when
//! `If-None-Match` names the version the document and those files have. `PUT` with `{"text"}` writes the file by a
//! new file and a rename, when `If-Match` names the digest it has, or makes a new document of
//! the folder with `If-None-Match: *`. Each defense refuses with its own status and a message:
//! 403 without the studio's header, from another origin or with a body that is not JSON; 404
//! for a path that is not a document of the folder or a new `.lcl.xml` or `.lcl` name inside it, a link
//! included; 412 for a stale digest; 413 past 8 MiB.

use std::collections::BTreeMap;
use std::path::{Path, PathBuf};
use std::time::SystemTime;

use crate::serve::{Body, Reply, Request, Session, base, documents, not_found, text};

/// The header a page of the studio sends with every request of the documents. A page of
/// another site cannot send it without a preflight, which this server never accepts.
pub const STUDIO_HEADER: &str = "X-Lonely-Chart";

/// The digest of a text: its length and its 64-bit FNV-1a hash, in hexadecimal. It tells a
/// change of the file apart, so a save never overwrites what changed on disk since it was
/// read; it protects nothing, which the token and the checks of the request do.
///
/// ```text
/// digest(b"lcl: 1.0\n") == "9-…"
/// ```
#[must_use]
pub fn digest(bytes: &[u8]) -> String {
    let hash = bytes.iter().fold(0xcbf2_9ce4_8422_2325_u64, |hash, byte| {
        (hash ^ u64::from(*byte)).wrapping_mul(0x0100_0000_01b3)
    });
    format!("{:x}-{hash:016x}", bytes.len())
}

/// What a path of the documents names.
enum Target {
    /// A document of the folder, which exists.
    Existing(PathBuf),
    /// A new `.lcl.xml` or `.lcl` file inside the folder, in a folder that exists and is no
    /// link.
    New(PathBuf),
}

/// The answer to a request of the documents, `wanted` being the path after
/// `/api/documents/`, decoded.
pub fn answer(session: &Session, request: &Request, wanted: &str) -> Reply {
    if request.marker != Some("1") {
        return text(
            403,
            "A request of the documents needs the header X-Lonely-Chart: 1, which the studio sends.",
        );
    }
    match request.method {
        "GET" | "HEAD" if wanted.is_empty() => list(session),
        "GET" | "HEAD" => read(session, request, wanted),
        "PUT" => write(session, request, wanted),
        _ => text(405, "The documents are read with GET and written with PUT."),
    }
}

/// The most documents the list gives: the most recently changed, when the folder holds more.
pub const LIST_LIMIT: usize = 500;

/// What the list found of a document, by its file: its size and its time of change when it
/// was compiled, and what compiling it gave.
pub type Listed = BTreeMap<PathBuf, (u64, Option<SystemTime>, Found)>;

/// What compiling a document gave the list: its title when it has a plan, its count of errors,
/// and whether it could be read.
#[derive(Clone, Debug, Default)]
pub struct Found {
    title: Option<String>,
    errors: usize,
    readable: bool,
}

fn found(file: &Path) -> Found {
    match crate::serve::compile(file) {
        crate::serve::Compiled::Plan(plan) => Found {
            title: Some(plan.document.title),
            errors: 0,
            readable: true,
        },
        crate::serve::Compiled::Errors(errors) => Found {
            title: None,
            errors,
            readable: true,
        },
        crate::serve::Compiled::Unreadable(_) => Found::default(),
    }
}

/// The list of the documents of the folder, the most recently changed first. A document is
/// compiled again only when its size or its time of change differs from the last list.
fn list(session: &Session) -> Reply {
    let documents = documents(session);
    let mut listed = session.listed.borrow_mut();
    listed.retain(|file, _| documents.iter().any(|(_, each)| each == file));
    let mut rows: Vec<(&String, Option<SystemTime>, Found)> = documents
        .iter()
        .map(|(relative, file)| {
            let metadata = std::fs::metadata(file).ok();
            let size = metadata.as_ref().map_or(0, std::fs::Metadata::len);
            let modified = metadata.and_then(|metadata| metadata.modified().ok());
            let known = listed
                .get(file)
                .filter(|(was, at, _)| *was == size && modified.is_some() && *at == modified)
                .map(|(_, _, known)| known.clone());
            let known = known.unwrap_or_else(|| {
                let fresh = found(file);
                listed.insert(file.clone(), (size, modified, fresh.clone()));
                fresh
            });
            (relative, modified, known)
        })
        .collect();
    rows.sort_by(|one, other| other.1.cmp(&one.1).then_with(|| one.0.cmp(other.0)));
    let total = rows.len();
    let rows: Vec<serde_json::Value> = rows
        .into_iter()
        .take(LIST_LIMIT)
        .map(|(relative, modified, known)| {
            serde_json::json!({
                "path": relative,
                "title": known.title,
                "errors": known.errors,
                "readable": known.readable,
                "modified": modified
                    .and_then(|at| at.duration_since(SystemTime::UNIX_EPOCH).ok())
                    .map(|since| u64::try_from(since.as_millis()).unwrap_or(u64::MAX)),
            })
        })
        .collect();
    let folder = session.path.file_name().map_or_else(
        || session.path.display().to_string(),
        |name| name.to_string_lossy().into_owned(),
    );
    json(
        200,
        &serde_json::json!({
            "folder": folder,
            "creates": session.path.is_dir(),
            "total": total,
            "documents": rows,
        }),
    )
}

fn read(session: &Session, request: &Request, wanted: &str) -> Reply {
    let Some(Target::Existing(file)) = target(session, wanted) else {
        return not_found();
    };
    let bytes = match crate::read(&file) {
        Ok(crate::Read::Bytes(bytes)) => bytes,
        Ok(crate::Read::TooLarge(size)) => {
            return text(
                413,
                &format!("The document is {size} bytes, more than the 8 MiB a document may have."),
            );
        }
        Err(error) => return text(500, &format!("The document cannot be read: {error}.")),
    };
    let digest = digest(&bytes);
    let Ok(source) = String::from_utf8(bytes) else {
        return text(
            422,
            "The document is not UTF-8 text, so the studio cannot open it.",
        );
    };
    let folder = file.parent().unwrap_or(std::path::Path::new("."));
    let texts = texts_of(&source, folder);
    let version = version(&digest, &texts);
    if request.if_none_match.map(unquoted) == Some(version.as_str()) {
        return Reply {
            status: 304,
            ..text(304, "")
        };
    }
    json(
        200,
        &serde_json::json!({
            "path": wanted,
            "text": source,
            "digest": digest,
            "version": version,
            "files": files_of(folder),
            "texts": texts,
        }),
    )
}

/// The folder of a document, remembering the files the compiler finds there and the texts it
/// reads from it.
struct Reading<P = lcl::resolution::Folder> {
    folder: P,
    found: std::cell::RefCell<std::collections::BTreeSet<String>>,
    read: std::cell::RefCell<BTreeMap<String, String>>,
}

impl<P> Reading<P> {
    fn new(folder: P) -> Self {
        Self {
            folder,
            found: std::cell::RefCell::default(),
            read: std::cell::RefCell::default(),
        }
    }
}

impl<P: lcl::resolution::Package> lcl::resolution::Package for Reading<P> {
    fn contains(&self, path: &str) -> bool {
        let contains = self.folder.contains(path);
        if contains {
            self.found.borrow_mut().insert(path.to_owned());
        }
        contains
    }

    fn text(&self, path: &str, limit: usize) -> lcl::resolution::Text {
        let text = self.folder.text(path, limit);
        if let lcl::resolution::Text::Read(content) = &text {
            self.read
                .borrow_mut()
                .insert(path.to_owned(), content.clone());
        }
        text
    }

    /// Gives the bytes as the folder does, and keeps the image they hold with its metadata
    /// removed, as a `data:` address among the texts: the page's compiler reads it there, and
    /// no EXIF or text chunk leaves with the page (design 30, decision 18).
    fn bytes(&self, path: &str, limit: usize) -> lcl::resolution::Bytes {
        let bytes = self.folder.bytes(path, limit);
        if let lcl::resolution::Bytes::Read(content) = &bytes
            && let Ok(image) = lcl::image::check(path, content)
        {
            self.read
                .borrow_mut()
                .insert(path.to_owned(), crate::offline::data_address(&image));
        }
        bytes
    }
}

/// The texts of the files the document at `source` reads, such as the Mermaid file of a view
/// (design 23), by their path from `folder`: the files the compiler asks for when it compiles
/// the document there, read as `validate` reads them. A file the compiler refuses, a link or
/// one past its limit, is left out, and the studio's compiler then reports it as not read.
fn texts_of(source: &str, folder: &std::path::Path) -> BTreeMap<String, String> {
    let reading = Reading::new(lcl::resolution::Folder(folder.to_path_buf()));
    let _ = lcl::compile_in(source, &reading);
    reading.read.into_inner()
}

/// The images the document `file` shows, for the element `lc-images` of the page `serve`
/// sends: each with its metadata removed, as a `data:` address, `{}` when there is none or the
/// file cannot be read.
pub fn images_of(file: &std::path::Path) -> String {
    let folder = file.parent().unwrap_or(std::path::Path::new("."));
    let Ok(source) = std::fs::read_to_string(file) else {
        return "{}".to_owned();
    };
    crate::offline::images_json(&texts_of(&source, folder))
}

/// What an editable offline file carries of the document `name`, whose text is `source`, in
/// `package`, its folder or its bundle: the text, and only the files the compiler finds when
/// it compiles the document there, with the texts it reads, so that the compiler of the page
/// gives the same answer and no other name of the author's folder leaves with the file.
pub fn source_of(
    name: &str,
    source: &str,
    package: impl lcl::resolution::Package,
) -> crate::offline::Source {
    let reading = Reading::new(package);
    let _ = lcl::compile_in(source, &reading);
    crate::offline::Source {
        path: name.to_owned(),
        text: source.to_owned(),
        files: reading.found.into_inner().into_iter().collect(),
        texts: reading.read.into_inner(),
    }
}

/// The version of a read: the digest of the document when it reads no file, and otherwise
/// the digest followed by `+` and the digest of the texts it reads, so a change of a Mermaid
/// file alone is a new version while a save still names the document's own digest.
///
/// ```text
/// version("9-…", {}) == "9-…"
/// version("9-…", {"diagrams/order.mmd": "flowchart TD\n"}) == "9-…+1f-…"
/// ```
fn version(digest: &str, texts: &BTreeMap<String, String>) -> String {
    if texts.is_empty() {
        return digest.to_owned();
    }
    let mut joined = Vec::new();
    for (path, text) in texts {
        joined.extend_from_slice(path.as_bytes());
        joined.push(0);
        joined.extend_from_slice(text.as_bytes());
        joined.push(0);
    }
    format!("{digest}+{}", self::digest(&joined))
}

/// The most files of a document's folder that a read lists.
pub const MAX_LISTED_FILES: usize = 10_000;

/// The files under `folder` that a document there may name, such as `diagrams/payment.mmd`:
/// their paths from it, written with `/`, sorted. Folders whose name starts with a dot are
/// skipped, as when the documents of a folder are found, links are not followed, and the
/// list stops at [`MAX_LISTED_FILES`]. A file left out gives `LCL-R004` in the studio where
/// the command line, which looks at the disk, finds it.
fn files_of(folder: &std::path::Path) -> Vec<String> {
    let mut files = Vec::new();
    let mut pending = vec![(folder.to_path_buf(), String::new())];
    while let Some((path, prefix)) = pending.pop() {
        let Ok(entries) = std::fs::read_dir(&path) else {
            continue;
        };
        for entry in entries.flatten() {
            let Some(name) = entry.file_name().to_str().map(str::to_owned) else {
                continue;
            };
            let Ok(kind) = entry.file_type() else {
                continue;
            };
            let relative = format!("{prefix}{name}");
            if kind.is_dir() && !name.starts_with('.') {
                pending.push((entry.path(), format!("{relative}/")));
            } else if kind.is_file() {
                if files.len() == MAX_LISTED_FILES {
                    files.sort();
                    return files;
                }
                files.push(relative);
            }
        }
    }
    files.sort();
    files
}

fn write(session: &Session, request: &Request, wanted: &str) -> Reply {
    let allowed = [
        format!("http://127.0.0.1:{}", session.port),
        format!("http://localhost:{}", session.port),
    ];
    if !request
        .origin
        .is_some_and(|origin| allowed.iter().any(|allowed| allowed == origin))
    {
        return text(
            403,
            "A write must come from a page of this server, and its Origin says it does not.",
        );
    }
    if !request.content_type.is_some_and(|kind| {
        kind.split(';')
            .next()
            .is_some_and(|kind| kind.trim() == "application/json")
    }) {
        return text(
            403,
            "A write sends its text as JSON, with Content-Type: application/json.",
        );
    }
    let Body::Bytes(body) = request.body else {
        return text(
            413,
            "A document may have at most 8 MiB, and this one has more.",
        );
    };
    let Some(target) = target(session, wanted) else {
        return not_found();
    };
    let new_text = match serde_json::from_slice::<serde_json::Value>(body) {
        Ok(serde_json::Value::Object(object)) if object.len() == 1 => match object.get("text") {
            Some(serde_json::Value::String(new_text)) => new_text.clone(),
            _ => {
                return text(
                    400,
                    "The body is {\"text\": \"...\"}, with the whole document.",
                );
            }
        },
        _ => {
            return text(
                400,
                "The body is {\"text\": \"...\"}, with the whole document.",
            );
        }
    };
    if new_text.len() > lcl::syntax::MAX_FILE_BYTES {
        return text(
            413,
            "A document may have at most 8 MiB, and this one has more.",
        );
    }
    let (file, created) = match precondition(target, request) {
        Ok(found) => found,
        Err(refusal) => return refusal,
    };
    // The file may have appeared, or become a link, since the path was checked.
    match std::fs::symlink_metadata(&file) {
        Ok(_) if created => {
            return text(
                412,
                "A file is already at this path, so a new document is not made there.",
            );
        }
        Ok(metadata) if !metadata.is_file() => return not_found(),
        Err(_) if !created => return not_found(),
        _ => {}
    }
    let written = if created {
        crate::create_file(&file, new_text.as_bytes())
    } else {
        crate::replace_file(&file, new_text.as_bytes())
    };
    match written {
        Ok(()) => {}
        Err(error) if created && error.kind() == std::io::ErrorKind::AlreadyExists => {
            return text(
                412,
                "A file is already at this path, so a new document is not made there.",
            );
        }
        Err(error) => return text(500, &format!("The document could not be written: {error}.")),
    }
    json(
        if created { 201 } else { 200 },
        &serde_json::json!({ "path": wanted, "digest": digest(new_text.as_bytes()) }),
    )
}

/// The most folders an import tries, `<name>`, then `<name>-2` to `<name>-<this>`, before it
/// says the names are taken.
pub const IMPORT_TRIES: usize = 100;

/// The answer to `POST /<token>/api/bundles/?name=<file>`: the bytes of a bundle, `.lcpkg`,
/// from the home page of the studio, written into a new folder of the folder `serve` serves.
///
/// Each defense refuses with its own status and a message, and writes nothing: 403 without
/// the studio's header, from another origin, or with a `Content-Type` other than
/// `application/zip`; 405 for another method; 409 when `serve` serves one file and so has no
/// folder to write into; 413 past 8 MiB, the limit of a body of `serve` (a larger bundle is
/// unpacked with `lonely-chart unpack`); 422 with `{"refusals"}` when [`lcl_package::read`]
/// refuses the archive, or for the bundle of a library, which goes into the folder of the
/// story that imports it. Otherwise the bundle's files go into a folder made new, named after
/// the file, `payments` for `payments.lcpkg`, or `payments-2` when that name is taken, never
/// into one that exists; and the answer, 201, is the import report: `{"folder", "path",
/// "files", "title", "errors", "warnings", "writtenBy"}`, `path` being the document to open,
/// `errors` the count of its errors as this compiler sees it, and `warnings` the warnings of
/// the bundle, such as a library it was written with at another version.
pub fn import(session: &Session, request: &Request) -> Reply {
    if let Some(refused) = refused_import(session, request) {
        return refused;
    }
    let Body::Bytes(body) = request.body else {
        return text(
            413,
            "A bundle imported from the studio may have at most 8 MiB. Unpack a larger one with lonely-chart unpack.",
        );
    };
    let reading = lcl_package::read(body);
    let Some(bundle) = reading.bundle else {
        return json(
            422,
            &serde_json::json!({ "refusals": problems(&reading.refusals) }),
        );
    };
    if let Some(library) = bundle.library() {
        return json(
            422,
            &serde_json::json!({ "refusals": [{
                "code": null,
                "severity": "error",
                "entry": null,
                "message": format!("This is the bundle of the library {library}, not of a story. Unpack it into the folder of the story that imports it, with lonely-chart unpack."),
            }] }),
        );
    }
    let (named, made) = match new_folder(&session.path, &folder_name(request.url)) {
        Ok(made) => made,
        Err(refused) => return refused,
    };
    let files = match crate::package::write_story(&bundle, &made) {
        Ok(files) => files,
        Err(error) => {
            let _ = std::fs::remove_dir_all(&made);
            return text(
                500,
                &format!(
                    "The bundle could not be written into {named}: {error}. Nothing was left there."
                ),
            );
        }
    };
    let document = crate::package::disk_name(&bundle);
    let known = found(&made.join(&document));
    json(
        201,
        &serde_json::json!({
            "folder": named,
            "path": format!("{named}/{document}"),
            "files": files,
            "title": known.title,
            "errors": known.errors,
            "warnings": problems(&reading.refusals),
            "writtenBy": bundle.written_by(),
        }),
    )
}

/// The refusal of an import for what its request is, before its body is read: the header,
/// the method, the origin, the type of the body, and a served folder to write into.
fn refused_import(session: &Session, request: &Request) -> Option<Reply> {
    if request.marker != Some("1") {
        return Some(text(
            403,
            "A request of the documents needs the header X-Lonely-Chart: 1, which the studio sends.",
        ));
    }
    if request.method != "POST" {
        return Some(text(405, "A bundle is imported with POST."));
    }
    let allowed = [
        format!("http://127.0.0.1:{}", session.port),
        format!("http://localhost:{}", session.port),
    ];
    if !request
        .origin
        .is_some_and(|origin| allowed.iter().any(|allowed| allowed == origin))
    {
        return Some(text(
            403,
            "A write must come from a page of this server, and its Origin says it does not.",
        ));
    }
    if request.content_type.map(str::trim) != Some("application/zip") {
        return Some(text(
            403,
            "A bundle is sent as its bytes, with Content-Type: application/zip.",
        ));
    }
    if !session.path.is_dir() {
        return Some(text(
            409,
            "lonely-chart serve was given one file, so there is no folder to import a bundle into. Serve a folder.",
        ));
    }
    None
}

/// The refusals or warnings of a bundle, as the report gives them.
fn problems(refusals: &[lcl_package::Refusal]) -> Vec<serde_json::Value> {
    refusals
        .iter()
        .map(|refusal| {
            serde_json::json!({
                "code": refusal.code,
                "severity": if refusal.severity == lcl::Severity::Error { "error" } else { "warning" },
                "entry": refusal.entry,
                "message": refusal.message,
            })
        })
        .collect()
}

/// A folder made new in `root` for an import: `<name>`, or `<name>-2` to
/// `<name>-<IMPORT_TRIES>` when the name is taken, with its name. A folder that exists is
/// never used, since making it is what tells it is free.
fn new_folder(root: &Path, name: &str) -> Result<(String, PathBuf), Reply> {
    for at in 1..=IMPORT_TRIES {
        let named = if at == 1 {
            name.to_owned()
        } else {
            format!("{name}-{at}")
        };
        let folder = root.join(&named);
        match std::fs::create_dir(&folder) {
            Ok(()) => return Ok((named, folder)),
            Err(error) if error.kind() == std::io::ErrorKind::AlreadyExists => {}
            Err(error) => {
                return Err(text(
                    500,
                    &format!("The folder {named} could not be made: {error}."),
                ));
            }
        }
    }
    Err(text(
        409,
        &format!(
            "The folders {name} to {name}-{IMPORT_TRIES} are taken. Rename the bundle, then import it."
        ),
    ))
}

/// The name of the folder an import makes, from the `name` of the address: the file's name
/// without `.lcpkg`, in lowercase letters, digits and hyphens, at most 60 of them; `story`
/// when nothing is left.
fn folder_name(url: &str) -> String {
    let given = url
        .split_once('?')
        .map_or("", |(_, query)| query)
        .split('&')
        .find_map(|pair| pair.strip_prefix("name="))
        .and_then(|value| crate::serve::decode(&value.replace('+', " ")))
        .unwrap_or_default();
    let stem = given.rsplit(['/', '\\']).next().unwrap_or("");
    let stem = stem.strip_suffix(".lcpkg").unwrap_or(stem);
    let mut name = String::new();
    for character in stem.chars().flat_map(char::to_lowercase) {
        if character.is_ascii_alphanumeric() {
            name.push(character);
        } else if !name.is_empty() && !name.ends_with('-') {
            name.push('-');
        }
        if name.len() >= 60 {
            break;
        }
    }
    let name = name.trim_end_matches('-').to_owned();
    if name.is_empty() {
        "story".to_owned()
    } else {
        name
    }
}

/// The file a save writes and whether it makes it, when the request names what it replaces:
/// the digest the file has in `If-Match`, or `If-None-Match: *` for a new document.
fn precondition(target: Target, request: &Request) -> Result<(PathBuf, bool), Reply> {
    match target {
        Target::Existing(file) => {
            let Some(expected) = request.if_match.map(unquoted) else {
                return Err(text(
                    412,
                    "A save names the digest of the text it replaces, in If-Match.",
                ));
            };
            let current = match crate::read(&file) {
                Ok(crate::Read::Bytes(bytes)) => digest(&bytes),
                Ok(crate::Read::TooLarge(_)) | Err(_) => String::new(),
            };
            if expected != current {
                return Err(json(
                    412,
                    &serde_json::json!({
                        "message": "The file changed on disk since the studio read it. Read it again before saving.",
                        "digest": current,
                    }),
                ));
            }
            Ok((file, false))
        }
        Target::New(file) => {
            if request.if_none_match.map(unquoted) != Some("*") {
                return Err(text(412, "A new document is made with If-None-Match: *."));
            }
            Ok((file, true))
        }
    }
}

/// What a path of the documents names: a document of the folder, found among its documents
/// and never joined to it, or a new `.lcl.xml` or `.lcl` name inside it whose folders exist, are no links
/// and are not hidden. `None` for anything else, a climb, a link or a file that is not a
/// document included.
fn target(session: &Session, wanted: &str) -> Option<Target> {
    if let Some((_, file)) = documents(session)
        .into_iter()
        .find(|(relative, _)| relative == wanted)
    {
        return Some(Target::Existing(file));
    }
    if !session.path.is_dir() {
        return None;
    }
    let parts: Vec<&str> = wanted.split('/').collect();
    let named = parts.iter().all(|part| {
        !part.is_empty() && !part.starts_with('.') && !part.contains(['\\', '\0', ':'])
    });
    let last = parts.last()?;
    // `.lcl.xml` or `.lcl`, with a name before it.
    let document = lcl::Syntax::of_path(std::path::Path::new(last)).is_some();
    if !named || !document {
        return None;
    }
    let mut folder = base(&session.path);
    for part in &parts[..parts.len() - 1] {
        folder.push(part);
        if !std::fs::symlink_metadata(&folder).is_ok_and(|metadata| metadata.is_dir()) {
            return None;
        }
    }
    let file = folder.join(last);
    match std::fs::symlink_metadata(&file) {
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => Some(Target::New(file)),
        _ => None,
    }
}

/// A value of `If-Match` or `If-None-Match` without its quotes or the mark of a weak tag.
fn unquoted(value: &str) -> &str {
    value.trim().trim_start_matches("W/").trim_matches('"')
}

/// A reply of JSON with `status`.
pub(crate) fn json(status: u16, value: &serde_json::Value) -> Reply {
    Reply {
        content_type: "application/json",
        ..text(status, &value.to_string())
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_digest_tells_two_texts_apart_and_gives_the_same_for_the_same() {
        assert_eq!(digest(b"lcl: 1.0\n"), digest(b"lcl: 1.0\n"));
        assert_ne!(digest(b"lcl: 1.0\n"), digest(b"lcl: 1.0 \n"));
        assert!(digest(b"lcl: 1.0\n").starts_with("9-"));
        assert_eq!(digest(b""), "0-cbf29ce484222325");
    }

    #[test]
    fn a_tag_is_read_with_or_without_its_quotes() {
        assert_eq!(unquoted("\"9-abc\""), "9-abc");
        assert_eq!(unquoted("W/\"9-abc\""), "9-abc");
        assert_eq!(unquoted(" * "), "*");
    }

    fn listed(session: &Session) -> serde_json::Value {
        let reply = list(session);
        assert_eq!(reply.status, 200);
        serde_json::from_slice(&reply.body).unwrap()
    }

    #[test]
    fn the_list_gives_the_most_recent_document_first_with_its_title_or_its_errors() {
        let folder =
            std::env::temp_dir().join(format!("lonely-chart-api-list-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&folder);
        std::fs::create_dir_all(folder.join("drafts")).unwrap();
        let older = folder.join("drafts/broken.lcl");
        let newer = folder.join("layers.lcl");
        std::fs::write(&older, "lcl: 1.0\ndocument: {id: broken}\n").unwrap();
        std::fs::write(&newer, "lcl: 1.0\ndocument: {id: layers, title: Layers}\n").unwrap();
        let hour_ago = SystemTime::now() - std::time::Duration::from_secs(3600);
        std::fs::File::options()
            .write(true)
            .open(&older)
            .unwrap()
            .set_modified(hour_ago)
            .unwrap();
        let session = Session::new(folder.clone(), String::new(), 4747);
        let answer = listed(&session);
        assert_eq!(answer["creates"], true);
        assert_eq!(answer["total"], 2);
        assert_eq!(answer["documents"][0]["path"], "layers.lcl");
        assert_eq!(answer["documents"][0]["title"], "Layers");
        assert_eq!(answer["documents"][0]["errors"], 0);
        assert_eq!(answer["documents"][1]["path"], "drafts/broken.lcl");
        assert_eq!(answer["documents"][1]["title"], serde_json::Value::Null);
        assert_eq!(answer["documents"][1]["errors"], 1);
        // A change of the file is compiled again; the list keeps what did not change.
        std::fs::write(
            &newer,
            "lcl: 1.0\ndocument: {id: layers, title: Seven layers}\n",
        )
        .unwrap();
        assert_eq!(listed(&session)["documents"][0]["title"], "Seven layers");
        assert_eq!(session.listed.borrow().len(), 2);
        std::fs::remove_file(&older).unwrap();
        assert_eq!(listed(&session)["total"], 1);
        assert_eq!(session.listed.borrow().len(), 1);
        std::fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_new_file_never_replaces_one_that_appeared_at_its_name() {
        let folder =
            std::env::temp_dir().join(format!("lonely-chart-api-create-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&folder);
        std::fs::create_dir_all(&folder).unwrap();
        let file = folder.join("story.lcl");
        crate::create_file(&file, b"lcl: 1.0\n").unwrap();
        let again = crate::create_file(&file, b"other\n").unwrap_err();
        assert_eq!(again.kind(), std::io::ErrorKind::AlreadyExists);
        assert_eq!(std::fs::read(&file).unwrap(), b"lcl: 1.0\n");
        // No temporary file is left behind.
        assert_eq!(std::fs::read_dir(&folder).unwrap().count(), 1);
        std::fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_new_name_is_a_plain_lcl_file_inside_the_folder() {
        let folder =
            std::env::temp_dir().join(format!("lonely-chart-api-target-{}", std::process::id()));
        std::fs::create_dir_all(folder.join("stories")).unwrap();
        let session = Session::new(folder.clone(), String::new(), 4747);
        assert!(matches!(target(&session, "new.lcl"), Some(Target::New(_))));
        assert!(matches!(
            target(&session, "new.lcl.xml"),
            Some(Target::New(_))
        ));
        assert!(matches!(
            target(&session, "stories/new.lcl"),
            Some(Target::New(_))
        ));
        for refused in [
            "../new.lcl",
            "stories/../../new.lcl",
            ".hidden/new.lcl",
            ".new.lcl",
            "missing/new.lcl",
            "new.txt",
            ".lcl",
            ".lcl.xml",
            "new.xml",
            "/new.lcl",
            "stories//new.lcl",
            "a\\b.lcl",
        ] {
            assert!(target(&session, refused).is_none(), "{refused}");
        }
    }

    /// A request of the home page that imports `bytes` under the file name `name`.
    fn importing<'a>(name: &'a str, bytes: &'a [u8]) -> Request<'a> {
        Request {
            method: "POST",
            url: name,
            host: Some("127.0.0.1:4747"),
            origin: Some("http://127.0.0.1:4747"),
            marker: Some("1"),
            content_type: Some("application/zip"),
            if_match: None,
            if_none_match: None,
            body: Body::Bytes(bytes),
        }
    }

    fn answered(reply: &Reply) -> serde_json::Value {
        serde_json::from_slice(&reply.body).unwrap()
    }

    /// A bundle of a story with a Mermaid view, as `build --package` writes it.
    fn story_bundle() -> Vec<u8> {
        let document = "lcl: 1.0\ndocument: {id: order, title: How an order is paid, language: en}\nmodel:\n  entities: []\nviews:\n  - {id: flow, kind: mermaid, source: diagrams/flow.mmd}\nstories:\n  - id: main\n    scenes:\n      - {id: first, view: flow, actions: []}\n";
        let files = std::collections::BTreeMap::from([(
            "diagrams/flow.mmd".to_owned(),
            b"flowchart LR\n  shop --> bank\n".to_vec(),
        )]);
        lcl_package::write(document, &files, "lonely-chart 0.0.0").unwrap()
    }

    fn import_folder(name: &str) -> PathBuf {
        let folder = std::env::temp_dir().join(format!(
            "lonely-chart-api-import-{name}-{}",
            std::process::id()
        ));
        let _ = std::fs::remove_dir_all(&folder);
        std::fs::create_dir_all(&folder).unwrap();
        folder
    }

    #[test]
    fn a_bundle_comes_in_as_a_new_folder_with_its_report() {
        let folder = import_folder("story");
        let session = Session::new(folder.clone(), String::new(), 4747);
        let bundle = story_bundle();
        let reply = import(
            &session,
            &importing("/t/api/bundles/?name=Order%20paid.lcpkg", &bundle),
        );
        assert_eq!(reply.status, 201);
        let report = answered(&reply);
        assert_eq!(report["folder"], "order-paid");
        assert_eq!(report["path"], "order-paid/document.lcl");
        assert_eq!(
            report["files"],
            serde_json::json!(["diagrams/flow.mmd", "document.lcl"])
        );
        assert_eq!(report["title"], "How an order is paid");
        assert_eq!(report["errors"], 0);
        assert_eq!(report["warnings"], serde_json::json!([]));
        assert_eq!(report["writtenBy"], "lonely-chart 0.0.0");
        assert!(folder.join("order-paid/diagrams/flow.mmd").is_file());
        // The same bundle again goes into a folder of its own: nothing is written over.
        let again = import(
            &session,
            &importing("/t/api/bundles/?name=Order%20paid.lcpkg", &bundle),
        );
        assert_eq!(answered(&again)["folder"], "order-paid-2");
        // The list gives both documents.
        assert_eq!(listed(&session)["total"], 2);
        std::fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_bundle_of_xml_comes_in_under_the_name_of_its_spelling() {
        let folder = import_folder("xml");
        let session = Session::new(folder.clone(), String::new(), 4747);
        let document = format!(
            "<lcl xmlns=\"{}\" version=\"1.0\"><document id=\"order\" title=\"How an order is paid\"/></lcl>\n",
            lcl::xml::NAMESPACE
        );
        let bundle = lcl_package::write(
            &document,
            &std::collections::BTreeMap::new(),
            "lonely-chart 0.0.0",
        )
        .unwrap();
        let reply = import(
            &session,
            &importing("/t/api/bundles/?name=order.lcpkg", &bundle),
        );
        assert_eq!(reply.status, 201);
        let report = answered(&reply);
        assert_eq!(report["path"], "order/document.lcl.xml");
        assert_eq!(report["files"], serde_json::json!(["document.lcl.xml"]));
        assert_eq!(report["title"], "How an order is paid");
        assert_eq!(
            std::fs::read_to_string(folder.join("order/document.lcl.xml")).unwrap(),
            document
        );
        std::fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn a_refused_bundle_writes_nothing_and_says_why() {
        let folder = import_folder("refused");
        let session = Session::new(folder.clone(), String::new(), 4747);
        let mut broken = story_bundle();
        let last = broken.len() - 30;
        broken[last] ^= 1;
        let reply = import(
            &session,
            &importing("/t/api/bundles/?name=broken.lcpkg", &broken),
        );
        assert_eq!(reply.status, 422);
        let refusals = answered(&reply)["refusals"].clone();
        assert!(refusals[0]["code"].as_str().unwrap().starts_with("LCL-R0"));
        assert_eq!(refusals[0]["severity"], "error");
        // A library's bundle goes into a story's folder, not the home page's.
        let library = lcl_package::write_library(
            "acme/billing",
            "lcl: 1.0\nlibrary: {name: acme/billing, version: 1.0.0}\n",
            "lonely-chart 0.0.0",
        );
        if let Ok(library) = library {
            let reply = import(
                &session,
                &importing("/t/api/bundles/?name=billing.lcpkg", &library),
            );
            assert_eq!(reply.status, 422);
            assert!(
                answered(&reply)["refusals"][0]["message"]
                    .as_str()
                    .unwrap()
                    .contains("the library acme/billing")
            );
        }
        assert_eq!(std::fs::read_dir(&folder).unwrap().count(), 0);
        std::fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn an_import_from_elsewhere_or_into_no_folder_is_refused() {
        let folder = import_folder("defenses");
        let session = Session::new(folder.clone(), String::new(), 4747);
        let bundle = story_bundle();
        let good = importing("/t/api/bundles/?name=order.lcpkg", &bundle);
        let status = |request: Request| import(&session, &request).status;
        assert_eq!(
            status(Request {
                marker: None,
                ..good
            }),
            403
        );
        assert_eq!(
            status(Request {
                origin: Some("https://example.com"),
                ..good
            }),
            403
        );
        assert_eq!(
            status(Request {
                content_type: Some("text/plain"),
                ..good
            }),
            403
        );
        assert_eq!(
            status(Request {
                method: "PUT",
                ..good
            }),
            405
        );
        assert_eq!(
            status(Request {
                body: Body::TooLarge,
                ..good
            }),
            413
        );
        assert_eq!(std::fs::read_dir(&folder).unwrap().count(), 0);
        // serve given one file has no folder to write into.
        let file = folder.join("one.lcl");
        std::fs::write(&file, "lcl: 1.0\n").unwrap();
        let single = Session::new(file, String::new(), 4747);
        assert_eq!(import(&single, &good).status, 409);
        std::fs::remove_dir_all(&folder).unwrap();
    }

    #[test]
    fn the_folder_is_named_after_the_file_in_plain_letters() {
        assert_eq!(
            folder_name("/t/api/bundles/?name=Payments.lcpkg"),
            "payments"
        );
        assert_eq!(
            folder_name("/t/api/bundles/?name=..%2F..%2Fetc.lcpkg"),
            "etc"
        );
        assert_eq!(
            folder_name("/t/api/bundles/?name=C%3A%5Cstories%5CL%C3%A1.lcpkg"),
            "l"
        );
        assert_eq!(
            folder_name("/t/api/bundles/?name=%F0%9F%8D%B5.lcpkg"),
            "story"
        );
        assert_eq!(folder_name("/t/api/bundles/"), "story");
        assert_eq!(
            folder_name(&format!("/t/api/bundles/?name={}.lcpkg", "a".repeat(90))).len(),
            60
        );
    }
}
