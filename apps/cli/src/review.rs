//! The proposals of a document, read and accepted by the studio through `serve` (design 29,
//! Decision 7; decision record 49).
//!
//! An agent writes a proposal into `proposals/` of the folder through `lonely-chart mcp`; the
//! studio shows it beside the document it changes and offers **Accept**, which writes it by
//! the same rule as `lonely-chart apply`: never when the document changed since.
//!
//! `GET /<token>/api/proposals/<path>` gives `{"document", "proposals"}`, each proposal
//! `{"name", "summary", "operations", "state", "diff", "message", "modified"}`, the most
//! recently written first. Its `state` is `ready`, with the difference it makes; `changed`,
//! when the document is no longer the one it was written against; `applied`, when the document
//! is already what it gives; or `refused`, when its operations do not apply or its name is not
//! the one its content gives, with the sentence that says why.
//!
//! `POST /<token>/api/proposals/<path>` with `{"name"}` accepts one: 200 with `{"document",
//! "digest", "message"}`, the digest being the one a save of the studio names next; 409 when
//! the document changed since; 422 when the proposal cannot be applied, names another
//! document, or its name is not the one its content gives; 404 for a document or a proposal
//! the folder does not hold, a link included; and the refusals of a write of the documents, 403
//! without the studio's header, from another origin or with a body that is not JSON.

use std::path::{Path, PathBuf};
use std::time::SystemTime;

use lcl::transaction::proposal::{self, Proposal};

use crate::proposal::{Unapplied, applied, checked, path_of, read, unified};
use crate::serve::{Body, Reply, Request, Session, base, documents, not_found, text};

/// The most proposals the list reads, by name, when `proposals/` holds more.
pub const LIST_LIMIT: usize = 200;

/// The answer to a request of the proposals of the document `wanted`, its path from the
/// folder, decoded.
pub fn answer(session: &Session, request: &Request, wanted: &str) -> Reply {
    if request.marker != Some("1") {
        return text(
            403,
            "A request of the proposals needs the header X-Lonely-Chart: 1, which the studio sends.",
        );
    }
    let Some(file) = documents(session)
        .into_iter()
        .find(|(relative, _)| relative == wanted)
        .map(|(_, file)| file)
    else {
        return not_found();
    };
    let folder = base(&session.path).join(proposal::FOLDER);
    match request.method {
        "GET" | "HEAD" => list(&folder, wanted, &file),
        "POST" => accept(session, request, &folder, wanted, &file),
        _ => text(
            405,
            "The proposals are read with GET and accepted with POST.",
        ),
    }
}

/// The proposal files of `folder`, by name, at most [`LIST_LIMIT`]: regular files whose name
/// ends with `.json`, never a link.
fn files_of(folder: &Path) -> Vec<(String, PathBuf)> {
    if std::fs::symlink_metadata(folder).map_or(true, |metadata| !metadata.is_dir()) {
        return Vec::new();
    }
    let mut files: Vec<(String, PathBuf)> = std::fs::read_dir(folder)
        .map(|entries| {
            entries
                .filter_map(Result::ok)
                .filter(|entry| entry.file_type().is_ok_and(|kind| kind.is_file()))
                .filter_map(|entry| {
                    let name = entry.file_name().into_string().ok()?;
                    (plain(&name)).then(|| (name, entry.path()))
                })
                .collect()
        })
        .unwrap_or_default();
    files.sort();
    files.truncate(LIST_LIMIT);
    files
}

/// Whether `name` can be the name of a proposal file: one part, not hidden, ending in `.json`.
fn plain(name: &str) -> bool {
    name.len() <= 255
        && Path::new(name)
            .extension()
            .is_some_and(|extension| extension == "json")
        && !name.starts_with('.')
        && !name.contains(['/', '\\', ':'])
        && !name.chars().any(char::is_control)
}

/// The sentence when the name of a proposal is not the one its content gives: the file was
/// renamed or changed after the agent wrote it.
fn renamed(name: &str) -> String {
    format!(
        "`{name}` does not have the name its content gives, so it may not be what the agent proposed. Nothing was written. Ask the agent to propose it again."
    )
}

