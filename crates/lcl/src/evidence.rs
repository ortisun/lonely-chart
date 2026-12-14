//! The rules of evidence: what a record may point at, how its places are written, and which
//! classes of claim fit which kind ([decision record 32]).
//!
//! The compiler checks the form of evidence and never opens a repository: whether a pointer
//! still holds is the work of the commands that read the repository.
//!
//! ```
//! use lcl::evidence::{fits, path_problem, revision_problem};
//!
//! assert!(fits("source", "source-backed"));
//! assert!(!fits("interface", "source-backed"), "a description written by hand states intent");
//! assert_eq!(path_problem("src/payments.ts"), None);
//! assert_eq!(path_problem("../secrets").as_deref(), Some("has a `.` or `..` part"));
//! assert!(revision_problem("main").is_some(), "a branch moves");
//! ```
//!
//! [decision record 32]: https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/decisions/0032-a-story-cites-its-evidence-in-the-document.md

use crate::mermaid::label::hidden;

/// The methods an operation may name: those of `OpenAPI` 3.1.
pub const METHODS: &[&str] = &[
    "GET", "PUT", "POST", "DELETE", "OPTIONS", "HEAD", "PATCH", "TRACE",
];

/// The classes of claim a kind of evidence takes. An interface description is written by
/// hand and states intent, so it is never `source-backed`; `test-backed` means a test asserts
/// the claim and passed in a recorded run, so only a test gives it; `observed` means the
/// running application was seen doing it, so only a capture gives it.
#[must_use]
pub fn classes(kind: &str) -> &'static [&'static str] {
    match kind {
        "source" => &["source-backed", "documented", "inferred", "unverified"],
        "interface" | "document" => &["documented", "inferred", "unverified"],
        "test" => &["test-backed", "inferred", "unverified"],
        "capture" => &["observed", "inferred", "unverified"],
        _ => &[],
    }
}

/// True when a class of claim fits a kind of evidence.
#[must_use]
pub fn fits(kind: &str, claim: &str) -> bool {
    classes(kind).contains(&claim)
}

/// What is wrong with a path inside a repository, as the end of a sentence about it, or
/// `None` when it is written plainly: relative, parts between `/`, none empty, `.` or `..`,
/// no `\`, no `:` in the first part, and no character that hides or reorders text. Spaces and
/// characters outside ASCII are kept as written.
#[must_use]
pub fn path_problem(path: &str) -> Option<&'static str> {
    if path.is_empty() {
        return Some("is empty");
    }
    if path.chars().any(hidden) {
        return Some("has a control character or a character that hides or reorders text");
    }
    if path.contains('\\') {
        return Some("has a `\\`; the parts of a path are joined by `/`");
    }
    if path.starts_with('/') {
        return Some("starts with `/`; it is relative to the root of the repository");
    }
    if path.ends_with('/') {
        return Some("ends with `/`");
    }
    let mut parts = path.split('/');
    if parts
        .clone()
        .next()
        .is_some_and(|first| first.contains(':'))
    {
        return Some("starts with a drive or a scheme, such as `C:`");
    }
    if parts.clone().any(str::is_empty) {
        return Some("has an empty part, between two `/`");
    }
    if parts.any(|part| part == "." || part == "..") {
        return Some("has a `.` or `..` part");
    }
    None
}

/// The path written plainly, when the only problem is the separator or a `/` at an end.
#[must_use]
pub fn path_fix(path: &str) -> Option<String> {
    let fixed = path.replace('\\', "/");
    let fixed = fixed.trim_matches('/');
    (fixed != path && path_problem(fixed).is_none()).then(|| fixed.to_owned())
}

/// What is wrong with a revision, or `None` for the full hash of a commit: 40 or 64 lowercase
/// hexadecimal characters. A branch moves, and a short hash can come to name two commits.
#[must_use]
pub fn revision_problem(revision: &str) -> Option<&'static str> {
    let hexadecimal = revision.bytes().all(|byte| byte.is_ascii_hexdigit());
    if !matches!(revision.len(), 40 | 64) || !hexadecimal {
        return Some("is not the full hash of a commit");
    }
    if revision.bytes().any(|byte| byte.is_ascii_uppercase()) {
        return Some("has capitals");
    }
    None
}

/// What is wrong with `[first, last]`, given as the two texts written, or `None` for whole
/// numbers from 1 with the first not after the last.
#[must_use]
pub fn lines_problem(first: &str, last: &str) -> Option<String> {
    let line = |text: &str| -> Option<u64> {
        let digits = !text.is_empty() && text.bytes().all(|byte| byte.is_ascii_digit());
        text.parse::<u64>().ok().filter(|&line| digits && line >= 1)
    };
    match (line(first), line(last)) {
        (None, _) => Some(format!("`{first}` is not a whole number from 1")),
        (_, None) => Some(format!("`{last}` is not a whole number from 1")),
        (Some(a), Some(b)) if a > b => Some(format!("the first, {a}, is after the last, {b}")),
        _ => None,
    }
}

/// True for an operation written as a method of [`METHODS`], one space, and a path from `/`
/// with no space or hidden character.
#[must_use]
pub fn is_operation(operation: &str) -> bool {
    let Some((method, path)) = operation.split_once(' ') else {
        return false;
    };
    METHODS.contains(&method)
        && path.starts_with('/')
        && !path.chars().any(|c| c.is_whitespace() || hidden(c))
}

