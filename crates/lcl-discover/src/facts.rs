//! The facts: what the analyzers read in a repository, in one vocabulary that no language
//! shapes (design 29, Contract 2).
//!
//! An analyzer turns a file into facts; the tracer, the recipes and the patterns of slides
//! read facts alone, so a new language is one new analyzer. Every fact carries the place it
//! rests on, a path and its lines, which becomes a record of evidence when a document cites
//! it. Comments are never read, and a literal of the code is kept only when it has the form
//! of a name, a code or a path ([`token`]), so a message of an error or an instruction
//! planted in a comment or a string never reaches a fact. The one text people wrote that a
//! fact keeps is the name of a test, in a field named `quoted` (design 29, Decision 7), which
//! a tool of an agent returns only when asked.
//!
//! ```
//! use lcl_discover::facts::token;
//! assert_eq!(token("authorized"), Some("authorized".to_owned()));
//! assert_eq!(token("/payments/{id}/capture"), Some("/payments/{id}/capture".to_owned()));
//! assert_eq!(token("@lonely-chart/studio"), Some("@lonely-chart/studio".to_owned()));
//! assert_eq!(token("A capture takes at most the authorized amount."), None);
//! // A token that has the form of a secret is left out too.
//! assert_eq!(token("lccanary_7f3a9c2e5b8d1f4a6c0e9b2d7a5f3c1e"), None);
//! ```

use schemars::JsonSchema;
use serde::Serialize;

/// The version of the form of the facts, raised when a key changes meaning.
pub const VERSION: u32 = 1;

/// The most characters of a text people wrote that a fact keeps in `quoted`.
pub const MOST_QUOTED: usize = 200;

/// The most characters of a literal kept in a fact.
pub const MOST_TOKEN: usize = 64;

/// A literal of the code kept in a fact, when it has the form of a name, a code or a path:
/// letters, digits and `_ . / : { } - @`, at most [`MOST_TOKEN`] characters, with no space.
/// Anything else, a sentence first, is left out; a token that looks like a secret too.
#[must_use]
pub fn token(text: &str) -> Option<String> {
    (!text.is_empty()
        && text.chars().count() <= MOST_TOKEN
        && text
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || "_./:{}-@".contains(c))
        && crate::secrets::found(text).is_none())
    .then(|| text.to_owned())
}

/// Where a fact rests: a file and its lines, from 1.
#[derive(Debug, Clone, PartialEq, Eq, PartialOrd, Ord, Hash, Serialize, JsonSchema)]
pub struct Place {
    /// The path from the repository's folder, with `/`.
    pub path: String,
    /// The first line.
    pub line: usize,
    /// The last line.
    pub end: usize,
}

/// A part of the project that a manifest, a folder or an author names.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Component {
    /// Its identifier among the facts.
    pub id: String,
    /// Its name, as the manifest gives it.
    pub name: String,
    /// What it is.
    pub kind: ComponentKind,
    /// What named it.
    pub from: From,
    /// The folder it holds, with `/`; `.` for the repository's folder.
    pub folder: String,
    /// The names of the packages it depends on, as its manifest lists them.
    pub dependencies: Vec<String>,
    /// The analyzer that gave it.
    pub analyzer: &'static str,
    /// Where it rests.
    pub place: Place,
}

/// What a component is.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum ComponentKind {
    /// Code that runs and answers.
    Service,
    /// Code that others call.
    Library,
    /// A page a person sees.
    Page,
    /// Where data is kept.
    Store,
    /// A system outside the repository.
    Outside,
}

/// What named a component, a store or a system outside.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum From {
    /// A manifest of a build.
    Manifest,
    /// A folder of the repository.
    Folder,
    /// A table of known libraries an analyzer carries.
    Library,
    /// An author, through an override.
    Override,
}

/// A file of code.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Module {
    /// Its path.
    pub path: String,
    /// The component that holds it, by identifier.
    pub component: Option<String>,
    /// Its language.
    pub language: &'static str,
    /// Whether it is a file of tests.
    pub test: bool,
}

/// A function, a method, a class or a function with no name.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Symbol {
    /// Its identifier: `<path>#<name>`, `<path>#<Class>.<method>`, or
    /// `<path>#anonymous@<line>:<column>`.
    pub id: String,
    /// Its name; for a method, `<Class>.<method>`.
    pub name: String,
    /// The path of its module.
    pub module: String,
    /// What it is.
    pub kind: SymbolKind,
    /// Whether its module exports it, or the class that holds it.
    pub exported: bool,
    /// Its parameters, in order.
    pub parameters: Vec<Parameter>,
    /// The type it returns, when the code writes one that is a name.
    pub returns: Option<String>,
    /// The symbol that holds it: the class of a method, the function of a function with no
    /// name.
    pub within: Option<String>,
    /// The analyzer that gave it.
    pub analyzer: &'static str,
    /// Where it rests.
    pub place: Place,
}

