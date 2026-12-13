//! Expressions: the values that start with `=` and read signals.
//!
//! An expression is pure, typed and bounded (design 1, decision 5). It reads numbers and
//! signals, applies the operators `+ - * / % ^`, compares with `< <= > >= == !=`, and calls
//! the functions of [`FUNCTIONS`]. It cannot define a function, loop, recurse or read
//! anything outside the document. The compiler reads it with [`parse`], checks the names it
//! reads in the resolution pass, its types and its cost in the semantic pass, and writes its
//! tree into the plan as an [`Expression`], which the runtime evaluates at the time of each
//! frame. [`evaluate`] is the evaluation the runtime's must equal.
//!
//! ```
//! use lcl::expression::{evaluate, parse};
//!
//! let tree = parse("960 + h * unit").expect("an expression").to_plan();
//! let value = evaluate(&tree, &|name| match name {
//!     "h" => Some(0.5),
//!     "unit" => Some(100.0),
//!     _ => None,
//! });
//! assert_eq!(value, 1010.0);
//!
//! // A minus sign between names has spaces around it: `h-1` is one name.
//! assert!(parse("h - 1").is_ok());
//! let error = parse("(h + 1").expect_err("not closed");
//! assert_eq!(error.message, "`(` is not closed. Close it with `)`.");
//! ```

use std::collections::HashMap;
use std::fmt::Write as _;

use schemars::JsonSchema;
use serde::Serialize;

use crate::diagnostic::Diagnostic;
use crate::span::Span;
use crate::syntax::{Node, ScalarStyle, Syntax, SyntaxTree};

/// How deep an expression may nest, in parentheses, calls and operators, so that reading it
/// and evaluating it stay within a small stack.
pub const MAX_DEPTH: usize = 32;

/// The most numbers, names, operators and parentheses an expression may hold. Every one of
/// them but a parenthesis or a comma is an operation, so an expression longer than this costs
/// more than [`MAX_COST`] anyway; refusing it while reading keeps the tree, and every pass
/// that walks it, within a small stack.
pub const MAX_TOKENS: usize = 2 * MAX_COST;

/// The most operations an expression may cost, with the derived signals it reads, since the
/// runtime evaluates it at every frame: 500 operations for each of the 200 bindings that a
/// frame is budgeted for take well under a millisecond.
pub const MAX_COST: usize = 500;

/// A function an expression may call: its name, the fewest and the most values it takes,
/// how a call of it is written, and what it gives.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub struct Function {
    /// The name an expression calls it by.
    pub name: &'static str,
    /// The fewest values it takes.
    pub fewest: usize,
    /// The most values it takes, or `None` for any number past the fewest.
    pub most: Option<usize>,
    /// How a call is written, with a name for each value.
    pub form: &'static str,
    /// What it gives, for the reference.
    pub summary: &'static str,
}

const fn function(
    name: &'static str,
    (fewest, most): (usize, Option<usize>),
    form: &'static str,
    summary: &'static str,
) -> Function {
    Function {
        name,
        fewest,
        most,
        form,
        summary,
    }
}

/// The functions of an expression, in the order of their names. Trigonometry is in
/// radians. `if` takes a comparison and two numbers; every other function takes numbers.
pub const FUNCTIONS: &[Function] = &[
    function(
        "abs",
        (1, Some(1)),
        "abs(value)",
        "The value without its sign",
    ),
    function(
        "atan2",
        (2, Some(2)),
        "atan2(y, x)",
        "The angle of the point (x, y) from the x axis, in radians",
    ),
    function(
        "ceil",
        (1, Some(1)),
        "ceil(value)",
        "The smallest whole number not below the value",
    ),
    function(
        "clamp",
        (3, Some(3)),
        "clamp(value, lowest, highest)",
        "The value kept between a lowest and a highest",
    ),
    function(
        "cos",
        (1, Some(1)),
        "cos(angle)",
        "The cosine of an angle in radians",
    ),
    function("exp", (1, Some(1)), "exp(value)", "e raised to the value"),
    function(
        "floor",
        (1, Some(1)),
        "floor(value)",
        "The largest whole number not above the value",
    ),
    function(
        "if",
        (3, Some(3)),
        "if(comparison, when-true, when-false)",
        "The second value when the comparison holds, the third when it does not",
    ),
    function(
        "lerp",
        (3, Some(3)),
        "lerp(start, end, fraction)",
        "The value that fraction of the way from the start to the end",
    ),
    function("ln", (1, Some(1)), "ln(value)", "The natural logarithm"),
    function(
        "max",
        (2, None),
        "max(first, second, ...)",
        "The largest of two or more values",
    ),
    function(
        "min",
        (2, None),
        "min(first, second, ...)",
        "The smallest of two or more values",
    ),
    function(
        "round",
        (1, Some(1)),
        "round(value)",
        "The nearest whole number, a half rounded up: `round(-2.5)` is -2",
    ),
    function(
        "sin",
        (1, Some(1)),
        "sin(angle)",
        "The sine of an angle in radians",
    ),
    function("sqrt", (1, Some(1)), "sqrt(value)", "The square root"),
    function(
        "tan",
        (1, Some(1)),
        "tan(angle)",
        "The tangent of an angle in radians",
    ),
];

