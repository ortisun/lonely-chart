//! The cleaning of a label: one rule for every text of a Mermaid file (design 23, section 5).
//!
//! The quotes around a label go, and so does the wrapper of a Markdown string. `<br>` becomes
//! a space, as the player draws a label on one line; `<b>`, `<i>`, `<strong>`, `<em>` and
//! `<u>`, matched as exact words, are removed; every other tag stays as the letters it is
//! written with. An entity code of Mermaid, `#quot;` or `#9829;`, is decoded once, in the same
//! pass that removes the characters that hide or reorder text: controls, the marks of
//! direction and the characters of zero width but the joiners. What comes out is plain text.

use super::{Finding, MAX_LABEL_CHARS, Problem};

/// The entity codes decoded by name: few, as a label needs no more.
const NAMED: &[(&str, char)] = &[
    ("quot", '"'),
    ("amp", '&'),
    ("lt", '<'),
    ("gt", '>'),
    ("apos", '\''),
    ("nbsp", ' '),
    ("num", '#'),
];

/// The tags removed with nothing in their place.
const REMOVED_TAGS: &[&str] = &[
    "<b>",
    "</b>",
    "<i>",
    "</i>",
    "<strong>",
    "</strong>",
    "<em>",
    "</em>",
    "<u>",
    "</u>",
];

/// The tags that become a space.
const BREAKS: &[&str] = &["<br>", "<br/>", "<br />"];

/// True for a character a label never keeps: a control, a mark that changes the direction of
/// text, a character of zero width other than the joiners, and the tags of Unicode.
pub(crate) fn hidden(c: char) -> bool {
    let code = u32::from(c);
    code < 0x20
        || (0x7f..=0x9f).contains(&code)
        || (0x202a..=0x202e).contains(&code)
        || (0x2066..=0x2069).contains(&code)
        || matches!(code, 0x200b | 0x200e | 0x200f | 0x061c | 0x2060 | 0xfeff)
        || (0xe0000..=0xe007f).contains(&code)
}

/// A text of the file as a diagnostic shows it: hidden characters removed and at most 40
/// characters, so a message never carries a control to a terminal.
pub(crate) fn shown(text: &str) -> String {
    let kept: String = text.chars().filter(|&c| !hidden(c)).collect();
    if kept.chars().count() > 40 {
        let cut: String = kept.chars().take(40).collect();
        format!("{cut}…")
    } else {
        kept
    }
}

/// Clean a label written on `line`. A finding is pushed for what changed it; an error, and
/// `None`, when it is longer than [`MAX_LABEL_CHARS`].
pub(crate) fn clean(raw: &str, line: usize, findings: &mut Vec<Finding>) -> Option<String> {
    let mut found = |problem: Problem| findings.push(Finding { line, problem });
    let mut text = raw.trim();
    if text.len() >= 2 && text.starts_with('"') && text.ends_with('"') {
        text = &text[1..text.len() - 1];
        if text.len() >= 2 && text.starts_with('`') && text.ends_with('`') {
            text = &text[1..text.len() - 1];
            found(Problem::Dropped("a Markdown string, shown as plain text"));
        }
    }
    let text = without_icons(text, &mut found);
    let text = without_tags(&text, &mut found);
    let mut out = String::with_capacity(text.len());
    let mut removed = false;
    let mut rest = text.as_str();
    while let Some(c) = rest.chars().next() {
        if c == '#'
            && let Some((decoded, length)) = entity(rest)
        {
            if hidden(decoded) {
                removed = true;
            } else {
                out.push(decoded);
            }
            rest = &rest[length..];
            continue;
        }
        if c == '\t' {
            out.push(' ');
        } else if hidden(c) {
            removed = true;
        } else {
            out.push(c);
        }
        rest = &rest[c.len_utf8()..];
    }
    if removed {
        found(Problem::Label(
            "a control character, a mark of direction or a character of zero width was removed from a label",
        ));
    }
    let cleaned = out.split_whitespace().collect::<Vec<_>>().join(" ");
    let count = cleaned.chars().count();
    if count > MAX_LABEL_CHARS {
        found(Problem::Limit(format!(
            "a label has {count} characters, more than the {MAX_LABEL_CHARS} a label may have"
        )));
        return None;
    }
    Some(cleaned)
}

/// The entity code at the start of `text`, `#name;` or `#digits;`, and its length in bytes.
fn entity(text: &str) -> Option<(char, usize)> {
    let end = text[1..].find(';')? + 1;
    let inside = &text[1..end];
    if inside.is_empty() || inside.len() > 8 {
        return None;
    }
    let decoded = if inside.bytes().all(|b| b.is_ascii_digit()) {
        char::from_u32(inside.parse().ok()?)?
    } else {
        NAMED
            .iter()
            .find(|(name, _)| *name == inside)
            .map(|&(_, c)| c)?
    };
    Some((decoded, end + 1))
}

/// The text without the Font Awesome icons Mermaid draws for `fa:fa-car`.
fn without_icons(text: &str, found: &mut impl FnMut(Problem)) -> String {
    let mut words = Vec::new();
    let mut dropped = false;
    for word in text.split(' ') {
        let icon = ["fa:", "fab:", "fas:", "far:", "fal:"]
            .iter()
            .find_map(|prefix| word.strip_prefix(prefix))
            .and_then(|name| name.strip_prefix("fa-"))
            .is_some_and(|name| {
                !name.is_empty()
                    && name
                        .bytes()
                        .all(|b| b.is_ascii_lowercase() || b.is_ascii_digit() || b == b'-')
            });
        if icon {
            dropped = true;
        } else {
            words.push(word);
        }
    }
    if dropped {
        found(Problem::Dropped("a Font Awesome icon, such as `fa:fa-car`"));
    }
    words.join(" ")
}

/// The text with `<br>` as a space, the tags of emphasis removed, and every other tag kept as
/// the letters it is written with.
fn without_tags(text: &str, found: &mut impl FnMut(Problem)) -> String {
    let mut out = String::with_capacity(text.len());
    let mut rest = text;
    let mut literal = false;
    while let Some(at) = rest.find('<') {
        out.push_str(&rest[..at]);
        rest = &rest[at..];
        let starts = |tag: &str| {
            rest.get(..tag.len())
                .is_some_and(|head| head.eq_ignore_ascii_case(tag))
        };
        if let Some(tag) = BREAKS.iter().find(|tag| starts(tag)) {
            out.push(' ');
            rest = &rest[tag.len()..];
        } else if let Some(tag) = REMOVED_TAGS.iter().find(|tag| starts(tag)) {
            rest = &rest[tag.len()..];
        } else {
            let next = rest[1..].chars().next();
            if next.is_some_and(|c| c.is_ascii_alphabetic() || c == '/' || c == '!')
                && rest.contains('>')
            {
                literal = true;
            }
            out.push('<');
            rest = &rest[1..];
        }
    }
    out.push_str(rest);
    if literal {
        found(Problem::Label(
            "a label holds a tag other than `<br>`, `<b>`, `<i>`, `<strong>`, `<em>` or `<u>`, shown as the letters it is written with",
        ));
    }
    out
}