/// The list of the proposals of `wanted`.
fn list(folder: &Path, wanted: &str, file: &Path) -> Reply {
    let before = crate::discover::read_text(file);
    let mut rows: Vec<(Option<SystemTime>, serde_json::Value)> = Vec::new();
    for (name, path) in files_of(folder) {
        let Ok(proposal) = read(&path) else { continue };
        if proposal.document != wanted {
            continue;
        }
        let modified = std::fs::metadata(&path)
            .and_then(|metadata| metadata.modified())
            .ok();
        let (state, diff, message) = match &before {
            Err(why) => (
                "refused",
                None,
                Some(format!("`{wanted}` cannot be read: {why}.")),
            ),
            Ok(_) if path_of(&proposal) != format!("{}/{name}", proposal::FOLDER) => {
                ("refused", None, Some(renamed(&name)))
            }
            Ok(before) => state_of(&proposal, before, wanted),
        };
        rows.push((
            modified,
            serde_json::json!({
                "name": name,
                "summary": proposal.summary,
                "operations": proposal.operations.len(),
                "state": state,
                "diff": diff,
                "message": message,
                "modified": modified
                    .and_then(|at| at.duration_since(SystemTime::UNIX_EPOCH).ok())
                    .map(|since| u64::try_from(since.as_millis()).unwrap_or(u64::MAX)),
            }),
        ));
    }
    rows.sort_by(|one, other| {
        other
            .0
            .cmp(&one.0)
            .then_with(|| one.1["name"].as_str().cmp(&other.1["name"].as_str()))
    });
    crate::api::json(
        200,
        &serde_json::json!({
            "document": wanted,
            "proposals": rows.into_iter().map(|(_, row)| row).collect::<Vec<_>>(),
        }),
    )
}

/// The state of `proposal` over the text `before` of its document, with the difference it
/// makes when it is ready and the sentence that says why when it is not.
fn state_of(
    proposal: &Proposal,
    before: &str,
    wanted: &str,
) -> (&'static str, Option<String>, Option<String>) {
    match applied(proposal, before, wanted) {
        Ok(after) => ("ready", Some(unified(before, &after, wanted)), None),
        Err(Unapplied::Changed(_)) if lcl_package::sha256(before.as_bytes()) == proposal.result => {
            ("applied", None, None)
        }
        Err(Unapplied::Changed(message)) => ("changed", None, Some(message)),
        Err(Unapplied::Refused(message)) => ("refused", None, Some(message)),
    }
}

/// Accept the proposal the body names, by the rule of `lonely-chart apply`.
fn accept(session: &Session, request: &Request, folder: &Path, wanted: &str, file: &Path) -> Reply {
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
            "An acceptance sends the name of the proposal as JSON, with Content-Type: application/json.",
        );
    }
    let Body::Bytes(body) = request.body else {
        return text(
            413,
            "An acceptance names one proposal, in far less than 8 MiB.",
        );
    };
    let name = match serde_json::from_slice::<serde_json::Value>(body) {
        Ok(serde_json::Value::Object(object)) if object.len() == 1 => match object.get("name") {
            Some(serde_json::Value::String(name)) => name.clone(),
            _ => {
                return text(
                    403,
                    "An acceptance sends {\"name\": \"<file of proposals/>\"}.",
                );
            }
        },
        _ => {
            return text(
                403,
                "An acceptance sends {\"name\": \"<file of proposals/>\"}.",
            );
        }
    };
    if !plain(&name) {
        return not_found();
    }
    let path = folder.join(&name);
    let inside = std::fs::canonicalize(&path)
        .ok()
        .zip(std::fs::canonicalize(base(&session.path)).ok());
    if !std::fs::symlink_metadata(&path).is_ok_and(|metadata| metadata.is_file())
        || !inside.is_some_and(|(path, root)| path.starts_with(root))
    {
        return not_found();
    }
    let proposal = match read(&path) {
        Ok(proposal) => proposal,
        Err(why) => return text(422, &why),
    };
    if proposal.document != wanted {
        return text(
            422,
            &format!(
                "`{name}` is a proposal for `{}`, not for `{wanted}`. Nothing was written.",
                proposal.document
            ),
        );
    }
    if path_of(&proposal) != format!("{}/{name}", proposal::FOLDER) {
        return text(422, &renamed(&name));
    }
    let before = match crate::discover::read_text(file) {
        Ok(before) => before,
        Err(why) => return text(500, &format!("`{wanted}` cannot be read: {why}.")),
    };
    let after = match applied(&proposal, &before, wanted) {
        Ok(after) => after,
        Err(Unapplied::Changed(message)) => return text(409, &message),
        Err(Unapplied::Refused(message)) => return text(422, &message),
    };
    if let Err(error) = crate::replace_file(file, after.as_bytes()) {
        return text(500, &format!("`{wanted}` cannot be written: {error}."));
    }
    crate::api::json(
        200,
        &serde_json::json!({
            "document": wanted,
            "digest": crate::api::digest(after.as_bytes()),
            "message": format!("Applied the proposal to `{wanted}`. {}", checked(file, &after, wanted)),
        }),
    )
}

#[cfg(test)]
mod tests {
    use super::*;