/// The function named `name`, if an expression has one.
#[must_use]
pub fn function_named(name: &str) -> Option<&'static Function> {
    FUNCTIONS.iter().find(|function| function.name == name)
}

// ---------------------------------------------------------------------- the plan

/// An expression as the plan carries it: a tree the runtime evaluates, with no text to
/// read again.
///
/// ```
/// use lcl::expression::parse;
///
/// let tree = parse("max(h, 2) * -1").expect("an expression").to_plan();
/// assert_eq!(
///     serde_json::to_string(&tree).expect("json"),
///     r#"{"op":"*","args":[{"op":"max","args":[{"signal":"h"},{"number":2}]},{"op":"neg","args":[{"number":1}]}]}"#
/// );
/// ```
#[derive(Clone, Debug, PartialEq, Serialize, JsonSchema)]
#[serde(untagged)]
// The schema takes this description instead of the doc comment, whose example is Rust.
#[schemars(
    description = "An expression as the plan carries it: a number, a signal, or an operator or a function applied to values, which the runtime evaluates at the time of each frame."
)]
pub enum Expression {
    /// A number written in the expression.
    Number {
        /// Its value.
        #[serde(serialize_with = "crate::lowering::write_number")]
        number: f64,
    },
    /// The value of a signal at the time of the frame.
    Signal {
        /// The identifier of the signal.
        signal: String,
    },
    /// An operator or a function applied to values.
    Apply {
        /// `+`, `-`, `*`, `/`, `%`, `^`, `neg` for a minus sign before a value, `<`, `<=`,
        /// `>`, `>=`, `==`, `!=`, or the name of a function of [`FUNCTIONS`].
        op: String,
        /// The values it is applied to, in order.
        args: Vec<Expression>,
    },
}

/// A binding as the plan carries it: the expression as written, and its tree.
#[derive(Clone, Debug, PartialEq, Serialize, JsonSchema)]
#[schemars(transform = crate::lowering::plain_references)]
pub struct Binding {
    /// The expression as the document writes it, with its `=`.
    pub expression: String,
    /// What the runtime evaluates.
    pub tree: Expression,
}

impl Binding {
    /// The binding of a text that starts with `=`, or `None` when it is not one the
    /// compiler can read.
    #[must_use]
    pub fn of(written: &str) -> Option<Self> {
        let body = written.strip_prefix('=')?;
        let tree = parse(body).ok()?.to_plan();
        Some(Self {
            expression: written.to_owned(),
            tree,
        })
    }
}

/// Evaluate an expression with the value of each signal, as the runtime does at a frame.
/// A comparison gives 1 when it holds and 0 when it does not. A signal `value` does not know
/// gives a value that is not a number, as a division by zero gives an infinity: the runtime
/// leaves out of the frame a part whose value is not a finite number.
///
/// ```
/// use lcl::expression::{evaluate, parse};
///
/// let none = |_: &str| None;
/// let value = |text: &str| evaluate(&parse(text).expect("an expression").to_plan(), &none);
/// assert_eq!(value("2 ^ 3 ^ 2"), 512.0); // `^` groups from the right
/// assert_eq!(value("-2 ^ 2"), -4.0); // and binds tighter than a minus sign
/// assert_eq!(value("if(3 > 2, 10, 20)"), 10.0);
/// assert_eq!(value("round(-2.5)"), -2.0);
/// assert!(value("1 / 0").is_infinite());
/// ```
#[must_use]
// Comparisons are exact, as they are in the runtime, which evaluates the same tree.
#[allow(clippy::float_cmp)]
pub fn evaluate(expression: &Expression, signal: &dyn Fn(&str) -> Option<f64>) -> f64 {
    match expression {
        Expression::Number { number } => *number,
        Expression::Signal { signal: name } => signal(name).unwrap_or(f64::NAN),
        Expression::Apply { op, args } => {
            let value = |at: usize| args.get(at).map_or(f64::NAN, |arg| evaluate(arg, signal));
            let truth = |holds: bool| if holds { 1.0 } else { 0.0 };
            match op.as_str() {
                "+" => value(0) + value(1),
                "-" => value(0) - value(1),
                "*" => value(0) * value(1),
                "/" => value(0) / value(1),
                "%" => value(0) % value(1),
                "^" => value(0).powf(value(1)),
                "neg" => -value(0),
                "<" => truth(value(0) < value(1)),
                "<=" => truth(value(0) <= value(1)),
                ">" => truth(value(0) > value(1)),
                ">=" => truth(value(0) >= value(1)),
                "==" => truth(value(0) == value(1)),
                "!=" => truth(value(0) != value(1)),
                "abs" => value(0).abs(),
                "atan2" => value(0).atan2(value(1)),
                "ceil" => value(0).ceil(),
                "clamp" => value(0).max(value(1)).min(value(2)),
                "cos" => value(0).cos(),
                "exp" => value(0).exp(),
                "floor" => value(0).floor(),
                "if" => {
                    if value(0) == 0.0 {
                        value(2)
                    } else {
                        value(1)
                    }
                }
                "lerp" => {
                    let start = value(0);
                    start + (value(1) - start) * value(2)
                }
                "ln" => value(0).ln(),
                "max" => (0..args.len()).map(value).fold(f64::NEG_INFINITY, f64::max),
                "min" => (0..args.len()).map(value).fold(f64::INFINITY, f64::min),
                "round" => (value(0) + 0.5).floor(),
                "sin" => value(0).sin(),
                "sqrt" => value(0).sqrt(),
                "tan" => value(0).tan(),
                _ => f64::NAN,
            }
        }
    }
}

