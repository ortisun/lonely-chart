//! Positions in a source text.
//!
//! A [`Span`] is a range of bytes. A [`Position`] is what a person reads: a line and a
//! column, both counted from 1, where a column counts Unicode characters (design 3,
//! decision 7). [`LineIndex`] converts one into the other.

/// A range of bytes in a source text, from `start` to `end`, end excluded.
#[derive(Clone, Copy, Debug, Default, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub struct Span {
    pub start: usize,
    pub end: usize,
}

impl Span {
    #[must_use]
    pub const fn new(start: usize, end: usize) -> Self {
        Self { start, end }
    }

    /// A span of no width at `at`.
    #[must_use]
    pub const fn empty(at: usize) -> Self {
        Self { start: at, end: at }
    }

    #[must_use]
    pub const fn len(self) -> usize {
        self.end - self.start
    }

    #[must_use]
    pub const fn is_empty(self) -> bool {
        self.start == self.end
    }

    /// The text this span covers in `source`.
    #[must_use]
    pub fn text(self, source: &str) -> &str {
        &source[self.start..self.end]
    }
}

/// A line and a column, both counted from 1. The column counts Unicode characters.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord)]
pub struct Position {
    pub line: usize,
    pub column: usize,
}

/// The starts of the lines of a text, to turn byte offsets into positions.
#[derive(Clone, Debug)]
pub struct LineIndex {
    starts: Vec<usize>,
}

impl LineIndex {
    #[must_use]
    pub fn new(source: &str) -> Self {
        let mut starts = vec![0];
        starts.extend(source.match_indices('\n').map(|(at, _)| at + 1));
        Self { starts }
    }

    /// The position of the byte offset `at` in `source`.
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