/// What a symbol is.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum SymbolKind {
    /// A function with a name.
    Function,
    /// A method of a class.
    Method,
    /// A class.
    Class,
    /// A function with no name, such as a callback.
    Anonymous,
}

/// A parameter of a symbol.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Parameter {
    /// Its name.
    pub name: String,
    /// Its type, when the code writes one that is a name.
    #[serde(rename = "type")]
    pub kind: Option<String>,
}

/// One place where code calls code.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Call {
    /// Its identifier: `<path>:<line>:<column>`, with a `~<n>` after it for a second call
    /// the same place gives, such as a callback.
    pub id: String,
    /// The symbol whose body holds it.
    #[serde(rename = "in")]
    pub within: String,
    /// The name called: a function, or the property of a member.
    pub callee: String,
    /// What the member is called on, as written, when it is a name or a chain of names:
    /// `store`, `this.#payments`.
    pub receiver: Option<String>,
    /// The arguments, in order.
    pub arguments: Vec<Argument>,
    /// How the code calls.
    pub kind: CallKind,
    /// What it reaches, once the analyzer linked the names.
    pub target: Target,
    /// The blocks that hold it, from the body of its symbol in: a `then` of an `if`, an
    /// `else`, a case of a `switch`. The tracer reads them to know which calls share a branch.
    pub blocks: Vec<u32>,
    /// The order it is evaluated in, among the calls of its file: the offset of the end of
    /// its expression, so a call inside the arguments of another comes first
    /// (`createPayment(store.nextId())` calls `nextId` first). A function passed as a value
    /// has the order of the call it is passed to.
    pub order: usize,
    /// The analyzer that gave it.
    pub analyzer: &'static str,
    /// Where it rests.
    pub place: Place,
}

/// How code calls.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum CallKind {
    /// By a name: `capturePayment(payment)`.
    Direct,
    /// On a value: `store.save(payment)`.
    Member,
    /// A class made with `new`.
    Constructor,
    /// A function passed as a value, which the one that receives it calls:
    /// `.catch(answerError)`.
    Callback,
}

/// What a call reaches.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case", tag = "kind", content = "name")]
pub enum Target {
    /// A symbol of the repository, by identifier.
    Symbol(String),
    /// A function of a package or of the language, by the name it is called by:
    /// `node:http.createServer`, `JSON.parse`.
    Library(String),
    /// Nothing the analyzer could resolve.
    Unresolved,
}

/// An argument of a call.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case", tag = "kind", content = "value")]
pub enum Argument {
    /// A literal string that has the form of a token ([`token`]).
    Text(String),
    /// A literal number, as written.
    Number(String),
    /// A name or a chain of names: `payment`, `body.amount`.
    Name(String),
    /// A function written in place, by the identifier of its symbol.
    Function(String),
    /// A string made of literal parts and values: each value written `*`, as
    /// `/payments/*/capture`.
    Pattern(String),
    /// Anything else.
    Other,
}

/// A place where something enters the system.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Entry {
    /// Its identifier.
    pub id: String,
    /// What enters.
    pub kind: EntryKind,
    /// The method of a request of HTTP.
    pub method: Option<String>,
    /// The path of a request, as a template: `/payments/{id}/capture`.
    pub path: Option<String>,
    /// Its name: an `operationId`, a command, a topic.
    pub name: Option<String>,
    /// The symbol that handles it, when the code names one.
    pub handler: Option<String>,
    /// What declares it.
    pub declared_by: DeclaredBy,
    /// The analyzer that gave it.
    pub analyzer: &'static str,
    /// Where it rests.
    pub place: Place,
}

/// What enters.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum EntryKind {
    /// A request of HTTP; with no method and no path, every request a server receives.
    Http,
    /// A command of a command line.
    Command,
    /// A message of a topic.
    Message,
    /// A job a schedule starts.
    Job,
    /// An event of a page.
    Event,
}

/// What declares an entry point.
#[derive(Debug, Clone, Copy, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case")]
pub enum DeclaredBy {
    /// The code, such as a route a framework registers.
    Code,
    /// An interface description, such as an operation of `OpenAPI`.
    Description,
}

/// A `switch` on a value, or a chain of comparisons of one value with literals.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Dispatch {
    /// Its identifier.
    pub id: String,
    /// The symbol whose body holds it.
    #[serde(rename = "in")]
    pub within: String,
    /// The value switched on, as written, when it is a name or a chain of names.
    pub on: Option<String>,
    /// Each case with a literal value.
    pub cases: Vec<Case>,
    /// The analyzer that gave it.
    pub analyzer: &'static str,
    /// Where it rests.
    pub place: Place,
}