// ---------------------------------------------------------------------- reading

/// An expression as read, with where each part is written, for the checks.
#[derive(Clone, Debug, PartialEq)]
pub struct Parsed {
    /// What the part is.
    pub kind: Kind,
    /// Where it is written, in bytes of the expression after its `=`.
    pub at: (usize, usize),
}

/// The kinds of the parts of a [`Parsed`] expression.
#[derive(Clone, Debug, PartialEq)]
pub enum Kind {
    /// A number.
    Number(f64),
    /// A name, which reads a signal.
    Name(String),
    /// A call of a function, with where its name is written.
    Call(String, (usize, usize), Vec<Parsed>),
    /// A minus sign before a value.
    Negate(Box<Parsed>),
    /// An operator between two values: `+ - * / % ^` or a comparison.
    Binary(&'static str, Box<Parsed>, Box<Parsed>),
}

impl Parsed {
    /// The tree the plan carries.
    #[must_use]
    pub fn to_plan(&self) -> Expression {
        match &self.kind {
            Kind::Number(number) => Expression::Number { number: *number },
            Kind::Name(name) => Expression::Signal {
                signal: name.clone(),
            },
            Kind::Call(name, _, args) => Expression::Apply {
                op: name.clone(),
                args: args.iter().map(Self::to_plan).collect(),
            },
            Kind::Negate(operand) => Expression::Apply {
                op: "neg".to_owned(),
                args: vec![operand.to_plan()],
            },
            Kind::Binary(op, left, right) => Expression::Apply {
                op: (*op).to_owned(),
                args: vec![left.to_plan(), right.to_plan()],
            },
        }
    }

    /// Every part, this one first, then its parts in the order written.
    fn walk<'a>(&'a self, visit: &mut impl FnMut(&'a Parsed)) {
        visit(self);
        match &self.kind {
            Kind::Number(_) | Kind::Name(_) => {}
            Kind::Call(_, _, args) => args.iter().for_each(|arg| arg.walk(visit)),
            Kind::Negate(operand) => operand.walk(visit),
            Kind::Binary(_, left, right) => {
                left.walk(visit);
                right.walk(visit);
            }
        }
    }
}

/// Why an expression cannot be read: what is wrong, and where in the expression.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct SyntaxError {
    /// The message, which says what to write instead.
    pub message: String,
    /// Where, in bytes of the expression after its `=`.
    pub at: (usize, usize),
}

