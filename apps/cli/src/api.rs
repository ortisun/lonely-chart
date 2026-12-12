//! The one way `serve` writes: the documents of its folder, read and saved by the studio
//! ([design 10](https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/designs/10-the-studio.md),
//! decision 7 and contract 3).
//!
//! `GET /<token>/api/documents/<path>` gives `{"path", "text", "digest", "version", "files",
//! "texts"}`, `files` being the files of the document's folder that it may name and `texts`
//! the texts of the files it reads, such as the Mermaid file of a view, or 304 when
//! `If-None-Match` names the version the document and those files have. `PUT` with `{"text"}` writes the file by a
//! new file and a rename, when `If-Match` names the digest it has, or makes a new document of
//! the folder with `If-None-Match: *`. Each defense refuses with its own status and a message:
//! 403 without the studio's header, from another origin or with a body that is not JSON; 404
//! for a path that is not a document of the folder or a new `.lcl` name inside it, a link
//! included; 412 for a stale digest; 413 past 8 MiB.

use std::collections::BTreeMap;
use std::path::PathBuf;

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
    /// A new `.lcl` file inside the folder, in a folder that exists and is no link.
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
        "GET" | "HEAD" => read(session, request, wanted),
        "PUT" => write(session, request, wanted),
        _ => text(405, "The documents are read with GET and written with PUT."),
    }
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

/// The folder of a document, remembering the texts the compiler reads from it.
struct Reading {
    folder: lcl::resolution::Folder,
    read: std::cell::RefCell<BTreeMap<String, String>>,
}

impl lcl::resolution::Package for Reading {
    fn contains(&self, path: &str) -> bool {
        self.folder.contains(path)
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
    let reading = Reading {
        folder: lcl::resolution::Folder(folder.to_path_buf()),
        read: std::cell::RefCell::default(),
    };
    let _ = lcl::compile_in(source, &reading);
    reading.read.into_inner()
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
    if let Err(error) = crate::replace_file(&file, new_text.as_bytes()) {
        return text(500, &format!("The document could not be written: {error}."));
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
/// and never joined to it, or a new `.lcl` name inside it whose folders exist, are no links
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
    let document = std::path::Path::new(last)
        .extension()
        .is_some_and(|extension| extension == "lcl");
    if !named || !document || last.len() <= ".lcl".len() {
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

    #[test]
    fn a_new_name_is_a_plain_lcl_file_inside_the_folder() {
        let folder =
            std::env::temp_dir().join(format!("lonely-chart-api-target-{}", std::process::id()));
        std::fs::create_dir_all(folder.join("stories")).unwrap();
        let session = Session {
            path: folder.clone(),
            token: String::new(),
            port: 4747,
        };
        assert!(matches!(target(&session, "new.lcl"), Some(Target::New(_))));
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
            "/new.lcl",
            "stories//new.lcl",
            "a\\b.lcl",
        ] {
            assert!(target(&session, refused).is_none(), "{refused}");
        }
    }
}
