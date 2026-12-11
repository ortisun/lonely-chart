//! Positions in a source text.
//!
//! A [`Span`] is a range of bytes. A [`Position`] is what a person reads: a line and a
//! column, both counted from 1, where a column counts Unicode characters (design 3,
//! decision 7). [`LineIndex`] converts one into the other.
//!
//! ```
//! use lcl::{LineIndex, Position, Span};
//!
//! let source = "title: café\nid: x\n";
//! let id = Span::new(13, 15);
//! assert_eq!(id.text(source), "id");
//! let index = LineIndex::new(source);
//! assert_eq!(index.position(source, id.start), Position { line: 2, column: 1 });
//! // `é` takes two bytes but one column: the line break is byte 12 and column 12.
//! assert_eq!(index.position(source, 12), Position { line: 1, column: 12 });
//! ```

/// A range of bytes in a source text, from `start` to `end`, end excluded.
///
/// Both ends fall on character boundaries of the text the span was made for.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct Span {
    /// The offset of the first byte.
    pub start: usize,
    /// The offset after the last byte.
    pub end: usize,
}

impl Span {
    /// The span from `start` to `end`, end excluded.
    #[must_use]
    pub const fn new(start: usize, end: usize) -> Self {
        Self { start, end }
    }

    /// A span of no width at `at`, for a place where something is missing.
    #[must_use]
    pub const fn empty(at: usize) -> Self {
        Self { start: at, end: at }
    }

    /// The number of bytes the span covers.
    #[must_use]
    pub const fn len(self) -> usize {
        self.end - self.start
    }

    /// True when the span covers no byte.
    #[must_use]
    pub const fn is_empty(self) -> bool {
        self.start == self.end
    }

    /// The text this span covers in `source`.
    ///
    /// # Panics
    ///
    /// When the span is not inside `source` or does not fall on character boundaries.
    #[must_use]
    pub fn text(self, source: &str) -> &str {
        &source[self.start..self.end]
    }
}

/// A line and a column, both counted from 1. The column counts Unicode characters, as an
/// editor shows them.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub struct Position {
    /// The line, from 1.
    pub line: usize,
    /// The column, from 1, in characters.
    pub column: usize,
}

/// The starts of the lines of a text, to turn byte offsets into positions.
///
/// Build it once for a text and ask it for as many positions as needed: each answer is a
/// binary search over the lines and a count of the characters of one line.
#[derive(Clone, Debug)]
pub struct LineIndex {
    starts: Vec<usize>,
}

impl LineIndex {
    /// The index of the lines of `source`. A line ends after `\n`.
    #[must_use]
    pub fn new(source: &str) -> Self {
        let mut starts = vec![0];
        starts.extend(source.match_indices('\n').map(|(at, _)| at + 1));
        Self { starts }
    }

    /// The position of the byte offset `at` in `source`, the text the index was built for.
    ///
    /// # Panics
    ///
    /// When `at` is past the end of `source` or not on a character boundary.
    #[must_use]
    pub fn position(&self, source: &str, at: usize) -> Position {
        let line = self.starts.partition_point(|&start| start <= at) - 1;
        let column = source[self.starts[line]..at].chars().count() + 1;
        Position {
            line: line + 1,
            column,
        }
    }
}