#[derive(Clone, Debug, PartialEq)]
enum Token {
    Number(f64),
    Name(String),
    Symbol(&'static str),
}

const SYMBOLS: &[&str] = &[
    "<=", ">=", "==", "!=", "+", "-", "*", "/", "%", "^", "(", ")", ",", "<", ">",
];

/// A token and where it is written.
type Located = (Token, (usize, usize));

fn tokens(text: &str) -> Result<Vec<Located>, SyntaxError> {
    let bytes = text.as_bytes();
    let mut found = Vec::new();
    let mut at = 0;
    while at < bytes.len() {
        let byte = bytes[at];
        let start = at;
        if byte == b' ' {
            at += 1;
        } else if byte.is_ascii_digit()
            || (byte == b'.' && bytes.get(at + 1).is_some_and(u8::is_ascii_digit))
        {
            while at < bytes.len() && (bytes[at].is_ascii_digit() || bytes[at] == b'.') {
                at += 1;
            }
            let written = &text[start..at];
            let number = written
                .parse::<f64>()
                .ok()
                .filter(|_| !written.starts_with('.') && !written.ends_with('.'))
                .ok_or_else(|| SyntaxError {
                    message: format!(
                        "`{written}` is not a number. Write a number as `0.5` or `12`."
                    ),
                    at: (start, at),
                })?;
            found.push((Token::Number(number), (start, at)));
        } else if byte.is_ascii_lowercase() {
            while at < bytes.len()
                && (is_name_byte(bytes[at])
                    || (bytes[at] == b'-'
                        && bytes.get(at + 1).is_some_and(|next| is_name_byte(*next))))
            {
                at += 1;
            }
            if bytes.get(at) == Some(&b'.') {
                let mut end = at + 1;
                while end < bytes.len() && (is_name_byte(bytes[end]) || bytes[end] == b'-') {
                    end += 1;
                }
                let written = &text[start..end];
                return Err(SyntaxError {
                    message: format!(
                        "`{written}` reads a property of a part, which an expression cannot do in this version: it reads numbers and signals. Declare a signal for the value and read it."
                    ),
                    at: (start, end),
                });
            }
            found.push((Token::Name(text[start..at].to_owned()), (start, at)));
        } else if let Some(symbol) = SYMBOLS
            .iter()
            .find(|symbol| text[at..].starts_with(**symbol))
        {
            at += symbol.len();
            found.push((Token::Symbol(symbol), (start, at)));
        } else {
            let character = text[at..].chars().next().expect("a character");
            at += character.len_utf8();
            let advice = if character.is_uppercase() {
                " A name has lowercase letters, digits and hyphens."
            } else {
                " An expression holds numbers, names, `( )`, `,` and the operators `+ - * / % ^ < <= > >= == !=`."
            };
            return Err(SyntaxError {
                message: format!("`{character}` cannot be part of an expression.{advice}"),
                at: (start, at),
            });
        }
    }
    Ok(found)
}

fn is_name_byte(byte: u8) -> bool {
    byte.is_ascii_lowercase() || byte.is_ascii_digit()
}

/// Read an expression written after its `=`.
///
/// # Errors
///
/// A [`SyntaxError`] when the text is not an expression, nests deeper than [`MAX_DEPTH`],
/// chains comparisons, or reads a property.
pub fn parse(text: &str) -> Result<Parsed, SyntaxError> {
    let tokens = tokens(text)?;
    if tokens.len() > MAX_TOKENS {
        return Err(SyntaxError {
            message: format!(
                "This expression holds more than {MAX_TOKENS} numbers, names and signs, so it costs more than the {MAX_COST} operations a binding may cost. Write it more simply."
            ),
            at: (0, text.len()),
        });
    }
    if tokens.is_empty() {
        return Err(SyntaxError {
            message: "`=` starts an expression, and nothing follows it. Write a value after `=`, as `=h * 2`.".to_owned(),
            at: (0, text.len()),
        });
    }
    let mut reader = Reader {
        tokens: &tokens,
        next: 0,
        depth: 0,
        end: text.len(),
    };
    let parsed = reader.comparison()?;
    if let Some((token, at)) = tokens.get(reader.next) {
        let message = match token {
            Token::Symbol(")") => {
                "`)` closes a parenthesis that was not opened. Remove it, or open one with `(`."
                    .to_owned()
            }
            _ => format!(
                "`{}` follows a complete expression. Join the two with an operator, such as `+` or `*`.",
                written(token)
            ),
        };
        return Err(SyntaxError { message, at: *at });
    }
    Ok(parsed)
}

fn written(token: &Token) -> String {
    match token {
        Token::Number(number) => number.to_string(),
        Token::Name(name) => name.clone(),
        Token::Symbol(symbol) => (*symbol).to_owned(),
    }
}

struct Reader<'a> {
    tokens: &'a [Located],
    next: usize,
    depth: usize,
    end: usize,
}

impl Reader<'_> {
    fn symbol(&mut self, wanted: &[&'static str]) -> Option<(&'static str, (usize, usize))> {
        match self.tokens.get(self.next) {
            Some((Token::Symbol(symbol), at)) if wanted.contains(symbol) => {
                self.next += 1;
                Some((symbol, *at))
            }
            _ => None,
        }
    }

    fn deeper(&mut self, at: (usize, usize)) -> Result<(), SyntaxError> {
        self.depth += 1;
        if self.depth > MAX_DEPTH {
            return Err(SyntaxError {
                message: format!(
                    "This expression nests more than {MAX_DEPTH} levels deep. Split it into derived signals, each a part of it."
                ),
                at,
            });
        }
        Ok(())
    }

    fn comparison(&mut self) -> Result<Parsed, SyntaxError> {
        let left = self.sum()?;
        let Some((op, _)) = self.symbol(&["<", "<=", ">", ">=", "==", "!="]) else {
            return Ok(left);
        };
        let right = self.sum()?;
        if let Some((second, at)) = self.symbol(&["<", "<=", ">", ">=", "==", "!="]) {
            return Err(SyntaxError {
                message: format!(
                    "`{second}` compares a second time, and a comparison gives true or false, not a number to compare. Compare once."
                ),
                at,
            });
        }
        Ok(binary(op, left, right))
    }

    fn sum(&mut self) -> Result<Parsed, SyntaxError> {
        let mut left = self.product()?;
        while let Some((op, _)) = self.symbol(&["+", "-"]) {
            let right = self.product()?;
            left = binary(op, left, right);
        }
        Ok(left)
    }

    fn product(&mut self) -> Result<Parsed, SyntaxError> {
        let mut left = self.unary()?;
        while let Some((op, _)) = self.symbol(&["*", "/", "%"]) {
            let right = self.unary()?;
            left = binary(op, left, right);
        }
        Ok(left)
    }

    fn unary(&mut self) -> Result<Parsed, SyntaxError> {
        if let Some((_, at)) = self.symbol(&["-"]) {
            self.deeper(at)?;
            let operand = self.unary()?;
            self.depth -= 1;
            let end = operand.at.1;
            return Ok(Parsed {
                kind: Kind::Negate(Box::new(operand)),
                at: (at.0, end),
            });
        }
        self.power()
    }

    fn power(&mut self) -> Result<Parsed, SyntaxError> {
        let base = self.primary()?;
        let Some((_, at)) = self.symbol(&["^"]) else {
            return Ok(base);
        };
        self.deeper(at)?;
        // `^` groups from the right, and its exponent may have a minus sign: `2 ^ -1`.
        let exponent = self.unary()?;
        self.depth -= 1;
        Ok(binary("^", base, exponent))
    }

    fn primary(&mut self) -> Result<Parsed, SyntaxError> {
        let Some((token, at)) = self.tokens.get(self.next).cloned() else {
            return Err(SyntaxError {
                message: "The expression ends where a value is needed. Write a number, a signal or `(` after the operator.".to_owned(),
                at: (self.end, self.end),
            });
        };
        self.next += 1;
        match token {
            Token::Number(number) => Ok(Parsed {
                kind: Kind::Number(number),
                at,
            }),
            Token::Name(name) => {
                if self.symbol(&["("]).is_none() {
                    return Ok(Parsed {
                        kind: Kind::Name(name),
                        at,
                    });
                }
                self.deeper(at)?;
                let mut args = Vec::new();
                if self.symbol(&[")"]).is_none() {
                    loop {
                        args.push(self.comparison()?);
                        if self.symbol(&[","]).is_some() {
                            continue;
                        }
                        if self.symbol(&[")"]).is_some() {
                            break;
                        }
                        return Err(self.unclosed(at, &format!("the call of `{name}`")));
                    }
                }
                self.depth -= 1;
                let end = self.tokens[self.next - 1].1.1;
                Ok(Parsed {
                    kind: Kind::Call(name, at, args),
                    at: (at.0, end),
                })
            }
            Token::Symbol("(") => {
                self.deeper(at)?;
                let inner = self.comparison()?;
                if self.symbol(&[")"]).is_none() {
                    return Err(self.unclosed(at, ""));
                }
                self.depth -= 1;
                let end = self.tokens[self.next - 1].1.1;
                Ok(Parsed {
                    kind: inner.kind,
                    at: (at.0, end),
                })
            }
            Token::Symbol(symbol) => Err(SyntaxError {
                message: format!(
                    "`{symbol}` cannot come here, where a value is needed. Write a number, a signal or `(` before it."
                ),
                at,
            }),
        }
    }

    fn unclosed(&self, opened: (usize, usize), what: &str) -> SyntaxError {
        if let Some((token, at)) = self.tokens.get(self.next) {
            let found = written(token);
            let message = if what.is_empty() {
                format!(
                    "`{found}` comes where `)` closes the parenthesis. Join the two with an operator, or close it."
                )
            } else {
                format!("`{found}` comes where {what} goes on with `,` or ends with `)`.")
            };
            return SyntaxError { message, at: *at };
        }
        SyntaxError {
            message: "`(` is not closed. Close it with `)`.".to_owned(),
            at: opened,
        }
    }
}

