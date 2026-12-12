//! The scan for secrets over every text a generated document would hold (design 26, Build
//! step 3). A test name, a path or a symbol is a channel out of a repository, so each one
//! is scanned before anything is written, and a secret stops the command instead of being
//! hidden quietly.

/// The kind of secret a text looks like, for the message, which never repeats the secret.
///
/// ```
/// use lcl_discover::secrets::found;
/// assert_eq!(found("a test of ghp_0123456789abcdefghijABCDEFGHIJ012345"), Some("a GitHub token"));
/// assert_eq!(found("lccanary_7f3a"), Some("the canary of lonely-chart's sample repository"));
/// assert_eq!(found("a captured payment cannot be captured again"), None);
/// ```
#[must_use]
pub fn found(text: &str) -> Option<&'static str> {
    if text.contains("lccanary_") {
        return Some("the canary of lonely-chart's sample repository");
    }
    if text.contains("-----BEGIN") && text.contains("PRIVATE KEY") {
        return Some("a private key");
    }
    for (prefix, least, kind) in PREFIXES {
        for (at, _) in text.match_indices(prefix) {
            let rest = &text[at + prefix.len()..];
            let run = rest
                .chars()
                .take_while(|c| c.is_ascii_alphanumeric() || *c == '_' || *c == '-')
                .count();
            if run >= *least {
                return Some(kind);
            }
        }
    }
    if text.contains("AKIA")
        && word_runs(text).any(|w| {
            w.starts_with("AKIA")
                && w.len() == 20
                && w.chars()
                    .all(|c| c.is_ascii_uppercase() || c.is_ascii_digit())
        })
    {
        return Some("an access key of Amazon Web Services");
    }
    if word_runs(text).any(random_looking) {
        return Some("a long random string, such as a key or a token");
    }
    None
}

/// Prefixes of tokens that services publish, each with the least length of what follows.
const PREFIXES: &[(&str, usize, &str)] = &[
    ("ghp_", 30, "a GitHub token"),
    ("gho_", 30, "a GitHub token"),
    ("ghu_", 30, "a GitHub token"),
    ("ghs_", 30, "a GitHub token"),
    ("ghr_", 30, "a GitHub token"),
    ("github_pat_", 30, "a GitHub token"),
    ("glpat-", 20, "a GitLab token"),
    ("xoxb-", 10, "a Slack token"),
    ("xoxp-", 10, "a Slack token"),
    ("xoxa-", 10, "a Slack token"),
    ("xoxr-", 10, "a Slack token"),
    ("xoxs-", 10, "a Slack token"),
    ("sk_live_", 16, "a Stripe key"),
    ("rk_live_", 16, "a Stripe key"),
    ("sk-ant-", 20, "an Anthropic key"),
    ("sk-", 32, "an API key"),
    ("AIza", 35, "a Google API key"),
    ("npm_", 36, "an npm token"),
];

/// The runs of letters, digits, `_`, `-`, `+`, `/` and `=` in a text.
fn word_runs(text: &str) -> impl Iterator<Item = &str> {
    text.split(|c: char| !(c.is_ascii_alphanumeric() || matches!(c, '_' | '-' | '+' | '/' | '=')))
        .filter(|w| !w.is_empty())
}

/// A run of 32 characters or more that mixes digits and letters without the shape of
/// words, as a key or a token has: hexadecimal of 32 or more, or base64 of 40 or more with
/// both cases and digits.
fn random_looking(word: &str) -> bool {
    let core = word.trim_matches(|c| c == '-' || c == '_' || c == '=');
    let digits = core.chars().filter(char::is_ascii_digit).count();
    let lower = core.chars().filter(char::is_ascii_lowercase).count();
    let upper = core.chars().filter(char::is_ascii_uppercase).count();
    let hex = core.len() >= 32
        && core.chars().all(|c| c.is_ascii_hexdigit())
        && digits >= 4
        && lower + upper >= 4;
    let base64 =
        core.len() >= 40 && digits >= 4 && lower >= 4 && upper >= 4 && !core.contains("--");
    hex || base64
}

#[cfg(test)]
mod tests {
    use super::found;

    #[test]
    fn the_sample_canary_and_common_tokens_are_found() {
        assert!(found("lccanary_7f3a9c2e5b8d1f4a6c0e9b2d7a5f3c1e").is_some());
        assert!(found("AKIAIOSFODNN7EXAMPLE").is_some());
        assert!(found("sk_live_0123456789abcdefABCD").is_some());
        assert!(found("-----BEGIN RSA PRIVATE KEY-----").is_some());
        assert!(found("7f3a9c2e5b8d1f4a6c0e9b2d7a5f3c1e").is_some());
        assert!(found("xoxb-1234567890-abc").is_some());
    }

    #[test]
    fn plain_names_of_code_and_tests_pass() {
        for text in [
            "src/payments.ts",
            "PaymentStore.save",
            "a change a payment's status does not allow answers 409",
            "POST /payments/{id}/capture",
            "the-server-answers-every-operation-the-interface-description-lists",
            "createPaymentServer",
            "sk-",
        ] {
            assert_eq!(found(text), None, "{text}");
        }
    }
}