    const TOKEN: &str = "0123456789abcdef0123456789abcdef";
    const ORIGIN: Option<&str> = Some("http://127.0.0.1:4747");
    const DOCUMENT: &str = "lcl: 1.0\ndocument:\n  id: tea\n  title: Tea\nmodel:\n  entities:\n    - id: kettle\n      title: Kettle\n";

    /// A folder of its own with `document.lcl` and a proposal that renames the kettle, written
    /// as `propose` writes it.
    fn folder(name: &str) -> (PathBuf, String) {
        let folder = std::env::temp_dir().join(format!("lc-review-{name}-{}", std::process::id()));
        let _ = std::fs::remove_dir_all(&folder);
        std::fs::create_dir_all(folder.join(proposal::FOLDER)).unwrap();
        std::fs::write(folder.join("document.lcl"), DOCUMENT).unwrap();
        let proposed = crate::proposal::propose(
            &folder.join("document.lcl"),
            "document.lcl",
            serde_json::json!([{ "op": "set", "path": "model/entities/kettle/title", "value": { "text": "Electric kettle" } }]),
            "Name the kind of kettle.",
        )
        .unwrap();
        let path = path_of(&proposed.proposal);
        std::fs::write(folder.join(&path), proposed.proposal.to_json()).unwrap();
        let name = path.rsplit('/').next().unwrap().to_owned();
        (folder, name)
    }

    fn session(folder: &Path) -> Session {
        Session::new(folder.to_path_buf(), TOKEN.to_owned(), 4747)
    }

    fn request<'a>(method: &'a str, body: &'a [u8]) -> Request<'a> {
        Request {
            method,
            url: "",
            host: Some("127.0.0.1:4747"),
            origin: ORIGIN,
            marker: Some("1"),
            content_type: Some("application/json"),
            if_match: None,
            if_none_match: None,
            body: Body::Bytes(body),
        }
    }

    fn listed(folder: &Path) -> serde_json::Value {
        let reply = answer(&session(folder), &request("GET", b""), "document.lcl");
        assert_eq!(reply.status, 200);
        serde_json::from_slice(&reply.body).unwrap()
    }

    #[test]
    fn a_ready_proposal_is_listed_with_its_difference_and_accepted_once() {
        let (folder, name) = folder("ready");
        let list = listed(&folder);
        assert_eq!(list["proposals"][0]["name"], name.as_str());
        assert_eq!(list["proposals"][0]["state"], "ready");
        assert_eq!(list["proposals"][0]["summary"], "Name the kind of kettle.");
        assert_eq!(list["proposals"][0]["operations"], 1);
        let diff = list["proposals"][0]["diff"].as_str().unwrap();
        assert!(
            diff.contains("-      title: Kettle\n+      title: Electric kettle\n"),
            "{diff}"
        );

        let body = serde_json::json!({ "name": name }).to_string();
        let reply = answer(
            &session(&folder),
            &request("POST", body.as_bytes()),
            "document.lcl",
        );
        assert_eq!(
            reply.status,
            200,
            "{}",
            String::from_utf8_lossy(&reply.body)
        );
        let accepted: serde_json::Value = serde_json::from_slice(&reply.body).unwrap();
        let written = std::fs::read_to_string(folder.join("document.lcl")).unwrap();
        assert!(written.contains("title: Electric kettle"));
        assert_eq!(
            accepted["digest"],
            crate::api::digest(written.as_bytes()).as_str()
        );
        assert_eq!(
            accepted["message"],
            "Applied the proposal to `document.lcl`. Checked 1 file: no problems."
        );
        assert_eq!(listed(&folder)["proposals"][0]["state"], "applied");

        let again = answer(
            &session(&folder),
            &request("POST", body.as_bytes()),
            "document.lcl",
        );
        assert_eq!(again.status, 409);
        assert!(
            String::from_utf8_lossy(&again.body).contains("changed since the proposal was written")
        );
    }

    #[test]
    fn a_proposal_that_holds_a_secret_is_listed_as_refused_and_never_accepted() {
        let (folder, _) = folder("secret");
        let held = Proposal {
            version: proposal::VERSION,
            document: "document.lcl".to_owned(),
            digest: lcl_package::sha256(DOCUMENT.as_bytes()),
            result: lcl_package::sha256(DOCUMENT.as_bytes()),
            summary: "Name the kind of kettle.".to_owned(),
            operations: serde_json::from_value(serde_json::json!([{ "op": "set", "path": "model/entities/kettle/title", "value": { "text": "lccanary_7f3a9c2e5b8d1f4a6c0e9b2d7a5f3c1e" } }])).unwrap(),
        };
        let path = path_of(&held);
        std::fs::write(folder.join(&path), held.to_json()).unwrap();
        let name = path.rsplit('/').next().unwrap().to_owned();
        let list = listed(&folder);
        let row = list["proposals"]
            .as_array()
            .unwrap()
            .iter()
            .find(|row| row["name"] == name.as_str())
            .unwrap();
        assert_eq!(row["state"], "refused");
        assert!(
            row["diff"].is_null(),
            "the difference would show the secret"
        );
        let message = row["message"].as_str().unwrap();
        assert!(
            message
                .starts_with("The proposal holds, in operation 1, text that looks like the canary"),
            "{message}"
        );
        assert!(!list.to_string().contains("lccanary_"));

        let body = serde_json::json!({ "name": name }).to_string();
        let reply = answer(
            &session(&folder),
            &request("POST", body.as_bytes()),
            "document.lcl",
        );
        assert_eq!(reply.status, 422);
        assert_eq!(
            std::fs::read_to_string(folder.join("document.lcl")).unwrap(),
            DOCUMENT
        );
    }