fn binary(op: &'static str, left: Parsed, right: Parsed) -> Parsed {
    let at = (left.at.0, right.at.1);
    Parsed {
        kind: Kind::Binary(op, Box::new(left), Box::new(right)),
        at,
    }
}

// ---------------------------------------------------------------------- in a document

/// An expression written in a document: its text after the `=`, and where each byte of that
/// text is in the source, or where the whole scalar is when its text cannot be traced back.
#[derive(Clone, Debug)]
pub(crate) struct Written {
    /// The text after the `=`.
    pub body: String,
    /// The span of the scalar that holds it.
    pub span: Span,
    /// The offset in the source of each byte of `body`, and of its end, when the body is
    /// written as it is or, in XML, with references such as `&lt;` for some characters.
    offsets: Option<Vec<usize>>,
}

impl Written {
    /// The expression of a scalar that starts with `=`. In YAML the span of a quoted scalar
    /// starts at its quote; in XML the span of an attribute's value, or of one number of a
    /// point, starts inside the quotes of the attribute, at the `=`, and a reference such as
    /// `&lt;` stands for one character of the body.
    pub(crate) fn of(node: &Node, source: &str) -> Option<Self> {
        let scalar = node.scalar()?;
        let body = scalar.value.strip_prefix('=')?.to_owned();
        let start = node.span.start;
        let inside = match scalar.style {
            ScalarStyle::Plain => Some(start),
            ScalarStyle::SingleQuoted | ScalarStyle::DoubleQuoted => {
                let quoted = matches!(source.as_bytes().get(start), Some(b'"' | b'\''));
                Some(start + usize::from(quoted))
            }
            _ => None,
        };
        let offsets = inside.and_then(|inside| {
            let value = scalar.value.as_str();
            if source.get(inside..inside + value.len()) == Some(value) {
                return Some((inside + 1..=inside + value.len()).collect());
            }
            let raw = source.get(inside..node.span.end.max(inside))?;
            referenced(raw, value)
                .map(|offsets| offsets[1..].iter().map(|offset| inside + offset).collect())
        });
        Some(Self {
            body,
            span: node.span,
            offsets,
        })
    }

    /// Where a part of the body is in the source.
    pub(crate) fn span_of(&self, at: (usize, usize)) -> Span {
        self.offsets
            .as_ref()
            .and_then(|offsets| {
                let start = *offsets.get(at.0)?;
                let end = *offsets.get(at.1.max(at.0))?;
                Some(Span::new(start, end))
            })
            .unwrap_or(self.span)
    }

    /// Whether [`Written::span_of`] gives the place of each part rather than the scalar.
    fn traced(&self) -> bool {
        self.offsets.is_some()
    }
}

