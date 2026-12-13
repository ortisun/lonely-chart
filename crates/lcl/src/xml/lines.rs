//! The indentation of an element of XML taken out of its document and put back: what the
//! inspector of the studio shows of a field that holds elements, and what a transaction
//! writes back where the field stands.
//!
//! Only the white space between two pieces of markup moves: a line that starts after the `>`
//! of a tag or a comment and before the `<` of the next one. The lines of a text, such as a
//! `<description>` over several lines, and the lines inside a comment or a start tag keep
//! every space, since a reader keeps them.
//!
//! ```text
//! <choices>                         <choices>
//!             <choice .../>    <->    <choice .../>
//!           </choices>              </choices>
//! ```

/// The offsets in `text` where a line of markup starts: after a line break that follows a
/// `>`, with only white space before the next `<`. A line inside a comment or a tag is not
/// one.
fn markup_lines(text: &str) -> Vec<usize> {
    let bytes = text.as_bytes();
    let mut starts = Vec::new();
    let (mut in_comment, mut in_tag, mut quote) = (false, false, None::<u8>);
    // The last byte that is not white space, outside a comment's inside.
    let mut last = None::<u8>;
    let mut at = 0;
    while at < bytes.len() {
        let byte = bytes[at];
        if in_comment {
            if text[at..].starts_with("-->") {
                in_comment = false;
                last = Some(b'>');
                at += 3;
                continue;
            }
            at += 1;
            continue;
        }
        if in_tag {
            match (quote, byte) {
                (Some(open), _) if byte == open => quote = None,
                (None, b'"' | b'\'') => quote = Some(byte),
                (None, b'>') => {
                    in_tag = false;
                    last = Some(b'>');
                }
                _ => {}
            }
            at += 1;
            continue;
        }
        match byte {
            b'<' if text[at..].starts_with("<!--") => {
                in_comment = true;
                at += 4;
                continue;
            }
            b'<' => {
                in_tag = true;
                last = Some(b'<');
            }
            b'\n' => {
                let next = text[at + 1..]
                    .bytes()
                    .find(|byte| !matches!(byte, b' ' | b'\t' | b'\r'));
                if last == Some(b'>') && next == Some(b'<') {
                    starts.push(at + 1);
                }
            }
            b' ' | b'\t' | b'\r' => {}
            other => last = Some(other),
        }
        at += 1;
    }
    starts
}

/// The white space at the start of the line of `at` when nothing else stands before `at` on
/// it, or as many spaces as characters stand there.
pub(crate) fn prefix_at(source: &str, at: usize) -> String {
    let start = source[..at].rfind('\n').map_or(0, |newline| newline + 1);
    let before = &source[start..at];
    if before.chars().all(|c| c == ' ' || c == '\t') {
        before.to_owned()
    } else {
        " ".repeat(before.chars().count())
    }
}

/// An element taken out of its document at `prefix`, the white space before it on its line:
/// each line of markup loses that much white space, so the element reads from column 0.
///
/// ```text
/// "<a>\n      <b/>\n    </a>" at "    " gives "<a>\n  <b/>\n</a>"
/// ```
pub(crate) fn dedent(text: &str, prefix: &str) -> String {
    let width = prefix.len();
    let mut out = String::with_capacity(text.len());
    let mut from = 0;
    for start in markup_lines(text) {
        out.push_str(&text[from..start]);
        let spaces = text[start..]
            .bytes()
            .take(width)
            .take_while(|byte| matches!(byte, b' ' | b'\t'))
            .count();
        from = start + spaces;
    }
    out.push_str(&text[from..]);
    out
}

/// An element written from column 0 put at `prefix`: each line of markup gains it, the
/// lines of a text and of a comment stay as they are.
pub(crate) fn indent(text: &str, prefix: &str) -> String {
    let mut out = String::with_capacity(text.len() + prefix.len() * 8);
    let mut from = 0;
    for start in markup_lines(text) {
        out.push_str(&text[from..start]);
        out.push_str(prefix);
        from = start;
    }
    out.push_str(&text[from..]);
    out
}

/// An element written at `from` moved to `to`: each line of markup trades the one prefix for
/// the other.
pub(crate) fn shift(text: &str, from: &str, to: &str) -> String {
    indent(&dedent(text, from), to)
}

#[cfg(test)]
mod tests {
    use super::{dedent, indent, markup_lines, prefix_at};

    #[test]
    fn only_the_space_between_markup_moves() {
        let text = "<a>\n      <b t=\"x\n   y\"/>\n      <!-- one\n         two -->\n      <d>line\n   kept</d>\n    </a>";
        // The lines of b's attribute, of the comment and of d's text are not markup.
        assert_eq!(markup_lines(text).len(), 4);
        let out = dedent(text, "    ");
        assert_eq!(
            out,
            "<a>\n  <b t=\"x\n   y\"/>\n  <!-- one\n         two -->\n  <d>line\n   kept</d>\n</a>"
        );
        assert_eq!(indent(&out, "    "), text);
    }

    #[test]
    fn the_prefix_is_the_white_space_before_an_element_alone_on_its_line() {
        assert_eq!(prefix_at("x\n\t  <a/>", 5), "\t  ");
        assert_eq!(prefix_at("x\n<b><a/>", 5), "   ");
    }
}
