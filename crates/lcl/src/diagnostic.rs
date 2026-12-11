//! What the compiler reports about a document.
//!
//! A diagnostic has a stable code, a severity, a message that says what is wrong and what to
//! do, the span of the source it is about, related spans, and a fix when one is certain
//! (design 1, decision 10; design 3, contract 5). The codes are listed in
//! `tests/fixtures/codes.json`, and each is explained in `docs/reference/diagnostics.md`.
//!
//! ```
//! use lcl::{Diagnostic, Severity, Span};
//!
//! let diagnostic = Diagnostic::error("LCL-P008", Span::new(12, 13), "This line is indented with a tab.")
//!     .with_fix("  ");
//! assert_eq!(diagnostic.severity, Severity::Error);
//! assert_eq!(diagnostic.fix.as_deref(), Some("  "));
//! ```

use crate::span::Span;

/// How much a diagnostic matters.
#[derive(Clone, Copy, Debug, PartialEq, Eq, PartialOrd, Ord, Hash)]
pub enum Severity {
    /// The document cannot be compiled. The stages after this one do not run.
    Error,
    /// The document compiles, but probably not as the author meant.
    Warning,
    /// A fact worth knowing, such as a value the compiler chose.
    Info,
}

impl Severity {
    /// The word used in `expected.json` and in the command line: `error`, `warning`, `info`.
    #[must_use]
    pub const fn as_str(self) -> &'static str {
        match self {
            Self::Error => "error",
            Self::Warning => "warning",
            Self::Info => "info",
        }
    }
}

/// A span with a note that explains why it is related.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Related {
    /// Why the span is related, such as "The first `title` is here."
    pub message: String,
    /// The related part of the source.
    pub span: Span,
}

/// One thing the compiler reports about a document.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Diagnostic {
    /// The stable code, such as `LCL-P008`. Its fifth character names the stage.
    pub code: &'static str,
    /// How much it matters.
    pub severity: Severity,
    /// What is wrong and what to do, in one or two sentences.
    pub message: String,
    /// The part of the source it is about.
    pub span: Span,
    /// Other parts of the source that explain it.
    pub related: Vec<Related>,
    /// The text that replaces `span`, when the repair is certain.
    pub fix: Option<String>,
}

impl Diagnostic {
    /// A diagnostic with the severity error.
    #[must_use]
    pub fn error(code: &'static str, span: Span, message: impl Into<String>) -> Self {
        Self::new(code, Severity::Error, span, message)
    }

    /// A diagnostic with no related span and no fix.
    #[must_use]
    pub fn new(
        code: &'static str,
        severity: Severity,
        span: Span,
        message: impl Into<String>,
    ) -> Self {
        Self {
            code,
            severity,
            message: message.into(),
            span,
            related: Vec::new(),
            fix: None,
        }
    }

    /// The same diagnostic with one more related span.
    #[must_use]
    pub fn with_related(mut self, message: impl Into<String>, span: Span) -> Self {
        self.related.push(Related {
            message: message.into(),
            span,
        });
        self
    }

    /// The same diagnostic with a certain repair: `replacement` takes the place of the span.
    #[must_use]
    pub fn with_fix(mut self, replacement: impl Into<String>) -> Self {
        self.fix = Some(replacement.into());
        self
    }
}

/// Sort diagnostics in the order of their spans, then of their codes.
pub fn sort(diagnostics: &mut [Diagnostic]) {
    diagnostics.sort_by(|a, b| {
        (a.span.start, a.span.end, a.code).cmp(&(b.span.start, b.span.end, b.code))
    });
}

/// True when one of the diagnostics has the severity error.
#[must_use]
pub fn has_error(diagnostics: &[Diagnostic]) -> bool {
    diagnostics
        .iter()
        .any(|diagnostic| diagnostic.severity == Severity::Error)
}