/// The offset in `raw` of each byte of the text it gives once its references of XML, such
/// as `&lt;` and `&#60;`, are replaced, and the offset of its end, when that text begins with
/// `value`; `None` when it does not. A character given by a reference has the offset of the
/// reference's `&`.
fn referenced(raw: &str, value: &str) -> Option<Vec<usize>> {
    let mut text = String::with_capacity(value.len());
    let mut offsets = Vec::with_capacity(value.len() + 1);
    let mut at = 0;
    while text.len() < value.len() && at < raw.len() {
        let rest = &raw[at..];
        let (character, length) = if rest.starts_with('&') {
            let end = rest.find(';')?;
            let character = match &rest[1..end] {
                "lt" => '<',
                "gt" => '>',
                "amp" => '&',
                "quot" => '"',
                "apos" => '\'',
                name => {
                    let number = match name.strip_prefix("#x") {
                        Some(hexadecimal) => u32::from_str_radix(hexadecimal, 16).ok(),
                        None => name
                            .strip_prefix('#')
                            .and_then(|decimal| decimal.parse().ok()),
                    };
                    number.and_then(char::from_u32)?
                }
            };
            (character, end + 1)
        } else {
            let character = rest.chars().next()?;
            (character, character.len_utf8())
        };
        offsets.extend(std::iter::repeat_n(at, character.len_utf8()));
        text.push(character);
        at += length;
    }
    offsets.push(at);
    (text == value).then_some(offsets)
}

/// The diagnostic `LCL-S040` of an expression that cannot be read, or `None`.
pub(crate) fn syntax(written: &Written) -> Option<Diagnostic> {
    let error = parse(&written.body).err()?;
    let span = if error.at.0 == error.at.1 && written.traced() {
        // The end of the expression: point at its last character.
        let end = written.span_of(error.at).end;
        Span::new(end.saturating_sub(1).max(written.span.start), end)
    } else {
        written.span_of(error.at)
    };
    Some(Diagnostic::error("LCL-S040", span, error.message))
}

/// The signals of a document: for each identifier, the expression of a derived one.
fn signals(root: &Node) -> HashMap<String, Option<String>> {
    let Some(model) = root.get("model") else {
        return HashMap::new();
    };
    model
        .get("signals")
        .and_then(Node::items)
        .unwrap_or(&[])
        .iter()
        .filter_map(|signal| {
            let id = signal.get("id")?.scalar()?.value.clone();
            let value = signal
                .get("value")
                .and_then(Node::scalar)
                .and_then(|scalar| scalar.value.strip_prefix('='))
                .map(str::to_owned);
            Some((id, value))
        })
        .collect()
}

/// The checks of the resolution pass: every name an expression reads is a signal of the
/// document (`LCL-R070`), and every function it calls is one of [`FUNCTIONS`] (`LCL-R071`).
pub(crate) fn resolve(tree: &SyntaxTree) -> Vec<Diagnostic> {
    let signals = signals(&tree.root);
    let mut diagnostics = Vec::new();
    for written in crate::schema::expressions(tree) {
        let Ok(parsed) = parse(&written.body) else {
            continue;
        };
        parsed.walk(&mut |part| match &part.kind {
            Kind::Name(name) if !signals.contains_key(name) => {
                diagnostics.push(unknown_name(
                    name,
                    written.span_of(part.at),
                    &signals,
                    tree.syntax,
                ));
            }
            Kind::Call(name, at, _) if function_named(name).is_none() => {
                let names = FUNCTIONS.iter().map(|function| function.name);
                let mut message = format!("`{name}` is not a function of an expression.");
                let nearest = crate::schema::nearest(name, names.clone());
                if let Some(nearest) = nearest {
                    let _ = write!(message, " Did you mean `{nearest}`?");
                }
                let all: Vec<&str> = names.collect();
                let _ = write!(message, " The functions are `{}`.", all.join("`, `"));
                diagnostics.push(Diagnostic::error("LCL-R071", written.span_of(*at), message));
                if let Some(nearest) = nearest {
                    diagnostics.last_mut().expect("just pushed").fix = Some(nearest.to_owned());
                }
            }
            _ => {}
        });
    }
    diagnostics
}

fn unknown_name(
    name: &str,
    span: Span,
    signals: &HashMap<String, Option<String>>,
    syntax: Syntax,
) -> Diagnostic {
    let mut message = format!("`{name}` is not a signal of this document.");
    let fix = if let Some(spaced) = split_by_minus(name, signals) {
        let _ = write!(
            message,
            " A minus sign between names has spaces around it, so `{name}` is one name. Write `{spaced}`."
        );
        Some(spaced)
    } else if let Some(nearest) = crate::schema::nearest(name, signals.keys().map(String::as_str)) {
        let _ = write!(message, " Did you mean `{nearest}`?");
        Some(nearest.to_owned())
    } else {
        message.push_str(match syntax {
            Syntax::Yaml => " Declare it under `model: signals:`, or read one that is declared.",
            Syntax::Xml => {
                " Declare it as a `<signal>` of the `<model>`, or read one that is declared."
            }
        });
        None
    };
    let mut diagnostic = Diagnostic::error("LCL-R070", span, message);
    diagnostic.fix = fix;
    diagnostic
}

