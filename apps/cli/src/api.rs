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

fn json(status: u16, value: &serde_json::Value) -> Reply {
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
}