/// The operation with its method in capitals, when that is all it lacks.
#[must_use]
pub fn operation_fix(operation: &str) -> Option<String> {
    let (method, path) = operation.split_once(' ')?;
    let fixed = format!("{} {path}", method.to_ascii_uppercase());
    (fixed != operation && is_operation(&fixed)).then_some(fixed)
}

/// What is wrong with the address of a repository, or `None` for an `https` address with a
/// host and no user name, password, query or fragment, which would travel in every copy of
/// the story or change what a link opens.
#[must_use]
pub fn url_problem(url: &str) -> Option<&'static str> {
    if url.chars().any(|c| c.is_whitespace() || hidden(c)) {
        return Some("has a space or a control character");
    }
    let Some(rest) = url.strip_prefix("https://") else {
        return Some("is not an `https` address");
    };
    if url.contains(['?', '#']) {
        return Some("has a query or a fragment");
    }
    let authority = rest.split('/').next().unwrap_or_default();
    if authority.contains('@') {
        return Some(
            "has a user name or a password, which would travel in every copy of the story",
        );
    }
    let host = match authority.rsplit_once(':') {
        Some((host, port)) if port.bytes().all(|byte| byte.is_ascii_digit()) => host,
        _ => authority,
    };
    if host.is_empty() {
        return Some("has no host");
    }
    None
}

/// True for names joined by `.`, each a letter, `_`, `$` or `#` followed by letters, digits,
/// `_` or `$`, such as `PaymentStore.save` or `PaymentStore.#payments`.
#[must_use]
pub fn is_symbol(symbol: &str) -> bool {
    !symbol.is_empty()
        && symbol.split('.').all(|name| {
            let mut characters = name.chars();
            characters.next().is_some_and(|first| {
                first.is_ascii_alphabetic() || matches!(first, '_' | '$' | '#')
            }) && characters.all(|c| c.is_ascii_alphanumeric() || matches!(c, '_' | '$'))
        })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_path_is_relative_and_plain() {
        for good in [
            "src/payments.ts",
            "docs/a file.md",
            "café/ünïcode.ts",
            "a.b/.env",
        ] {
            assert_eq!(path_problem(good), None, "{good}");
        }
        for bad in [
            "",
            "/etc/passwd",
            "src/",
            "a//b",
            "./a",
            "a/../b",
            "C:/x",
            "a\\b",
            "a\u{202e}b",
            "a\nb",
        ] {
            assert!(path_problem(bad).is_some(), "{bad:?}");
        }
        assert_eq!(
            path_fix("src\\payments.ts").as_deref(),
            Some("src/payments.ts")
        );
        assert_eq!(
            path_fix("/src/payments.ts").as_deref(),
            Some("src/payments.ts")
        );
        assert_eq!(path_fix("../x"), None);
    }

    #[test]
    fn a_revision_is_a_full_hash_in_lowercase() {
        assert_eq!(revision_problem(&"a".repeat(40)), None);
        assert_eq!(revision_problem(&"0".repeat(64)), None);
        assert!(revision_problem("4f0c2b9").is_some());
        assert!(revision_problem(&"g".repeat(40)).is_some());
        assert_eq!(revision_problem(&"A".repeat(40)), Some("has capitals"));
    }

    #[test]
    fn lines_are_whole_numbers_in_order() {
        assert_eq!(lines_problem("12", "30"), None);
        assert_eq!(lines_problem("7", "7"), None);
        assert!(lines_problem("0", "3").is_some());
        assert!(lines_problem("1.5", "3").is_some());
        assert!(lines_problem("1e3", "2000").is_some());
        assert!(lines_problem("+3", "4").is_some());
        assert_eq!(
            lines_problem("30", "12").as_deref(),
            Some("the first, 30, is after the last, 12")
        );
    }

    #[test]
    fn an_operation_is_a_method_and_a_path() {
        assert!(is_operation("POST /payments/{id}/capture"));
        assert!(!is_operation("post /payments"));
        assert!(!is_operation("POST payments"));
        assert!(!is_operation("POST  /payments"));
        assert!(!is_operation("FETCH /payments"));
        assert_eq!(
            operation_fix("post /payments").as_deref(),
            Some("POST /payments")
        );
    }

    #[test]
    fn a_url_is_https_with_a_host_and_nothing_hidden() {
        assert_eq!(url_problem("https://github.com/ortisun/lonely-chart"), None);
        assert_eq!(url_problem("https://git.example.com:8443/team/repo"), None);
        for bad in [
            "http://github.com/x",
            "javascript:alert(1)",
            "https://token@github.com/x",
            "https://user:pass@github.com/x",
            "https://github.com/x?ref=main",
            "https://github.com/x#readme",
            "https:///x",
            "https://github.com/a b",
        ] {
            assert!(url_problem(bad).is_some(), "{bad}");
        }
    }

    #[test]
    fn a_symbol_is_names_joined_by_dots() {
        for good in [
            "capturePayment",
            "PaymentStore.save",
            "PaymentStore.#payments",
            "$x",
            "_a1",
        ] {
            assert!(is_symbol(good), "{good}");
        }
        for bad in ["", "a..b", "1a", "a b", "a(b)", "a.", "ação"] {
            assert!(!is_symbol(bad), "{bad}");
        }
    }

    #[test]
    fn each_kind_takes_its_classes() {
        assert!(fits("test", "test-backed"));
        assert!(!fits("source", "test-backed"));
        assert!(fits("document", "documented"));
        assert!(!fits("document", "source-backed"));
        assert!(fits("interface", "unverified"));
        assert!(fits("capture", "observed"));
        assert!(!fits("capture", "source-backed"));
        assert!(!fits("test", "observed"));
    }
}
