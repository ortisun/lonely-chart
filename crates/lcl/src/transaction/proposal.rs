//! A proposal: a transaction an agent writes for a document, which only a person accepts
//! (design 29, Decision 7; decision record 49).
//!
//! An agent never changes an author's document. It writes a proposal into the folder
//! `proposals/` of the project: the operations of a [`Transaction`](super::Transaction), the
//! digest of the document they were written against, the digest of the document they give,
//! and one sentence that says what they do. A person reads its difference and accepts it
//! with `lonely-chart apply`, which refuses a proposal whose document changed since: the
//! operations name things by path, and a path may mean something else in a changed document.
//!
//! The digests are the SHA-256 of the bytes, in lowercase hexadecimal, so that a proposal
//! written on one machine is checked on another. This crate holds the form and reads it; the
//! command line computes the digests.
//!
//! ```
//! use lcl::transaction::{Operation, Value};
//! use lcl::transaction::proposal::{Proposal, VERSION};
//!
//! let text = r#"{
//!   "version": 1,
//!   "document": "stories/payment.lcl.xml",
//!   "digest": "2c26b46b68ffc68ff99b453c1d30413413422d706483bfa0f98a5e886266e7ae",
//!   "result": "fcde2b2edba56bf408601fb721fe9b5c338d10ee429ea04fae5511b68fbf8fb9",
//!   "summary": "Name the story for the people who pay.",
//!   "operations": [{"op": "set", "path": "document/title", "value": {"text": "How a payment is made"}}]
//! }"#;
//! let proposal = Proposal::read(text)?;
//! assert_eq!(proposal.version, VERSION);
//! assert_eq!(proposal.operations, vec![Operation::set("document/title", Value::text("How a payment is made"))]);
//! # Ok::<(), String>(())
//! ```

use super::{Operation, Transaction};

/// The version of the form of a proposal that this crate writes and reads.
pub const VERSION: u32 = 1;

/// The most characters of the sentence that says what a proposal does.
pub const MOST_SUMMARY: usize = 500;

/// The folder of a project that holds its proposals, beside its documents.
pub const FOLDER: &str = "proposals";

/// A transaction proposed for a document, with what a person needs to accept it safely.
///
/// Unknown keys are refused, as in a document, so that nothing a proposal says is silently
/// ignored.
#[derive(
    Clone, Debug, PartialEq, Eq, serde::Serialize, serde::Deserialize, schemars::JsonSchema,
)]
#[serde(deny_unknown_fields)]
pub struct Proposal {
    /// The version of this form, [`VERSION`].
    pub version: u32,
    /// The document the operations change, from the folder that holds `proposals/`, with `/`.
    pub document: String,
    /// The SHA-256 of the document's bytes that the operations were written against, in
    /// lowercase hexadecimal. A document whose bytes differ is not changed.
    pub digest: String,
    /// The SHA-256 of the document's bytes after the operations, in lowercase hexadecimal.
    pub result: String,
    /// What the change does, in the agent's words: one sentence, at most [`MOST_SUMMARY`]
    /// characters, with no control character.
    pub summary: String,
    /// The operations, applied in order, whole or not at all.
    pub operations: Vec<Operation>,
}

impl Proposal {
    /// Read a proposal from its JSON, and check its version, its digests and its summary.
    ///
    /// # Errors
    ///
    /// A sentence for a person when the text is not a proposal of [`VERSION`], when a digest
    /// is not 64 lowercase hexadecimal digits, when the summary is too long or holds a
    /// control character, or when the document's path leaves its folder.
    pub fn read(text: &str) -> Result<Self, String> {
        let proposal: Self = serde_json::from_str(text)
            .map_err(|error| format!("It is not a proposal: {error}."))?;
        if proposal.version != VERSION {
            return Err(format!(
                "It is a proposal of version {}, and this version of lonely-chart reads version {VERSION}.",
                proposal.version
            ));
        }
        for (name, digest) in [("digest", &proposal.digest), ("result", &proposal.result)] {
            if !is_digest(digest) {
                return Err(format!(
                    "Its `{name}` is not a SHA-256 written as 64 lowercase hexadecimal digits."
                ));
            }
        }
        if let Some(problem) = summary_problem(&proposal.summary) {
            return Err(format!("Its `summary` {problem}."));
        }
        if !is_relative_path(&proposal.document) {
            return Err(format!(
                "Its `document`, `{}`, is not a path from the folder that holds `{FOLDER}/`: it must be written with `/`, with no `..`, and not start at `/`.",
                proposal.document
            ));
        }
        Ok(proposal)
    }