/// `name` written again with spaces around the hyphens that are minus signs, when its parts
/// joined that way are each a signal or a number: `secant-end-x-10` is `secant-end-x - 10`.
fn split_by_minus(name: &str, signals: &HashMap<String, Option<String>>) -> Option<String> {
    let parts: Vec<&str> = name.split('-').collect();
    let readable = |from: usize, to: usize| {
        let joined = parts[from..to].join("-");
        signals.contains_key(&joined) || joined.parse::<f64>().is_ok()
    };
    // The fewest pieces that end at each part, and where the last piece starts.
    let mut fewest: Vec<Option<(usize, usize)>> = vec![None; parts.len() + 1];
    fewest[0] = Some((0, 0));
    for end in 1..=parts.len() {
        for start in 0..end {
            let Some((count, _)) = fewest[start] else {
                continue;
            };
            if readable(start, end) && fewest[end].is_none_or(|(best, _)| count + 1 < best) {
                fewest[end] = Some((count + 1, start));
            }
        }
    }
    let (count, _) = fewest[parts.len()]?;
    if count < 2 {
        return None;
    }
    let mut pieces = Vec::new();
    let mut end = parts.len();
    while end > 0 {
        let (_, start) = fewest[end].expect("a way to reach each end on the path");
        pieces.push(parts[start..end].join("-"));
        end = start;
    }
    pieces.reverse();
    Some(pieces.join(" - "))
}

/// What a part of an expression gives.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
enum Type {
    Number,
    Truth,
}

/// The checks of the semantic pass: each function is given the values it takes
/// (`LCL-V020`), each value is of the type its place needs (`LCL-V021`), and no expression
/// costs more than [`MAX_COST`] with the signals it reads (`LCL-V022`).
pub(crate) fn check(tree: &SyntaxTree) -> Vec<Diagnostic> {
    let signals = signals(&tree.root);
    let mut costs = HashMap::new();
    let mut diagnostics = Vec::new();
    for written in crate::schema::expressions(tree) {
        let Ok(parsed) = parse(&written.body) else {
            continue;
        };
        let before = diagnostics.len();
        parsed.walk(&mut |part| {
            if let Kind::Call(name, at, args) = &part.kind
                && let Some(diagnostic) = arity(name, args.len(), written.span_of(*at))
            {
                diagnostics.push(diagnostic);
            }
        });
        if diagnostics.len() > before {
            continue;
        }
        typed(&parsed, Type::Number, &written, &mut diagnostics);
        if diagnostics.len() > before {
            continue;
        }
        let mut visiting = Vec::new();
        let cost = cost_of(&parsed, &signals, &mut costs, &mut visiting);
        if cost > MAX_COST {
            diagnostics.push(Diagnostic::error(
                "LCL-V022",
                written.span,
                format!(
                    "This expression costs {cost} operations with the signals it reads, more than the {MAX_COST} a binding may cost, since the player evaluates it at every frame. Write it more simply."
                ),
            ));
        }
    }
    diagnostics
}

fn arity(name: &str, given: usize, span: Span) -> Option<Diagnostic> {
    let function = function_named(name)?;
    let fits = given >= function.fewest && function.most.is_none_or(|most| given <= most);
    if fits {
        return None;
    }
    let takes = match function.most {
        Some(most) if most == function.fewest => format!("{most} {}", values(most)),
        Some(most) => format!("from {} to {most} values", function.fewest),
        None => format!("{} or more values", function.fewest),
    };
    Some(Diagnostic::error(
        "LCL-V020",
        span,
        format!(
            "`{name}` takes {takes}, and is given {given}. Write it as `{}`.",
            function.form
        ),
    ))
}

fn values(count: usize) -> &'static str {
    if count == 1 { "value" } else { "values" }
}

/// Check that `part` gives `wanted`, and report the first part that does not.
fn typed(part: &Parsed, wanted: Type, written: &Written, diagnostics: &mut Vec<Diagnostic>) {
    let given = match &part.kind {
        Kind::Number(_) | Kind::Name(_) => Type::Number,
        Kind::Negate(operand) => {
            typed(operand, Type::Number, written, diagnostics);
            Type::Number
        }
        Kind::Binary(op, left, right) => {
            typed(left, Type::Number, written, diagnostics);
            typed(right, Type::Number, written, diagnostics);
            if matches!(*op, "<" | "<=" | ">" | ">=" | "==" | "!=") {
                Type::Truth
            } else {
                Type::Number
            }
        }
        Kind::Call(name, _, args) => {
            for (at, arg) in args.iter().enumerate() {
                let needed = if name == "if" && at == 0 {
                    Type::Truth
                } else {
                    Type::Number
                };
                typed(arg, needed, written, diagnostics);
            }
            Type::Number
        }
    };
    if given == wanted {
        return;
    }
    let text = &written.body[part.at.0..part.at.1];
    let message = match wanted {
        Type::Number => format!(
            "`{text}` is a comparison, which gives true or false, where a number is needed. Choose a number with it, as `if({text}, 1, 0)`."
        ),
        Type::Truth => format!(
            "`if` takes a comparison first, as `if(h > 1, 2, 3)`, and `{text}` is a number. Compare it, as `{text} > 0`."
        ),
    };
    diagnostics.push(Diagnostic::error(
        "LCL-V021",
        written.span_of(part.at),
        message,
    ));
}