/// A case of a dispatch.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Case {
    /// The literal value, when it is a token.
    pub value: String,
    /// The block of the case, which the calls it holds name in their `blocks`.
    pub block: u32,
    /// Its line.
    pub line: usize,
}

/// A condition that stops or turns a path: `if (...) throw ...`, `if (...) return ...`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Guard {
    /// Its identifier.
    pub id: String,
    /// The symbol whose body holds it.
    #[serde(rename = "in")]
    pub within: String,
    /// The names and chains of names the condition reads.
    pub reads: Vec<String>,
    /// The comparison the condition makes, when it is one of a name with a literal or a name.
    pub compares: Option<Comparison>,
    /// What happens when the condition holds.
    pub outcome: Outcome,
    /// The block the condition opens, which the calls and transitions it holds name.
    pub block: u32,
    /// The blocks that hold the condition.
    pub blocks: Vec<u32>,
    /// The analyzer that gave it.
    pub analyzer: &'static str,
    /// Where it rests.
    pub place: Place,
}

/// A comparison of a condition.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Comparison {
    /// The left side: a name or a chain of names.
    pub left: String,
    /// The operator, as written: `===`, `!==`, `>`, `instanceof`.
    pub operator: String,
    /// The right side.
    pub right: Argument,
}

/// What a guard does when its condition holds.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
#[serde(rename_all = "kebab-case", tag = "kind")]
pub enum Outcome {
    /// The path ends in an error: thrown, or returned by a call of a function that builds
    /// one.
    Error {
        /// The class thrown, or the function called to build the answer.
        error: Option<String>,
        /// The first token among its arguments: `invalid_transition`, `not_found`.
        code: Option<String>,
        /// The status of HTTP among its arguments, when there is a number from 100 to 599.
        status: Option<u16>,
    },
    /// The path ends early with a value, not an error: `return { ...payment, status:
    /// "failed" }`.
    Branch,
}

/// A field of a record set to a literal: `{ ...payment, status: "captured" }`.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Transition {
    /// Its identifier.
    pub id: String,
    /// The symbol whose body holds it.
    #[serde(rename = "in")]
    pub within: String,
    /// The type of the record, when the code says it: the type the function returns.
    pub owner: Option<String>,
    /// The field.
    pub field: String,
    /// The value the field must hold before, when a guard of the same function fixes it:
    /// one that throws unless the field equals a literal, directly or through a function
    /// called with that literal (`requireStatus(payment, "authorized", ...)`).
    pub from: Option<String>,
    /// The value it takes.
    pub to: String,
    /// The line of the condition it takes the value under, when it is inside an `if` or a
    /// conditional expression.
    pub when: Option<usize>,
    /// The blocks that hold it.
    pub blocks: Vec<u32>,
    /// The analyzer that gave it.
    pub analyzer: &'static str,
    /// Where it rests.
    pub place: Place,
}

/// A function that turns errors into answers.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Catch {
    /// Its identifier.
    pub id: String,
    /// The symbol it is.
    #[serde(rename = "in")]
    pub within: String,
    /// Each kind of error and the answers it gives.
    pub cases: Vec<CatchCase>,
    /// The analyzer that gave it.
    pub analyzer: &'static str,
    /// Where it rests.
    pub place: Place,
}

/// One kind of error a catch answers.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct CatchCase {
    /// The class of the error, or `null` for every other error.
    pub error: Option<String>,
    /// The statuses of HTTP it answers with.
    pub answers: Vec<u16>,
    /// Its line.
    pub line: usize,
}

/// A call that keeps data, or that reaches a system outside, by a library an analyzer knows.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Reach {
    /// Its identifier.
    pub id: String,
    /// The call.
    pub call: String,
    /// What it reaches: the library and what it names.
    pub target: String,
    /// What named it.
    pub from: From,
    /// The analyzer that gave it.
    pub analyzer: &'static str,
    /// Where it rests.
    pub place: Place,
}

/// A test.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct TestFact {
    /// Its identifier.
    pub id: String,
    /// The names of its groups, then its own, as written: text people wrote, held apart in
    /// a field named `quoted` (design 29, Decision 7), cleaned of the characters that hide
    /// or reorder text, at most 200 characters each.
    pub quoted: Vec<String>,
    /// The symbols it calls, through the functions of its own file.
    pub covers: Vec<String>,
    /// The requests it makes through an interface: a method and a pattern of the path.
    pub requests: Vec<Request>,
    /// The analyzer that gave it.
    pub analyzer: &'static str,
    /// Where it rests.
    pub place: Place,
}

/// A request a test makes.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Request {
    /// The method.
    pub method: String,
    /// The path, each value written `*`.
    pub path: String,
}

/// A page of documents that names a component.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Documented {
    /// The component, by identifier.
    pub component: String,
    /// The analyzer that gave it.
    pub analyzer: &'static str,
    /// Where it rests: the heading.
    pub place: Place,
}