    /// The proposal as JSON, its keys in the order of the form, ending with a new line.
    ///
    /// # Panics
    ///
    /// Never: a proposal is plain data.
    #[must_use]
    pub fn to_json(&self) -> String {
        let mut json = serde_json::to_string_pretty(self).expect("a proposal is plain JSON");
        json.push('\n');
        json
    }

    /// The operations as a [`Transaction`] to apply.
    #[must_use]
    pub fn transaction(&self) -> Transaction {
        Transaction::new(self.operations.clone())
    }
}

/// Why a summary cannot go in a proposal, or `None` when it can.
///
/// ```
/// use lcl::transaction::proposal::summary_problem;
/// assert_eq!(summary_problem("Name the story."), None);
/// assert!(summary_problem("Erase\u{1b}[2Kthe line").is_some());
/// ```
#[must_use]
pub fn summary_problem(summary: &str) -> Option<String> {
    let count = summary.chars().count();
    if count > MOST_SUMMARY {
        return Some(format!(
            "has {count} characters, more than {MOST_SUMMARY}: say what the change does in one sentence"
        ));
    }
    summary
        .chars()
        .any(char::is_control)
        .then(|| "holds a control character, which could hide or rewrite what a terminal shows; write it on one line of plain text".to_owned())
}

/// Whether `text` is a SHA-256 in lowercase hexadecimal.
fn is_digest(text: &str) -> bool {
    text.len() == 64
        && text
            .bytes()
            .all(|byte| byte.is_ascii_digit() || (b'a'..=b'f').contains(&byte))
}

/// Whether `path` is a relative path with `/` that stays in its folder.
fn is_relative_path(path: &str) -> bool {
    !path.is_empty()
        && !path.starts_with('/')
        && !path.contains('\\')
        && !path.contains(':')
        && path
            .split('/')
            .all(|part| !part.is_empty() && part != "." && part != "..")
}

/// The JSON Schema of a proposal, kept in `packages/contracts/proposal.schema.json`, from
/// which the TypeScript type of the studio is generated.
///
/// # Panics
///
/// Never: a generated schema is plain JSON.
///
/// ```
/// let schema = lcl::transaction::proposal::schema();
/// assert!(schema.contains("\"title\": \"Proposal\""));
/// ```
#[must_use]
pub fn schema() -> String {
    let schema = schemars::schema_for!(Proposal);
    let mut json = serde_json::to_string_pretty(&schema).expect("a schema is plain JSON");
    json.push('\n');
    json
}

#[cfg(test)]
mod tests {
    use super::*;

    fn proposal() -> Proposal {
        Proposal {
            version: VERSION,
            document: "story.lcl.xml".into(),
            digest: "a".repeat(64),
            result: "b".repeat(64),
            summary: "Rename the story.".into(),
            operations: Vec::new(),
        }
    }

    #[test]
    fn a_proposal_reads_back_what_it_wrote() {
        let written = proposal();
        assert_eq!(Proposal::read(&written.to_json()), Ok(written));
    }

    #[test]
    fn a_proposal_out_of_form_is_refused_with_its_reason() {
        type Change = fn(&mut Proposal);
        let cases: [(&str, Change); 6] = [
            ("version 2", |p| p.version = 2),
            ("`digest`", |p| p.digest = "A".repeat(64)),
            ("`result`", |p| p.result = "b".repeat(63)),
            ("control character", |p| p.summary = "a\u{7}b".into()),
            ("more than 500", |p| p.summary = "a".repeat(501)),
            ("not a path", |p| p.document = "../outside.lcl.xml".into()),
        ];
        for (expected, change) in cases {
            let mut wrong = proposal();
            change(&mut wrong);
            let refusal = Proposal::read(&wrong.to_json()).expect_err(expected);
            assert!(refusal.contains(expected), "{expected}: {refusal}");
        }
        for document in ["/etc/passwd", "a//b.lcl", "a/./b.lcl", "C:\\x.lcl", ""] {
            let mut wrong = proposal();
            wrong.document = document.into();
            assert!(Proposal::read(&wrong.to_json()).is_err(), "{document}");
        }
        let unknown = proposal()
            .to_json()
            .replacen('{', "{\n  \"accepted\": true,", 1);
        assert!(Proposal::read(&unknown).is_err());
    }
}