/// The operations of an expression: one for each number, name, operator and call, and the
/// cost of each derived signal it reads, counted each time it is read.
fn cost_of(
    parsed: &Parsed,
    signals: &HashMap<String, Option<String>>,
    costs: &mut HashMap<String, usize>,
    visiting: &mut Vec<String>,
) -> usize {
    let mut cost: usize = 0;
    let mut read = Vec::new();
    parsed.walk(&mut |part| {
        cost = cost.saturating_add(1);
        if let Kind::Name(name) = &part.kind {
            read.push(name.clone());
        }
    });
    for name in read {
        cost = cost.saturating_add(signal_cost(&name, signals, costs, visiting));
    }
    cost
}

fn signal_cost(
    name: &str,
    signals: &HashMap<String, Option<String>>,
    costs: &mut HashMap<String, usize>,
    visiting: &mut Vec<String>,
) -> usize {
    if let Some(cost) = costs.get(name) {
        return *cost;
    }
    // A cycle is `LCL-V002`; it adds nothing here.
    if visiting.iter().any(|seen| seen == name) {
        return 0;
    }
    let Some(Some(body)) = signals.get(name) else {
        return 0;
    };
    let Ok(parsed) = parse(body) else {
        return 0;
    };
    visiting.push(name.to_owned());
    let cost = cost_of(&parsed, signals, costs, visiting);
    visiting.pop();
    costs.insert(name.to_owned(), cost);
    cost
}

#[cfg(test)]
// The values compared are exact in binary.
#[allow(clippy::float_cmp)]
mod tests {
    use super::*;

    fn value(text: &str, signals: &[(&str, f64)]) -> f64 {
        let tree = parse(text).expect("an expression").to_plan();
        evaluate(&tree, &|name| {
            signals
                .iter()
                .find(|(signal, _)| *signal == name)
                .map(|(_, value)| *value)
        })
    }

    #[test]
    fn operators_group_as_in_arithmetic() {
        assert_eq!(value("1 + 2 * 3", &[]), 7.0);
        assert_eq!(value("(1 + 2) * 3", &[]), 9.0);
        assert_eq!(value("10 - 4 - 3", &[]), 3.0);
        assert_eq!(value("12 / 3 / 2", &[]), 2.0);
        assert_eq!(value("7 % 4", &[]), 3.0);
        assert_eq!(value("2 ^ -1", &[]), 0.5);
        assert_eq!(value("- - 3", &[]), 3.0);
        assert_eq!(value("x-1 * 2", &[("x-1", 4.0)]), 8.0);
    }

    #[test]
    fn functions_give_their_values() {
        assert_eq!(value("clamp(5, 0, 3)", &[]), 3.0);
        assert_eq!(value("lerp(10, 20, 0.25)", &[]), 12.5);
        assert_eq!(value("max(1, 7, 3)", &[]), 7.0);
        assert_eq!(value("min(4, 2)", &[]), 2.0);
        assert_eq!(value("if(h <= 1, 1, 2)", &[("h", 1.0)]), 1.0);
        assert_eq!(value("round(2.5)", &[]), 3.0);
        assert!(value("unknown", &[]).is_nan());
    }

    #[test]
    fn what_cannot_be_read_says_where() {
        let error = |text: &str| parse(text).expect_err("refused");
        assert_eq!(error("").at, (0, 0));
        assert_eq!(
            error("h +").message,
            "The expression ends where a value is needed. Write a number, a signal or `(` after the operator."
        );
        assert_eq!(error("h h").at, (2, 3));
        assert_eq!(error("1 < h < 2").at, (6, 7));
        assert_eq!(error("origin.x + 1").at, (0, 8));
        assert_eq!(error("max(1 2)").at, (6, 7));
        assert_eq!(error("h)").at, (1, 2));
        assert_eq!(error("H").at, (0, 1));
        assert_eq!(error("1..2").at, (0, 4));
        assert!(
            error(&"(".repeat(40))
                .message
                .contains("nests more than 32")
        );
        assert!(parse(&format!("{}1{}", "(".repeat(31), ")".repeat(31))).is_ok());
        let long = vec!["h"; MAX_TOKENS / 2 + 1].join(" + ");
        assert!(error(&long).message.contains("more than 1000 numbers"));
        assert!(parse(&vec!["h"; MAX_TOKENS / 2].join(" + ")).is_ok());
    }

    #[test]
    fn the_reference_lists_every_function_and_no_other() {
        let page = std::fs::read_to_string(
            std::path::Path::new(env!("CARGO_MANIFEST_DIR"))
                .join("../../docs/reference/expressions.md"),
        )
        .expect("the reference reads");
        let rows: Vec<&str> = page
            .lines()
            .skip_while(|line| *line != "## The functions")
            .take_while(|line| *line != "## The types")
            .filter(|line| line.starts_with("| `"))
            .collect();
        let expected: Vec<String> = FUNCTIONS
            .iter()
            .map(|function| {
                format!(
                    "| `{}` | `{}` | {} |",
                    function.name, function.form, function.summary
                )
            })
            .collect();
        assert_eq!(rows, expected);
    }
}