/// A type of record the code declares: an interface, or an alias of an object type, with its
/// fields. The recipe `record` draws the one the flows change.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Type {
    /// `<path>#<name>`.
    pub id: String,
    /// Its name, as `Payment`.
    pub name: String,
    /// Its fields, in the order they are declared.
    pub fields: Vec<Field>,
    /// The analyzer that gave it.
    pub analyzer: &'static str,
    /// Where it is declared.
    pub place: Place,
}

/// A field of a [`Type`].
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Field {
    /// Its name, as `status`.
    pub name: String,
    /// The type it names, when it names one by a name, as `Money` or `PaymentStatus`.
    #[serde(rename = "type")]
    pub kind: Option<String>,
    /// Whether it may be left out (`?`).
    pub optional: bool,
}

/// Code of another language written inside a string, which no analyzer reads: a gap of the
/// coverage, such as the script of a page the server sends.
#[derive(Debug, Clone, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Embedded {
    /// The language: `javascript` for a `<script>` element, `sql` for a statement.
    pub language: &'static str,
    /// The symbol whose body holds it, or `<path>#` for the top of the file.
    #[serde(rename = "in")]
    pub within: String,
    /// The analyzer that gave it.
    pub analyzer: &'static str,
    /// Where it rests: the string.
    pub place: Place,
}

/// Every fact of a repository (design 29, Contract 2).
#[derive(Debug, Clone, Default, PartialEq, Eq, Serialize, JsonSchema)]
pub struct Facts {
    /// The version of this form, [`VERSION`].
    pub version: u32,
    /// The identifier of the repository.
    pub repository: String,
    /// The commit the facts were read at.
    pub revision: String,
    /// The components.
    pub components: Vec<Component>,
    /// The files of code.
    pub modules: Vec<Module>,
    /// The functions, methods and classes.
    pub symbols: Vec<Symbol>,
    /// The places where code calls code.
    pub calls: Vec<Call>,
    /// The entry points.
    pub entries: Vec<Entry>,
    /// The dispatches.
    pub dispatches: Vec<Dispatch>,
    /// The guards.
    pub guards: Vec<Guard>,
    /// The transitions.
    pub transitions: Vec<Transition>,
    /// The catches.
    pub catches: Vec<Catch>,
    /// The calls that keep data.
    pub stores: Vec<Reach>,
    /// The calls that reach a system outside.
    pub outsides: Vec<Reach>,
    /// The tests.
    pub tests: Vec<TestFact>,
    /// The pages that name a component.
    pub documented: Vec<Documented>,
    /// The code written inside strings, which no analyzer reads.
    pub embedded: Vec<Embedded>,
    /// The types of record the code declares.
    pub types: Vec<Type>,
}

impl Facts {
    /// The facts as JSON, in the form `discovery.schema.json` gives them under `Facts`.
    ///
    /// # Panics
    ///
    /// Never: every value of the facts has a form of JSON.
    #[must_use]
    pub fn to_json(&self) -> String {
        let mut text = serde_json::to_string_pretty(self).expect("facts are JSON");
        text.push('\n');
        text
    }

    /// The symbol of an identifier.
    #[must_use]
    pub fn symbol(&self, id: &str) -> Option<&Symbol> {
        self.symbols.iter().find(|symbol| symbol.id == id)
    }

    /// Sort every list by place, so the facts of one revision are the same, byte for byte.
    pub fn sort(&mut self) {
        self.components
            .sort_by(|a, b| a.place.cmp(&b.place).then(a.id.cmp(&b.id)));
        self.modules.sort_by(|a, b| a.path.cmp(&b.path));
        self.symbols
            .sort_by(|a, b| a.place.cmp(&b.place).then(a.id.cmp(&b.id)));
        self.calls
            .sort_by(|a, b| a.place.cmp(&b.place).then(a.id.cmp(&b.id)));
        self.entries
            .sort_by(|a, b| a.place.cmp(&b.place).then(a.id.cmp(&b.id)));
        self.dispatches.sort_by(|a, b| a.place.cmp(&b.place));
        self.guards
            .sort_by(|a, b| a.place.cmp(&b.place).then(a.id.cmp(&b.id)));
        self.transitions
            .sort_by(|a, b| a.place.cmp(&b.place).then(a.id.cmp(&b.id)));
        self.catches.sort_by(|a, b| a.place.cmp(&b.place));
        self.stores.sort_by(|a, b| a.place.cmp(&b.place));
        self.outsides.sort_by(|a, b| a.place.cmp(&b.place));
        self.tests.sort_by(|a, b| a.place.cmp(&b.place));
        self.documented.sort_by(|a, b| a.place.cmp(&b.place));
        self.embedded.sort_by(|a, b| a.place.cmp(&b.place));
        self.types.sort_by(|a, b| a.place.cmp(&b.place));
    }
}
