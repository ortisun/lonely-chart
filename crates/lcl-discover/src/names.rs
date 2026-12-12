//! Identifiers and texts made from what a repository holds.

/// The identifier of LCL made from a name of code or a path: words split where the case
/// changes and at every character that is not a letter or a digit, in lowercase, joined by
/// `-`, starting with a letter. `None` when nothing is left.
///
/// ```
/// use lcl_discover::names::identifier;
/// assert_eq!(identifier("capturePayment").as_deref(), Some("capture-payment"));
/// assert_eq!(identifier("PaymentStore.save").as_deref(), Some("payment-store-save"));
/// assert_eq!(identifier("src/payments.ts").as_deref(), Some("src-payments-ts"));
/// assert_eq!(identifier("HTTPServer").as_deref(), Some("http-server"));
/// assert_eq!(identifier("2fa").as_deref(), Some("x-2fa"));
/// assert_eq!(identifier("___"), None);
/// ```
#[must_use]
pub fn identifier(name: &str) -> Option<String> {
    let chars: Vec<char> = name.chars().collect();
    let mut out = String::new();
    for (at, &c) in chars.iter().enumerate() {
        if c.is_ascii_alphanumeric() {
            let before = at.checked_sub(1).map(|i| chars[i]);
            let after = chars.get(at + 1).copied();
            let starts_word = c.is_ascii_uppercase()
                && before.is_some_and(|b| {
                    b.is_ascii_lowercase()
                        || b.is_ascii_digit()
                        || (b.is_ascii_uppercase() && after.is_some_and(|a| a.is_ascii_lowercase()))
                });
            if starts_word && !out.is_empty() && !out.ends_with('-') {
                out.push('-');
            }
            out.push(c.to_ascii_lowercase());
        } else if !out.is_empty() && !out.ends_with('-') {
            out.push('-');
        }
    }
    while out.ends_with('-') {
        out.pop();
    }
    if out.is_empty() {
        return None;
    }
    if !out.starts_with(|c: char| c.is_ascii_lowercase()) {
        out.insert_str(0, "x-");
    }
    Some(out)
}

/// An identifier cut to at most `limit` characters at a `-`, so a long test name gives a
/// readable identifier.
///
/// ```
/// use lcl_discover::names::shortened;
/// assert_eq!(shortened("a-captured-payment-cannot-be-captured-again", 20), "a-captured-payment");
/// ```
#[must_use]
pub fn shortened(identifier: &str, limit: usize) -> String {
    if identifier.len() <= limit {
        return identifier.to_owned();
    }
    let cut = &identifier[..limit];
    match cut.rfind('-') {
        Some(at) if at > 0 => cut[..at].to_owned(),
        _ => cut.trim_end_matches('-').to_owned(),
    }
}

/// A text of the repository made safe to write in a document: control characters and the
/// characters that hide or reorder text removed, runs of spaces made one, and cut to
/// `limit` characters.
///
/// ```
/// use lcl_discover::names::plain;
/// assert_eq!(plain("a\u{202E}b\tc  d", 80), "ab c d");
/// assert_eq!(plain("abcdef", 3), "abc");
/// ```
#[must_use]
pub fn plain(text: &str, limit: usize) -> String {
    let mut out = String::new();
    for c in text.chars() {
        if hidden(c) {
            continue;
        }
        let c = if c.is_whitespace() || c.is_control() {
            ' '
        } else {
            c
        };
        if c == ' ' && (out.is_empty() || out.ends_with(' ')) {
            continue;
        }
        if out.chars().count() == limit {
            break;
        }
        out.push(c);
    }
    out.trim_end().to_owned()
}

/// A character that is invisible or reorders text, which could make two texts look alike.
fn hidden(c: char) -> bool {
    matches!(c,
        '\u{00AD}' | '\u{061C}' | '\u{180E}' | '\u{200B}'..='\u{200F}' | '\u{202A}'..='\u{202E}'
        | '\u{2060}'..='\u{2064}' | '\u{2066}'..='\u{206F}' | '\u{FEFF}' | '\u{FFF9}'..='\u{FFFB}')
        || (c.is_control() && c != '\t' && c != '\n' && c != '\r')
}

/// A text written as a double-quoted scalar of LCL.
///
/// ```
/// use lcl_discover::names::quoted;
/// assert_eq!(quoted("it's \"done\""), r#""it's \"done\"""#);
/// ```
#[must_use]
pub fn quoted(text: &str) -> String {
    let mut out = String::from('"');
    for c in text.chars() {
        match c {
            '"' => out.push_str("\\\""),
            '\\' => out.push_str("\\\\"),
            _ => out.push(c),
        }
    }
    out.push('"');
    out
}
