//! Tags as the drawing tools let a person write them (design 30, decision 8): Draw.io's
//! field of tags, apart by spaces, and the words written `#tag` in a link, the name of a
//! frame or a text of documentation.
//!
//! A tag is read in lowercase and must then be an identifier of LCL. `#` counts only at the
//! start of a word, so `C#` is not a tag, and a word after `#` that is not an identifier,
//! such as `#1`, is not one either and is reported.

use crate::syntax::is_name;

/// The longest tag, in bytes.
pub(crate) const MAX_TAG_BYTES: usize = 64;

/// A word made a tag: lowercase, then an identifier of at most [`MAX_TAG_BYTES`] bytes, or
/// the words that say why not.
pub(crate) fn tag(word: &str) -> Result<String, String> {
    let lower = word.to_lowercase();
    if lower.len() > MAX_TAG_BYTES {
        return Err(format!(
            "the tag `{}` is longer than {MAX_TAG_BYTES} bytes",
            super::quoted(word)
        ));
    }
    if is_name(&lower) {
        Ok(lower)
    } else {
        Err(format!(
            "`{}` is not a tag a document can name: a tag has letters, digits and hyphens, and starts with a letter",
            super::quoted(word)
        ))
    }
}

/// The tags of a field of tags apart by white space, as Draw.io writes them, with the
/// words that are not tags.
pub(crate) fn field(text: &str) -> (Vec<String>, Vec<String>) {
    let mut tags = Vec::new();
    let mut refused = Vec::new();
    for word in text.split_whitespace() {
        match tag(word) {
            Ok(tag) if !tags.contains(&tag) => tags.push(tag),
            Ok(_) => {}
            Err(why) => refused.push(why),
        }
    }
    (tags, refused)
}

// Used by the readers of Excalidraw and BPMN (design 30, build steps 2 and 3).
#[allow(dead_code)]
/// The words written `#tag` in a text: each `#` at the start of a word, followed by the
/// letters, digits and hyphens of the tag. Gives the tags and the words that are not tags.
pub(crate) fn hashed(text: &str) -> (Vec<String>, Vec<String>) {
    let mut tags = Vec::new();
    let mut refused = Vec::new();
    for (_, word) in hashed_words(text) {
        match tag(word) {
            Ok(tag) if !tags.contains(&tag) => tags.push(tag),
            Ok(_) => {}
            Err(why) => refused.push(why),
        }
    }
    (tags, refused)
}

#[allow(dead_code)]
/// The text without its words written `#tag`, its spaces joined, as a frame's title is shown.
pub(crate) fn without(text: &str) -> String {
    let words: Vec<&str> = hashed_words(text).map(|(word, _)| word).collect();
    text.split_whitespace()
        .filter(|word| !words.contains(word))
        .collect::<Vec<_>>()
        .join(" ")
}

#[allow(dead_code)]
/// The words of `text` that start with `#` followed by a letter, each with its tag: the
/// letters, digits and hyphens after the `#`, before a mark that ends a word of a sentence,
/// such as a comma. A word with any other character in it, as `#a_b`, holds no tag.
fn hashed_words(text: &str) -> impl Iterator<Item = (&str, &str)> {
    text.split_whitespace().filter_map(|word| {
        let rest = word.strip_prefix('#')?;
        let end = rest
            .char_indices()
            .find(|(_, c)| !(c.is_alphanumeric() || *c == '-'))
            .map_or(rest.len(), |(at, _)| at);
        let ends_a_sentence = rest[end..]
            .chars()
            .all(|c| matches!(c, '.' | ',' | ';' | ':' | '!' | '?' | ')'));
        let first = rest.chars().next()?;
        (first.is_alphabetic() && ends_a_sentence).then_some((word, &rest[..end]))
    })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn a_field_of_tags_is_split_by_spaces_and_folded_to_lowercase() {
        let (tags, refused) = field("Payment  edge-service payment Payment_Page");
        assert_eq!(tags, ["payment", "edge-service"]);
        assert_eq!(refused.len(), 1);
        assert!(refused[0].contains("Payment_Page"));
    }

    #[test]
    fn a_hash_counts_at_the_start_of_a_word_only() {
        let (tags, refused) = hashed("The #Refund flow, written in C# for the #1 customer");
        assert_eq!(tags, ["refund"]);
        assert!(refused.is_empty());
        assert_eq!(hashed("#checkout #payment").0, ["checkout", "payment"]);
        assert_eq!(hashed("#a_b").0, Vec::<String>::new());
        assert_eq!(hashed("See #refund, then pay.").0, ["refund"]);
    }

    #[test]
    fn a_title_is_shown_without_its_tags() {
        assert_eq!(without("Refund #refund"), "Refund");
        assert_eq!(without("#journey Customer journey"), "Customer journey");
        assert_eq!(without("C# services"), "C# services");
    }
}