    #[test]
    fn a_proposal_whose_document_changed_is_listed_with_why_and_refused() {
        let (folder, name) = folder("changed");
        std::fs::write(
            folder.join("document.lcl"),
            DOCUMENT.replace("Tea", "Green tea"),
        )
        .unwrap();
        let list = listed(&folder);
        assert_eq!(list["proposals"][0]["state"], "changed");
        assert!(list["proposals"][0]["diff"].is_null());
        assert!(
            list["proposals"][0]["message"]
                .as_str()
                .unwrap()
                .contains("Ask the agent for a new proposal")
        );
        let body = serde_json::json!({ "name": name }).to_string();
        assert_eq!(
            answer(
                &session(&folder),
                &request("POST", body.as_bytes()),
                "document.lcl"
            )
            .status,
            409
        );
        assert!(
            std::fs::read_to_string(folder.join("document.lcl"))
                .unwrap()
                .contains("Green tea")
        );
    }

    #[test]
    fn a_renamed_or_changed_proposal_file_is_refused_and_nothing_is_written() {
        let (folder, name) = folder("renamed");
        std::fs::rename(
            folder.join("proposals").join(&name),
            folder.join("proposals/document-000000000000.json"),
        )
        .unwrap();
        assert_eq!(listed(&folder)["proposals"][0]["state"], "refused");
        let body = br#"{"name": "document-000000000000.json"}"#;
        let reply = answer(&session(&folder), &request("POST", body), "document.lcl");
        assert_eq!(reply.status, 422);
        assert!(
            String::from_utf8_lossy(&reply.body)
                .contains("does not have the name its content gives")
        );
        assert_eq!(
            std::fs::read_to_string(folder.join("document.lcl")).unwrap(),
            DOCUMENT
        );
    }

    #[test]
    fn an_acceptance_is_refused_without_the_studio_or_outside_the_folder() {
        let (folder, name) = folder("refusals");
        let body = serde_json::json!({ "name": name }).to_string();
        let post = request("POST", body.as_bytes());
        let cases: [(Request, &str, u16); 6] = [
            (
                Request {
                    marker: None,
                    ..post
                },
                "document.lcl",
                403,
            ),
            (
                Request {
                    origin: Some("http://example.com"),
                    ..post
                },
                "document.lcl",
                403,
            ),
            (
                Request {
                    content_type: Some("text/plain"),
                    ..post
                },
                "document.lcl",
                403,
            ),
            (
                request("POST", br#"{"name": "../document.lcl"}"#),
                "document.lcl",
                404,
            ),
            (
                request("POST", br#"{"name": "absent.json"}"#),
                "document.lcl",
                404,
            ),
            (post, "other.lcl", 404),
        ];
        for (request, document, status) in cases {
            assert_eq!(
                answer(&session(&folder), &request, document).status,
                status,
                "{document} {request:?}"
            );
        }
        assert_eq!(
            answer(&session(&folder), &request("PUT", b""), "document.lcl").status,
            405
        );
        assert_eq!(
            std::fs::read_to_string(folder.join("document.lcl")).unwrap(),
            DOCUMENT
        );
    }

    #[cfg(unix)]
    #[test]
    fn a_proposal_reached_by_a_link_is_neither_listed_nor_accepted() {
        let (folder, name) = folder("link");
        let elsewhere = folder.with_file_name("review-link-elsewhere.json");
        std::fs::rename(folder.join("proposals").join(&name), &elsewhere).unwrap();
        std::os::unix::fs::symlink(&elsewhere, folder.join("proposals").join(&name)).unwrap();
        assert_eq!(listed(&folder)["proposals"].as_array().unwrap().len(), 0);
        let body = serde_json::json!({ "name": name }).to_string();
        assert_eq!(
            answer(
                &session(&folder),
                &request("POST", body.as_bytes()),
                "document.lcl"
            )
            .status,
            404
        );
    }
}
