//! The analyzer of TypeScript: each file read with Tree-sitter into symbols, call sites,
//! dispatches, guards, transitions, catches and tests, then the names linked across files
//! through their relative imports (design 29, Decision 2).
//!
//! The tree is walked with an explicit stack, never by recursion, so a deeply nested file
//! cannot overflow the stack. Comments are never read, and a literal enters a fact only when
//! it has the form of a token ([`crate::facts::token`]).

use std::collections::{BTreeMap, BTreeSet};
use std::rc::Rc;

use tree_sitter::{Node, Tree};

use super::{Analyzer, Budget};
use crate::facts::{
    Argument, Call, CallKind, Case, Catch, CatchCase, Comparison, DeclaredBy, Dispatch, Entry,
    EntryKind, Facts, From, Guard, Module, Outcome, Parameter, Place, Reach, Request, Symbol,
    SymbolKind, Target, TestFact, Transition, token,
};
use crate::sweep;
use crate::typescript::{self as legacy, Unread};

/// The name of this analyzer in the inventory.
pub const NAME: &str = "typescript";

/// The functions and classes of the language and of Node.js that a name reaches with no
/// import: a call to one is a call to a library, not a gap.
const GLOBALS: &[&str] = &[
    "Array",
    "ArrayBuffer",
    "BigInt",
    "Boolean",
    "Buffer",
    "Date",
    "Error",
    "EvalError",
    "Intl",
    "JSON",
    "Map",
    "Math",
    "Number",
    "Object",
    "Promise",
    "Proxy",
    "RangeError",
    "Reflect",
    "RegExp",
    "Set",
    "String",
    "Symbol",
    "SyntaxError",
    "TypeError",
    "URL",
    "URLSearchParams",
    "WeakMap",
    "WeakSet",
    "AbortController",
    "TextDecoder",
    "TextEncoder",
    "atob",
    "btoa",
    "clearInterval",
    "clearTimeout",
    "console",
    "decodeURIComponent",
    "encodeURIComponent",
    "fetch",
    "isFinite",
    "isNaN",
    "parseFloat",
    "parseInt",
    "process",
    "queueMicrotask",
    "require",
    "setInterval",
    "setTimeout",
    "structuredClone",
    "super",
    "document",
    "window",
    "globalThis",
    "Headers",
    "Request",
    "Response",
    "FormData",
    "crypto",
    "performance",
];

/// Packages whose calls keep data.
const STORES: &[&str] = &[
    "pg",
    "mysql",
    "mysql2",
    "mongodb",
    "mongoose",
    "redis",
    "ioredis",
    "@prisma/client",
    "sqlite3",
    "better-sqlite3",
    "node:sqlite",
    "knex",
    "typeorm",
    "sequelize",
    "drizzle-orm",
    "@aws-sdk/client-dynamodb",
    "@aws-sdk/client-s3",
    "@aws-sdk/lib-dynamodb",
    "@google-cloud/firestore",
    "@google-cloud/storage",
    "firebase-admin",
    "node:fs",
    "fs",
    "node:fs/promises",
    "fs/promises",
];

/// Packages whose calls reach a system outside.
const OUTSIDES: &[&str] = &[
    "axios",
    "node-fetch",
    "got",
    "undici",
    "superagent",
    "stripe",
    "@sendgrid/mail",
    "nodemailer",
    "twilio",
    "@slack/web-api",
    "openai",
    "@anthropic-ai/sdk",
    "kafkajs",
    "amqplib",
    "@aws-sdk/client-sqs",
    "@aws-sdk/client-sns",
    "@google-cloud/pubsub",
    "node:https",
    "https",
];

/// The methods of HTTP a framework registers a route with.
const ROUTE_METHODS: &[&str] = &["get", "post", "put", "patch", "delete", "options", "head"];

/// What the analyzer kept of one file, to link it.
#[derive(Debug, Default)]
struct Read {
    /// Each name imported: its local name, the name in the other module, and the module.
    imports: Vec<(String, String, String)>,
    /// The names declared at the top of the file, by symbol.
    top: BTreeMap<String, String>,
    /// The spans of the tests of the file, with their names and lines.
    tests: Vec<(Vec<String>, usize, usize)>,
    /// The variables whose type is known, by the symbol whose body declares them.
    types: BTreeMap<(String, String), Typed>,
    /// The type of each field of a class or an interface whose type is known, by the name of
    /// the class or interface and the field.
    fields: BTreeMap<(String, String), String>,
    /// The names of the classes, interfaces and aliases of types the file declares.
    declared: BTreeSet<String>,
}

/// What the type of a variable is known from.
#[derive(Debug, Clone)]
enum Typed {
    /// A type the code names: an annotation, or the class a value is made by with `new`.
    Named(String),
    /// The type the function a value is the result of returns: `const app = createApp()`.
    ReturnOf(String),
}

/// A type, once known: one a file of the repository declares, or one of a library.
#[derive(Debug, Clone)]
enum Type {
    /// The file that declares it and its name there.
    Repository(String, String),
    /// A class of a package or of the language, by the name it is called by.
    Library(String),
}

/// The analyzer of TypeScript. It keeps the legacy reading of each file, which the first
/// story of discovery is built from, beside the facts.
#[derive(Debug, Default)]
pub struct TypeScript {
    /// The legacy reading of each file read, by path.
    pub files: BTreeMap<String, legacy::File>,
    /// The files read with a part the parser could not read.
    pub broken: Vec<String>,
    /// What each file read keeps for the link.
    read: BTreeMap<String, Read>,
}

impl Analyzer for TypeScript {
    fn name(&self) -> &'static str {
        NAME
    }

    fn claims(&self, file: &sweep::File) -> bool {
        crate::is_typescript(&file.path)
    }

    fn read(
        &mut self,
        file: &sweep::File,
        text: &str,
        facts: &mut Facts,
        budget: &mut Budget,
    ) -> Result<(), Unread> {
        let (tree, legacy) = legacy::parse(text.as_bytes(), budget.parse_time)?;
        if legacy.broken {
            self.broken.push(file.path.clone());
        }
        let nodes = tree.root_node().descendant_count();
        if !budget.take_nodes(nodes) {
            return Err(Unread::Budget);
        }
        let of_tests = file.kind == sweep::Kind::Test;
        let read = walk(&tree, text.as_bytes(), &file.path, of_tests, facts);
        facts.modules.push(Module {
            path: file.path.clone(),
            component: None,
            language: "typescript",
            test: of_tests,
        });
        self.files.insert(file.path.clone(), legacy);
        self.read.insert(file.path.clone(), read);
        Ok(())
    }

    fn link(&mut self, facts: &mut Facts) {
        link(&self.read, facts);
    }
}

/// What a node's children are read under.
#[derive(Debug, Clone)]
struct Context {
    symbol: Rc<str>,
    class: Option<Rc<str>>,
    returns: Option<Rc<str>>,
    blocks: Rc<Vec<u32>>,
    when: Option<usize>,
}

fn line(node: Node<'_>) -> usize {
    node.start_position().row + 1
}

fn end_line(node: Node<'_>) -> usize {
    let end = node.end_position();
    if end.column == 0 && end.row > node.start_position().row {
        end.row
    } else {
        end.row + 1
    }
}

fn text_of<'a>(node: Node<'_>, text: &'a [u8]) -> &'a str {
    node.utf8_text(text).unwrap_or_default()
}

fn place(path: &str, node: Node<'_>) -> Place {
    Place {
        path: path.to_owned(),
        line: line(node),
        end: end_line(node),
    }
}

/// A name or a chain of names, as written: `store`, `this.#payments`, `body.amount`.
fn chain(node: Node<'_>, text: &[u8]) -> Option<String> {
    let mut parts = Vec::new();
    let mut here = node;
    loop {
        match here.kind() {
            "identifier" | "this" | "property_identifier" | "private_property_identifier" => {
                parts.push(text_of(here, text).to_owned());
                break;
            }
            "member_expression" => {
                let property = here.child_by_field_name("property")?;
                parts.push(text_of(property, text).to_owned());
                here = here.child_by_field_name("object")?;
            }
            "non_null_expression" | "parenthesized_expression" => {
                here = here.named_child(0)?;
            }
            _ => return None,
        }
        if parts.len() > 8 {
            return None;
        }
    }
    parts.reverse();
    let joined = parts.join(".");
    (joined.len() <= 128).then_some(joined)
}

/// The text of a string literal, or of a template with no substitution.
fn literal(node: Node<'_>, text: &[u8]) -> Option<String> {
    match node.kind() {
        "string" => {
            let raw = text_of(node, text);
            raw.get(1..raw.len().saturating_sub(1)).map(str::to_owned)
        }
        "template_string" => {
            let raw = text_of(node, text);
            let inner = raw.get(1..raw.len().saturating_sub(1))?;
            (!inner.contains("${")).then(|| inner.to_owned())
        }
        _ => None,
    }
}

/// A string made of literal parts and values, each value written `*`: `"/payments/" + id`.
fn pattern(node: Node<'_>, text: &[u8]) -> Option<String> {
    match node.kind() {
        "binary_expression" => {
            let operator = node.child_by_field_name("operator")?;
            if text_of(operator, text) != "+" {
                return None;
            }
            let left = node.child_by_field_name("left")?;
            let right = node.child_by_field_name("right")?;
            let part = |n: Node<'_>| {
                literal(n, text)
                    .or_else(|| pattern(n, text))
                    .unwrap_or_else(|| "*".to_owned())
            };
            let joined = format!("{}{}", part(left), part(right));
            joined.contains('/').then_some(joined)
        }
        "template_string" => {
            let mut out = String::new();
            let mut cursor = node.walk();
            for part in node.named_children(&mut cursor) {
                match part.kind() {
                    "string_fragment" => out.push_str(text_of(part, text)),
                    "template_substitution" => out.push('*'),
                    _ => {}
                }
            }
            out.contains('/').then_some(out)
        }
        _ => None,
    }
}

/// The type a type annotation names, when it is a name: `Payment`, `PaymentStore`.
fn type_name(node: Option<Node<'_>>, text: &[u8]) -> Option<String> {
    let node = node?;
    let inner = if node.kind() == "type_annotation" {
        node.named_child(0)?
    } else {
        node
    };
    match inner.kind() {
        "type_identifier" => Some(text_of(inner, text).to_owned()),
        "generic_type" => {
            let name = inner.child_by_field_name("name")?;
            let name = text_of(name, text);
            // A promise of a type is the type, for the record it gives.
            if name == "Promise" {
                let arguments = inner.child_by_field_name("type_arguments")?;
                return type_name(arguments.named_child(0), text);
            }
            Some(name.to_owned())
        }
        _ => None,
    }
}

fn anonymous_id(path: &str, node: Node<'_>) -> String {
    format!(
        "{path}#anonymous@{}:{}",
        line(node),
        node.start_position().column + 1
    )
}

fn is_function(node: Node<'_>) -> bool {
    matches!(
        node.kind(),
        "arrow_function" | "function_expression" | "function" | "generator_function"
    )
}

fn argument(node: Node<'_>, path: &str, text: &[u8]) -> Argument {
    match node.kind() {
        "string" | "template_string" => {
            if let Some(value) = literal(node, text) {
                return token(&value).map_or(Argument::Other, Argument::Text);
            }
            pattern(node, text)
                .and_then(|p| token(&p.replace('*', "{}")).map(|_| p))
                .map_or(Argument::Other, Argument::Pattern)
        }
        "number" => Argument::Number(text_of(node, text).to_owned()),
        "binary_expression" => pattern(node, text)
            .and_then(|p| token(&p.replace('*', "{}")).map(|_| p))
            .map_or(Argument::Other, Argument::Pattern),
        _ if is_function(node) => Argument::Function(anonymous_id(path, node)),
        _ => chain(node, text).map_or(Argument::Other, Argument::Name),
    }
}

/// The numbers from 100 to 599 under a node: the statuses of HTTP it may answer with.
fn statuses(node: Node<'_>, text: &[u8]) -> Vec<u16> {
    let mut out = Vec::new();
    let mut stack = vec![node];
    while let Some(here) = stack.pop() {
        if is_function(here) {
            continue;
        }
        if here.kind() == "number"
            && let Ok(value) = text_of(here, text).parse::<u16>()
            && (100..600).contains(&value)
            && !out.contains(&value)
        {
            out.push(value);
        }
        let mut cursor = here.walk();
        let children: Vec<Node<'_>> = here.named_children(&mut cursor).collect();
        stack.extend(children.into_iter().rev());
    }
    out
}

/// The statement that ends a block early, when it is the last of the block or the block is
/// one statement: a `return` or a `throw`.
fn exit(node: Node<'_>) -> Option<Node<'_>> {
    match node.kind() {
        "return_statement" | "throw_statement" => Some(node),
        "statement_block" => {
            let mut cursor = node.walk();
            node.named_children(&mut cursor)
                .filter(|n| n.kind() != "comment")
                .last()
                .filter(|n| matches!(n.kind(), "return_statement" | "throw_statement"))
        }
        _ => None,
    }
}

/// What an exit does.
fn outcome(exit: Node<'_>, text: &[u8]) -> Outcome {
    let value = exit.named_child(0);
    if exit.kind() == "throw_statement" {
        let (error, arguments) = match value {
            Some(v) if v.kind() == "new_expression" => (
                v.child_by_field_name("constructor")
                    .map(|c| text_of(c, text).to_owned()),
                v.child_by_field_name("arguments"),
            ),
            _ => (None, None),
        };
        return error_outcome(error, arguments, text);
    }
    match value {
        Some(v) if v.kind() == "call_expression" => {
            let error = v
                .child_by_field_name("function")
                .and_then(|f| chain(f, text));
            let arguments = v.child_by_field_name("arguments");
            let status = arguments.and_then(|a| statuses(a, text).first().copied());
            if status.is_some_and(|s| s >= 400) {
                error_outcome(error, arguments, text)
            } else {
                Outcome::Branch
            }
        }
        Some(v) if v.kind() == "object" => {
            let status = object_status(v, text);
            if status.is_some_and(|s| s >= 400) {
                Outcome::Error {
                    error: None,
                    code: None,
                    status,
                }
            } else {
                Outcome::Branch
            }
        }
        _ => Outcome::Branch,
    }
}

fn object_status(object: Node<'_>, text: &[u8]) -> Option<u16> {
    let mut cursor = object.walk();
    for pair in object.named_children(&mut cursor) {
        if pair.kind() == "pair"
            && pair
                .child_by_field_name("key")
                .is_some_and(|k| text_of(k, text) == "status")
        {
            return pair
                .child_by_field_name("value")
                .filter(|v| v.kind() == "number")
                .and_then(|v| text_of(v, text).parse().ok());
        }
    }
    None
}

fn error_outcome(error: Option<String>, arguments: Option<Node<'_>>, text: &[u8]) -> Outcome {
    let mut code = None;
    let mut status = None;
    if let Some(arguments) = arguments {
        let mut cursor = arguments.walk();
        for argument in arguments.named_children(&mut cursor) {
            if code.is_none()
                && let Some(value) = literal(argument, text)
            {
                code = token(&value);
            }
            if status.is_none() {
                status = statuses(argument, text).first().copied();
            }
        }
    }
    Outcome::Error {
        error,
        code,
        status,
    }
}

/// The comparison of a condition, and the names it reads.
fn condition(node: Node<'_>, text: &[u8]) -> (Vec<String>, Option<Comparison>) {
    let mut inner = node;
    while inner.kind() == "parenthesized_expression" {
        match inner.named_child(0) {
            Some(child) => inner = child,
            None => break,
        }
    }
    let mut reads = Vec::new();
    let mut stack = vec![inner];
    while let Some(here) = stack.pop() {
        if let Some(name) = chain(here, text)
            && matches!(here.kind(), "identifier" | "member_expression")
        {
            if !reads.contains(&name) && reads.len() < 16 {
                reads.push(name);
            }
            continue;
        }
        let mut cursor = here.walk();
        let children: Vec<Node<'_>> = here.named_children(&mut cursor).collect();
        stack.extend(children.into_iter().rev());
    }
    let compares = (inner.kind() == "binary_expression")
        .then(|| {
            let operator = text_of(inner.child_by_field_name("operator")?, text).to_owned();
            if !matches!(
                operator.as_str(),
                "===" | "!==" | "==" | "!=" | "<" | ">" | "<=" | ">=" | "instanceof"
            ) {
                return None;
            }
            let left = inner.child_by_field_name("left")?;
            let right = inner.child_by_field_name("right")?;
            let (left, right) = if chain(left, text).is_some() {
                (left, right)
            } else {
                (right, left)
            };
            Some(Comparison {
                left: chain(left, text)?,
                operator,
                right: match right.kind() {
                    "string" | "template_string" => literal(right, text)
                        .and_then(|v| token(&v))
                        .map_or(Argument::Other, Argument::Text),
                    "number" => Argument::Number(text_of(right, text).to_owned()),
                    _ => chain(right, text).map_or(Argument::Other, Argument::Name),
                },
            })
        })
        .flatten();
    (reads, compares)
}

/// Read one tree into facts, and keep what the link needs.
#[allow(clippy::too_many_lines)]
fn walk(tree: &Tree, text: &[u8], path: &str, of_tests: bool, facts: &mut Facts) -> Read {
    let mut read = Read::default();
    let root = tree.root_node();
    let module: Rc<str> = Rc::from(format!("{path}#").as_str());
    let top = Context {
        symbol: module.clone(),
        class: None,
        returns: None,
        blocks: Rc::new(Vec::new()),
        when: None,
    };
    let mut next_block = 0u32;
    let mut seen_ids: BTreeSet<String> = BTreeSet::new();
    let mut instanceof: BTreeMap<String, Vec<CatchCase>> = BTreeMap::new();
    let mut stack: Vec<(Node<'_>, Context)> = vec![(root, top)];
    while let Some((node, context)) = stack.pop() {
        let mut children = context.clone();
        let mut push_children = true;
        match node.kind() {
            "comment" => continue,
            "import_statement" => {
                imports(node, text, &mut read.imports);
                continue;
            }
            "function_declaration" | "generator_function_declaration" | "method_definition" => {
                let Some(name_node) = node.child_by_field_name("name") else {
                    continue;
                };
                let name = text_of(name_node, text).to_owned();
                let (kind, full, within) = if node.kind() == "method_definition" {
                    let class = context.class.clone().map(|c| c.to_string());
                    let owner = class
                        .as_deref()
                        .and_then(|c| c.rsplit('#').next())
                        .unwrap_or("")
                        .to_owned();
                    (SymbolKind::Method, format!("{owner}.{name}"), class)
                } else {
                    let within = (*context.symbol != *module).then(|| context.symbol.to_string());
                    (SymbolKind::Function, name.clone(), within)
                };
                let exported = node
                    .parent()
                    .is_some_and(|p| p.kind() == "export_statement")
                    || (kind == SymbolKind::Method && context.class.is_some());
                let id = unique(&mut seen_ids, format!("{path}#{full}"), node);
                if within.is_none() || kind == SymbolKind::Method {
                    read.top.insert(full.clone(), id.clone());
                }
                let returns = type_name(node.child_by_field_name("return_type"), text);
                facts.symbols.push(Symbol {
                    id: id.clone(),
                    name: full,
                    module: path.to_owned(),
                    kind,
                    exported,
                    parameters: parameters(node, text),
                    returns: returns.clone(),
                    within,
                    analyzer: NAME,
                    place: place(path, node),
                });
                remember_types(node, &id, text, &mut read.types);
                children = Context {
                    symbol: Rc::from(id.as_str()),
                    class: context.class.clone(),
                    returns: returns.map(|r| Rc::from(r.as_str())),
                    blocks: Rc::new(Vec::new()),
                    when: None,
                };
            }
            "interface_declaration" | "type_alias_declaration" => {
                if let Some(name) = node.child_by_field_name("name") {
                    let name = text_of(name, text).to_owned();
                    // An interface has a body; an alias of an object type, a value.
                    let body = node
                        .child_by_field_name("body")
                        .or_else(|| node.child_by_field_name("value"))
                        .filter(|b| matches!(b.kind(), "interface_body" | "object_type"));
                    if let Some(body) = body {
                        let mut fields = Vec::new();
                        let mut cursor = body.walk();
                        for property in body.named_children(&mut cursor) {
                            if property.kind() != "property_signature" {
                                continue;
                            }
                            let Some(field) = property.child_by_field_name("name") else {
                                continue;
                            };
                            let field = text_of(field, text).to_owned();
                            let kind = type_name(property.child_by_field_name("type"), text);
                            if let Some(kind) = &kind {
                                read.fields
                                    .insert((name.clone(), field.clone()), kind.clone());
                            }
                            if crate::facts::token(&field).is_some() {
                                fields.push(crate::facts::Field {
                                    optional: text_of(property, text)
                                        .split(':')
                                        .next()
                                        .is_some_and(|head| head.trim_end().ends_with('?')),
                                    name: field,
                                    kind: kind.filter(|k| crate::facts::token(k).is_some()),
                                });
                            }
                        }
                        if !of_tests && crate::facts::token(&name).is_some() {
                            facts.types.push(crate::facts::Type {
                                id: format!("{path}#{name}"),
                                name: name.clone(),
                                fields,
                                analyzer: NAME,
                                place: place(path, node),
                            });
                        }
                    }
                    read.declared.insert(name);
                }
                continue;
            }
            "class_declaration" | "abstract_class_declaration" => {
                if let Some(name_node) = node.child_by_field_name("name") {
                    let name = text_of(name_node, text).to_owned();
                    read.declared.insert(name.clone());
                    let id = unique(&mut seen_ids, format!("{path}#{name}"), node);
                    read.top.insert(name.clone(), id.clone());
                    facts.symbols.push(Symbol {
                        id: id.clone(),
                        name,
                        module: path.to_owned(),
                        kind: SymbolKind::Class,
                        exported: node
                            .parent()
                            .is_some_and(|p| p.kind() == "export_statement"),
                        parameters: Vec::new(),
                        returns: None,
                        within: None,
                        analyzer: NAME,
                        place: place(path, node),
                    });
                    children = Context {
                        symbol: Rc::from(id.as_str()),
                        class: Some(Rc::from(id.as_str())),
                        returns: None,
                        blocks: Rc::new(Vec::new()),
                        when: None,
                    };
                }
            }
            "public_field_definition" => {
                if let (Some(class), Some(name)) =
                    (&context.class, node.child_by_field_name("name"))
                {
                    let made = node
                        .child_by_field_name("value")
                        .filter(|value| value.kind() == "new_expression")
                        .and_then(|value| value.child_by_field_name("constructor"))
                        .map(|made| text_of(made, text).to_owned());
                    if let Some(kind) = type_name(node.child_by_field_name("type"), text).or(made) {
                        let class = class.rsplit('#').next().unwrap_or(class).to_owned();
                        read.fields
                            .insert((class, text_of(name, text).to_owned()), kind);
                    }
                }
            }
            "variable_declarator" => {
                if let (Some(name), Some(value)) = (
                    node.child_by_field_name("name"),
                    node.child_by_field_name("value"),
                ) && name.kind() == "identifier"
                {
                    let name = text_of(name, text).to_owned();
                    if is_function(value) && *context.symbol == *module {
                        // A function written as a constant at the top of the file is named
                        // by it.
                        let id = unique(&mut seen_ids, format!("{path}#{name}"), value);
                        read.top.insert(name.clone(), id.clone());
                        let exported = node
                            .parent()
                            .and_then(|p| p.parent())
                            .is_some_and(|p| p.kind() == "export_statement");
                        let returns = type_name(value.child_by_field_name("return_type"), text);
                        facts.symbols.push(Symbol {
                            id: id.clone(),
                            name,
                            module: path.to_owned(),
                            kind: SymbolKind::Function,
                            exported,
                            parameters: parameters(value, text),
                            returns: returns.clone(),
                            within: None,
                            analyzer: NAME,
                            place: place(path, node),
                        });
                        remember_types(value, &id, text, &mut read.types);
                        let inner = Context {
                            symbol: Rc::from(id.as_str()),
                            class: None,
                            returns: returns.map(|r| Rc::from(r.as_str())),
                            blocks: Rc::new(Vec::new()),
                            when: None,
                        };
                        let mut cursor = value.walk();
                        let parts: Vec<Node<'_>> = value.named_children(&mut cursor).collect();
                        for part in parts.into_iter().rev() {
                            stack.push((part, inner.clone()));
                        }
                        continue;
                    }
                    let typed = type_name(node.child_by_field_name("type"), text)
                        .or_else(|| {
                            (value.kind() == "new_expression")
                                .then(|| value.child_by_field_name("constructor"))
                                .flatten()
                                .map(|c| text_of(c, text).to_owned())
                        })
                        .map(Typed::Named)
                        .or_else(|| {
                            (value.kind() == "call_expression")
                                .then(|| value.child_by_field_name("function"))
                                .flatten()
                                .filter(|f| f.kind() == "identifier")
                                .map(|f| Typed::ReturnOf(text_of(f, text).to_owned()))
                        });
                    if let Some(typed) = typed {
                        read.types.insert((context.symbol.to_string(), name), typed);
                    }
                }
            }
            kind if is_function(node) => {
                let _ = kind;
                let id = anonymous_id(path, node);
                seen_ids.insert(id.clone());
                let returns = type_name(node.child_by_field_name("return_type"), text);
                facts.symbols.push(Symbol {
                    id: id.clone(),
                    name: format!(
                        "anonymous@{}:{}",
                        line(node),
                        node.start_position().column + 1
                    ),
                    module: path.to_owned(),
                    kind: SymbolKind::Anonymous,
                    exported: false,
                    parameters: parameters(node, text),
                    returns: returns.clone(),
                    within: (*context.symbol != *module).then(|| context.symbol.to_string()),
                    analyzer: NAME,
                    place: place(path, node),
                });
                remember_types(node, &id, text, &mut read.types);
                children = Context {
                    symbol: Rc::from(id.as_str()),
                    class: context.class.clone(),
                    returns: returns.map(|r| Rc::from(r.as_str())),
                    blocks: Rc::new(Vec::new()),
                    when: None,
                };
            }
            "call_expression" | "new_expression" => {
                call(node, path, text, &context, facts);
            }
            "if_statement" => {
                push_children = false;
                let condition_node = node.child_by_field_name("condition");
                if let Some(c) = condition_node {
                    stack.push((c, context.clone()));
                }
                let then_block = {
                    next_block += 1;
                    next_block
                };
                let mut then_blocks = (*context.blocks).clone();
                then_blocks.push(then_block);
                let then_context = Context {
                    blocks: Rc::new(then_blocks),
                    when: Some(line(node)),
                    ..context.clone()
                };
                if let Some(alternative) = node.child_by_field_name("alternative") {
                    next_block += 1;
                    let mut else_blocks = (*context.blocks).clone();
                    else_blocks.push(next_block);
                    stack.push((
                        alternative,
                        Context {
                            blocks: Rc::new(else_blocks),
                            when: Some(line(node)),
                            ..context.clone()
                        },
                    ));
                }
                if let Some(consequence) = node.child_by_field_name("consequence") {
                    stack.push((consequence, then_context));
                    if let (Some(c), Some(exit)) = (condition_node, exit(consequence)) {
                        let (reads, compares) = condition(c, text);
                        let result = outcome(exit, text);
                        if compares
                            .as_ref()
                            .is_some_and(|c| c.operator == "instanceof")
                        {
                            let error = compares.as_ref().and_then(|c| match &c.right {
                                Argument::Name(name) => Some(name.clone()),
                                _ => None,
                            });
                            instanceof
                                .entry(context.symbol.to_string())
                                .or_default()
                                .push(CatchCase {
                                    error,
                                    answers: exit
                                        .named_child(0)
                                        .map_or_else(Vec::new, |v| statuses(v, text)),
                                    line: line(node),
                                });
                        }
                        facts.guards.push(Guard {
                            id: format!(
                                "{path}:{}:{}",
                                line(node),
                                node.start_position().column + 1
                            ),
                            within: context.symbol.to_string(),
                            reads,
                            compares,
                            outcome: result,
                            block: then_block,
                            blocks: (*context.blocks).clone(),
                            analyzer: NAME,
                            place: place(path, node),
                        });
                    }
                }
            }
            "switch_statement" => {
                push_children = false;
                if let Some(value) = node.child_by_field_name("value") {
                    stack.push((value, context.clone()));
                }
                let on = node
                    .child_by_field_name("value")
                    .and_then(|v| v.named_child(0).or(Some(v)))
                    .and_then(|v| chain(v, text));
                let mut cases = Vec::new();
                if let Some(body) = node.child_by_field_name("body") {
                    let mut cursor = body.walk();
                    let arms: Vec<Node<'_>> = body.named_children(&mut cursor).collect();
                    let mut pushed = Vec::new();
                    for arm in arms {
                        next_block += 1;
                        let mut blocks = (*context.blocks).clone();
                        blocks.push(next_block);
                        if arm.kind() == "switch_case"
                            && let Some(value) = arm
                                .child_by_field_name("value")
                                .and_then(|v| literal(v, text))
                                .and_then(|v| token(&v))
                        {
                            cases.push(Case {
                                value,
                                block: next_block,
                                line: line(arm),
                            });
                        }
                        let arm_context = Context {
                            blocks: Rc::new(blocks),
                            when: Some(line(arm)),
                            ..context.clone()
                        };
                        let mut inner = arm.walk();
                        for part in arm.named_children(&mut inner) {
                            if Some(part) != arm.child_by_field_name("value") {
                                pushed.push((part, arm_context.clone()));
                            }
                        }
                    }
                    stack.extend(pushed.into_iter().rev());
                }
                if !cases.is_empty() {
                    facts.dispatches.push(Dispatch {
                        id: format!("{path}:{}:{}", line(node), node.start_position().column + 1),
                        within: context.symbol.to_string(),
                        on,
                        cases,
                        analyzer: NAME,
                        place: place(path, node),
                    });
                }
            }
            "ternary_expression" => {
                push_children = false;
                if let Some(c) = node.child_by_field_name("condition") {
                    stack.push((c, context.clone()));
                }
                for field in ["alternative", "consequence"] {
                    if let Some(branch) = node.child_by_field_name(field) {
                        stack.push((
                            branch,
                            Context {
                                when: Some(line(node)),
                                ..context.clone()
                            },
                        ));
                    }
                }
            }
            "string" | "template_string" if !of_tests => {
                if let Some(language) = embedded(node, text) {
                    facts.embedded.push(crate::facts::Embedded {
                        language,
                        within: context.symbol.to_string(),
                        analyzer: NAME,
                        place: place(path, node),
                    });
                }
            }
            "object" if !of_tests => transitions(node, path, text, &context, facts),
            _ => {}
        }
        if push_children {
            let mut cursor = node.walk();
            let parts: Vec<Node<'_>> = node.named_children(&mut cursor).collect();
            for part in parts.into_iter().rev() {
                stack.push((part, children.clone()));
            }
        }
    }
    // A function that answers errors by their class is a catch; its last `return` answers
    // every other error.
    for (symbol, mut cases) in instanceof {
        let Some(found) = facts.symbols.iter().find(|s| s.id == symbol) else {
            continue;
        };
        let at = found.place.clone();
        if let Some(body) = find_body(root, at.line, text)
            && let Some(last) = exit(body)
            && last.kind() == "return_statement"
        {
            cases.push(CatchCase {
                error: None,
                answers: last
                    .named_child(0)
                    .map_or_else(Vec::new, |v| statuses(v, text)),
                line: line(last),
            });
        }
        facts.catches.push(Catch {
            id: format!("{symbol}~catch"),
            within: symbol,
            cases,
            analyzer: NAME,
            place: at,
        });
    }
    if of_tests {
        read.tests = test_spans(root, text);
    }
    read
}

/// An identifier not given yet in the file: a second symbol of one name gains `@<line>`.
fn unique(seen: &mut BTreeSet<String>, wanted: String, node: Node<'_>) -> String {
    if seen.insert(wanted.clone()) {
        wanted
    } else {
        let again = format!("{wanted}@{}", line(node));
        seen.insert(again.clone());
        again
    }
}

/// The body of the function that starts on a line.
fn find_body<'tree>(root: Node<'tree>, at: usize, _text: &[u8]) -> Option<Node<'tree>> {
    let mut stack = vec![root];
    while let Some(here) = stack.pop() {
        if line(here) > at {
            continue;
        }
        if line(here) == at
            && matches!(
                here.kind(),
                "function_declaration"
                    | "method_definition"
                    | "arrow_function"
                    | "function_expression"
            )
        {
            return here.child_by_field_name("body");
        }
        let mut cursor = here.walk();
        stack.extend(here.named_children(&mut cursor));
    }
    None
}

fn parameters(node: Node<'_>, text: &[u8]) -> Vec<Parameter> {
    let Some(list) = node
        .child_by_field_name("parameters")
        .or_else(|| node.child_by_field_name("parameter"))
    else {
        return Vec::new();
    };
    if list.kind() == "identifier" {
        return vec![Parameter {
            name: text_of(list, text).to_owned(),
            kind: None,
        }];
    }
    let mut out = Vec::new();
    let mut cursor = list.walk();
    for parameter in list.named_children(&mut cursor) {
        let Some(pattern) = parameter.child_by_field_name("pattern") else {
            continue;
        };
        if pattern.kind() != "identifier" {
            continue;
        }
        let kind = type_name(parameter.child_by_field_name("type"), text).or_else(|| {
            parameter
                .child_by_field_name("value")
                .filter(|v| v.kind() == "new_expression")
                .and_then(|v| v.child_by_field_name("constructor"))
                .map(|c| text_of(c, text).to_owned())
        });
        out.push(Parameter {
            name: text_of(pattern, text).to_owned(),
            kind,
        });
    }
    out
}

fn remember_types(
    node: Node<'_>,
    symbol: &str,
    text: &[u8],
    types: &mut BTreeMap<(String, String), Typed>,
) {
    for parameter in parameters(node, text) {
        if let Some(kind) = parameter.kind {
            types.insert((symbol.to_owned(), parameter.name), Typed::Named(kind));
        }
    }
}

fn imports(node: Node<'_>, text: &[u8], out: &mut Vec<(String, String, String)>) {
    let Some(source) = node.child_by_field_name("source") else {
        return;
    };
    let Some(from) = literal(source, text) else {
        return;
    };
    let mut stack = vec![node];
    while let Some(here) = stack.pop() {
        match here.kind() {
            "import_specifier" => {
                let Some(name) = here.child_by_field_name("name") else {
                    continue;
                };
                let imported = text_of(name, text).to_owned();
                let local = here
                    .child_by_field_name("alias")
                    .map_or_else(|| imported.clone(), |alias| text_of(alias, text).to_owned());
                out.push((local, imported, from.clone()));
                continue;
            }
            "namespace_import" => {
                if let Some(name) = here.named_child(0) {
                    out.push((text_of(name, text).to_owned(), "*".to_owned(), from.clone()));
                }
                continue;
            }
            "import_clause" => {
                let mut cursor = here.walk();
                for part in here.named_children(&mut cursor) {
                    if part.kind() == "identifier" {
                        out.push((
                            text_of(part, text).to_owned(),
                            "default".to_owned(),
                            from.clone(),
                        ));
                    } else {
                        stack.push(part);
                    }
                }
                continue;
            }
            _ => {}
        }
        let mut cursor = here.walk();
        stack.extend(here.named_children(&mut cursor));
    }
}

/// A call site, and a call of kind `callback` for each function passed to it.
fn call(node: Node<'_>, path: &str, text: &[u8], context: &Context, facts: &mut Facts) {
    let (callee_node, kind) = if node.kind() == "new_expression" {
        (
            node.child_by_field_name("constructor"),
            CallKind::Constructor,
        )
    } else {
        (node.child_by_field_name("function"), CallKind::Direct)
    };
    let Some(callee_node) = callee_node else {
        return;
    };
    let (named, receiver, kind) = match callee_node.kind() {
        "identifier" => (callee_node, None, kind),
        "member_expression" => {
            let Some(property) = callee_node.child_by_field_name("property") else {
                return;
            };
            let receiver = callee_node
                .child_by_field_name("object")
                .and_then(|o| chain(o, text));
            (
                property,
                receiver,
                if kind == CallKind::Constructor {
                    kind
                } else {
                    CallKind::Member
                },
            )
        }
        _ => return,
    };
    let arguments_node = node.child_by_field_name("arguments");
    let mut arguments = Vec::new();
    if let Some(list) = arguments_node {
        let mut cursor = list.walk();
        for part in list.named_children(&mut cursor) {
            arguments.push(argument(part, path, text));
        }
    }
    let callee = text_of(named, text).to_owned();
    // A call is named by the place of the name it calls, so the calls of one chain,
    // `readBody(request).then(...).catch(...)`, which start at one place, are told apart,
    // and sort in the order they are evaluated.
    let id = format!(
        "{path}:{}:{}",
        line(named),
        named.start_position().column + 1
    );
    let place = Place {
        path: path.to_owned(),
        line: line(named),
        end: end_line(node).max(line(named)),
    };
    for (index, value) in arguments.iter().enumerate() {
        let (callee, target) = match value {
            Argument::Function(symbol) => (symbol.clone(), Target::Symbol(symbol.clone())),
            Argument::Name(name) if !name.contains('.') => (name.clone(), Target::Unresolved),
            _ => continue,
        };
        facts.calls.push(Call {
            id: format!("{id}~{}", index + 1),
            within: context.symbol.to_string(),
            callee,
            receiver: None,
            arguments: Vec::new(),
            kind: CallKind::Callback,
            target,
            blocks: (*context.blocks).clone(),
            order: node.end_byte(),
            analyzer: NAME,
            place: place.clone(),
        });
    }
    facts.calls.push(Call {
        id,
        within: context.symbol.to_string(),
        callee,
        receiver,
        arguments,
        kind,
        target: Target::Unresolved,
        blocks: (*context.blocks).clone(),
        order: node.end_byte(),
        analyzer: NAME,
        place,
    });
}

/// The language of code written inside a string: a `<script>` element of a page, or a
/// statement of SQL that starts the string. The text itself is never kept.
fn embedded(node: Node<'_>, text: &[u8]) -> Option<&'static str> {
    let raw = text_of(node, text);
    if raw.len() < 16 {
        return None;
    }
    if raw.contains("<script") {
        return Some("javascript");
    }
    let start = raw
        .trim_start_matches(['"', '\'', '`'])
        .trim_start()
        .get(..7)?
        .to_ascii_uppercase();
    ["SELECT ", "INSERT ", "UPDATE ", "DELETE "]
        .iter()
        .any(|word| start.starts_with(word))
        .then_some("sql")
}

/// The fields of an object literal set to a literal token, as transitions, when the object is
/// a record a function gives or a copy of one: returned, or made with a spread
/// (`{ ...payment, status: "captured" }`). An object passed as options is not a transition.
fn transitions(node: Node<'_>, path: &str, text: &[u8], context: &Context, facts: &mut Facts) {
    let returned = node.parent().is_some_and(|p| {
        p.kind() == "return_statement"
            || (p.kind() == "parenthesized_expression"
                && p.parent().is_some_and(|q| q.kind() == "arrow_function"))
    });
    let copied = {
        let mut cursor = node.walk();
        node.named_children(&mut cursor)
            .any(|n| n.kind() == "spread_element")
    };
    if !returned && !copied {
        return;
    }
    let owner = returned
        .then(|| context.returns.as_ref().map(ToString::to_string))
        .flatten();
    let mut cursor = node.walk();
    for pair in node.named_children(&mut cursor) {
        if pair.kind() != "pair" {
            continue;
        }
        let (Some(key), Some(value)) = (
            pair.child_by_field_name("key"),
            pair.child_by_field_name("value"),
        ) else {
            continue;
        };
        let field = text_of(key, text).to_owned();
        if !lcl::evidence::is_symbol(&field) {
            continue;
        }
        let mut values: Vec<(Node<'_>, Option<usize>)> = Vec::new();
        if value.kind() == "ternary_expression" {
            for branch in ["consequence", "alternative"] {
                if let Some(b) = value.child_by_field_name(branch) {
                    values.push((b, Some(line(value))));
                }
            }
        } else {
            values.push((value, context.when));
        }
        for (value, when) in values {
            let Some(to) = literal(value, text).and_then(|v| token(&v)) else {
                continue;
            };
            facts.transitions.push(Transition {
                id: format!(
                    "{path}:{}:{}",
                    line(value),
                    value.start_position().column + 1
                ),
                within: context.symbol.to_string(),
                owner: owner.clone(),
                field: field.clone(),
                from: None,
                to,
                when,
                blocks: (*context.blocks).clone(),
                analyzer: NAME,
                place: place(path, pair),
            });
        }
    }
}

/// The spans of the tests of a file: each call of `test` or `it` with a literal name, under
/// its groups.
fn test_spans(root: Node<'_>, text: &[u8]) -> Vec<(Vec<String>, usize, usize)> {
    let mut groups: Vec<(usize, String)> = Vec::new();
    let mut out = Vec::new();
    let mut stack = vec![root];
    while let Some(here) = stack.pop() {
        while groups
            .last()
            .is_some_and(|(end, _)| *end <= here.start_byte())
        {
            groups.pop();
        }
        if here.kind() == "call_expression"
            && let Some(callee) = here.child_by_field_name("function")
            && let Some(arguments) = here.child_by_field_name("arguments")
        {
            let name = text_of(callee, text);
            let first = arguments.named_child(0);
            let label = first
                .and_then(|f| legacy_literal(f, text))
                .map(|n| crate::names::plain(&n, crate::facts::MOST_QUOTED))
                .filter(|n| !n.is_empty());
            match (name, label) {
                ("describe" | "suite", Some(label)) if groups.len() < legacy::MOST_GROUPS => {
                    groups.push((here.end_byte(), label));
                }
                ("test" | "it", Some(label)) => {
                    let mut names: Vec<String> = groups.iter().map(|(_, g)| g.clone()).collect();
                    names.push(label);
                    out.push((names, line(here), end_line(here)));
                }
                _ => {}
            }
        }
        let mut cursor = here.walk();
        let children: Vec<Node<'_>> = here.named_children(&mut cursor).collect();
        stack.extend(children.into_iter().rev());
    }
    out
}

fn legacy_literal(node: Node<'_>, text: &[u8]) -> Option<String> {
    literal(node, text).filter(|value| !value.contains('\\'))
}

/// Resolve every name the files of TypeScript call, give each call its target, and add the
/// entry points, the stores, the systems outside and the tests the links show.
#[allow(clippy::too_many_lines)]
fn link(reads: &BTreeMap<String, Read>, facts: &mut Facts) {
    let paths: BTreeSet<String> = reads.keys().cloned().collect();
    let exported: BTreeMap<(String, String), String> = facts
        .symbols
        .iter()
        .filter(|s| s.analyzer == NAME && s.exported && s.within.is_none())
        .map(|s| ((s.module.clone(), s.name.clone()), s.id.clone()))
        .collect();
    let symbols: BTreeMap<String, Symbol> = facts
        .symbols
        .iter()
        .filter(|s| s.analyzer == NAME)
        .map(|s| (s.id.clone(), s.clone()))
        .collect();
    let method_names: BTreeSet<String> = symbols
        .values()
        .filter(|s| s.kind == SymbolKind::Method)
        .filter_map(|s| s.name.split_once('.').map(|(_, m)| m.to_owned()))
        .collect();
    // What a name means in a file: a symbol of the repository, or a library.
    let name_in = |path: &str, name: &str| -> Option<Target> {
        let read = reads.get(path)?;
        if let Some(id) = read.top.get(name) {
            return Some(Target::Symbol(id.clone()));
        }
        let (_, imported, from) = read.imports.iter().find(|(local, _, _)| local == name)?;
        if let Some(target) = crate::relative(path, from, &|c: &str| paths.contains(c)) {
            if imported == "*" || imported == "default" {
                return Some(Target::Library(format!("{target}.{imported}")));
            }
            return exported
                .get(&(target, imported.clone()))
                .map(|id| Target::Symbol(id.clone()))
                .or(Some(Target::Unresolved));
        }
        Some(Target::Library(
            if imported == "*" || imported == "default" {
                from.clone()
            } else {
                format!("{from}.{imported}")
            },
        ))
    };
    // The type of a name inside a symbol: its parameter or variable, one of an enclosing
    // symbol, or one of the top of its file.
    let type_of = |path: &str, symbol: &str, name: &str| -> Option<Typed> {
        let types = &reads.get(path)?.types;
        let mut here = Some(symbol.to_owned());
        while let Some(s) = here {
            if let Some(kind) = types.get(&(s.clone(), name.to_owned())) {
                return Some(kind.clone());
            }
            here = symbols.get(&s).and_then(|x| x.within.clone());
        }
        types.get(&(format!("{path}#"), name.to_owned())).cloned()
    };
    let class_of = |symbol: &str| -> Option<String> {
        let mut found = symbols.get(symbol)?;
        loop {
            if found.kind == SymbolKind::Class {
                return Some(found.id.clone());
            }
            found = symbols.get(found.within.as_deref()?)?;
        }
    };
    let method_of = |class: &str, method: &str| -> Option<String> {
        let id = format!("{class}.{method}");
        symbols.contains_key(&id).then_some(id)
    };
    // A type as a file names it: the file that declares it, following relative imports, or
    // a class of a package or of the language.
    let interpret = |path: &str, name: &str| -> Option<Type> {
        let read = reads.get(path)?;
        if read.declared.contains(name) {
            return Some(Type::Repository(path.to_owned(), name.to_owned()));
        }
        if let Some((_, imported, from)) = read.imports.iter().find(|(local, _, _)| local == name) {
            if let Some(target) = crate::relative(path, from, &|c: &str| paths.contains(c)) {
                return reads
                    .get(&target)?
                    .declared
                    .contains(imported)
                    .then(|| Type::Repository(target, imported.clone()));
            }
            return Some(Type::Library(if imported == "default" || imported == "*" {
                from.clone()
            } else {
                format!("{from}.{imported}")
            }));
        }
        GLOBALS
            .contains(&name)
            .then(|| Type::Library(name.to_owned()))
    };
    // The type of what a call is made on: the class of `this`, or the type of a name, then
    // the type of each field of the chain.
    let receiver_type = |path: &str, within: &str, receiver: &str| -> Option<Type> {
        let mut parts = receiver.split('.');
        let first = parts.next()?;
        let mut here = if first == "this" {
            let class = class_of(within)?;
            let (module, name) = class.split_once('#')?;
            Type::Repository(module.to_owned(), name.to_owned())
        } else {
            match type_of(path, within, first)? {
                Typed::Named(name) => interpret(path, &name)?,
                Typed::ReturnOf(function) => match name_in(path, &function)? {
                    Target::Symbol(id) => {
                        let symbol = symbols.get(&id)?;
                        interpret(&symbol.module, symbol.returns.as_deref()?)?
                    }
                    _ => return None,
                },
            }
        };
        for field in parts {
            let Type::Repository(module, name) = &here else {
                return None;
            };
            let kind = reads
                .get(module)?
                .fields
                .get(&(name.clone(), field.to_owned()))?;
            here = interpret(module, kind)?;
        }
        Some(here)
    };
    let mut keep = vec![true; facts.calls.len()];
    for (index, call) in facts.calls.iter_mut().enumerate() {
        if call.analyzer != NAME {
            continue;
        }
        let path = call.place.path.clone();
        call.target = match (call.kind, &call.receiver) {
            (CallKind::Callback, _) => {
                if let Target::Symbol(_) = call.target {
                    call.target.clone()
                } else {
                    match name_in(&path, &call.callee) {
                        Some(Target::Symbol(id))
                            if symbols
                                .get(&id)
                                .is_some_and(|s| s.kind != SymbolKind::Class) =>
                        {
                            Target::Symbol(id)
                        }
                        _ => {
                            keep[index] = false;
                            Target::Unresolved
                        }
                    }
                }
            }
            (CallKind::Member, None) => {
                if method_names.contains(&call.callee) {
                    Target::Unresolved
                } else {
                    Target::Library(format!("value.{}", call.callee))
                }
            }
            (CallKind::Direct | CallKind::Constructor, None) => {
                match name_in(&path, &call.callee) {
                    Some(target) => target,
                    None if GLOBALS.contains(&call.callee.as_str()) => {
                        Target::Library(call.callee.clone())
                    }
                    None => Target::Unresolved,
                }
            }
            (_, Some(receiver)) => {
                let first = receiver.split('.').next().unwrap_or(receiver);
                let rest = receiver.split_once('.').map(|(_, r)| r);
                let known = receiver_type(&path, &call.within, receiver);
                if let Some(Type::Repository(module, name)) = known {
                    // A method of a class of the repository; an interface's has no body to
                    // reach, and a method a class inherits is not followed.
                    method_of(&format!("{module}#{name}"), &call.callee)
                        .map_or(Target::Unresolved, Target::Symbol)
                } else if let Some(Type::Library(library)) = known {
                    Target::Library(format!("{library}.{}", call.callee))
                } else if rest.is_none()
                    && let Some(Target::Library(module)) = name_in(&path, first)
                {
                    Target::Library(format!("{module}.{}", call.callee))
                } else if GLOBALS.contains(&first) {
                    Target::Library(format!("{receiver}.{}", call.callee))
                } else if method_names.contains(&call.callee) {
                    Target::Unresolved
                } else {
                    // A method of a value of the language or of a package: `chunks.push`.
                    Target::Library(format!("value.{}", call.callee))
                }
            }
        };
    }
    let mut index = 0;
    facts.calls.retain(|_| {
        index += 1;
        keep[index - 1]
    });

    // The entry points the code declares: every request a server of `node:http` receives,
    // and the routes a framework registers, the framework a package or the repository's own
    // router: a call of `get`, `post`, `put`, `patch`, `delete`, `options` or `head` on a
    // value, with a literal path and a function.
    let tests: BTreeSet<String> = facts
        .modules
        .iter()
        .filter(|m| m.test)
        .map(|m| m.path.clone())
        .collect();
    let mut entries = Vec::new();
    for call in facts
        .calls
        .iter()
        .filter(|c| c.analyzer == NAME && !tests.contains(&c.place.path))
    {
        let handler = call.arguments.iter().find_map(|a| match a {
            Argument::Function(id) => Some(id.clone()),
            _ => None,
        });
        if let Target::Library(library) = &call.target
            && matches!(
                library.as_str(),
                "node:http.createServer"
                    | "http.createServer"
                    | "node:https.createServer"
                    | "https.createServer"
            )
        {
            entries.push(Entry {
                id: format!("{}~server", call.id),
                kind: EntryKind::Http,
                method: None,
                path: None,
                name: None,
                handler,
                declared_by: DeclaredBy::Code,
                analyzer: NAME,
                place: call.place.clone(),
            });
            continue;
        }
        if call.kind == CallKind::Member
            && ROUTE_METHODS.contains(&call.callee.as_str())
            && let Some(Argument::Text(route)) = call.arguments.first()
            && route.starts_with('/')
        {
            let handler = call.arguments.iter().skip(1).rev().find_map(|a| match a {
                Argument::Function(id) => Some(id.clone()),
                Argument::Name(name) => match name_in(&call.place.path, name) {
                    Some(Target::Symbol(id)) => Some(id),
                    _ => None,
                },
                _ => None,
            });
            if handler.is_some() {
                entries.push(Entry {
                    id: format!("{}~route", call.id),
                    kind: EntryKind::Http,
                    method: Some(call.callee.to_ascii_uppercase()),
                    path: Some(template(route)),
                    name: None,
                    handler,
                    declared_by: DeclaredBy::Code,
                    analyzer: NAME,
                    place: call.place.clone(),
                });
            }
        }
    }
    facts.entries.extend(entries);

    // The calls that keep data or reach outside, by the packages they call; a test's own
    // files and requests are not the system's.
    for call in facts.calls.iter().filter(|c| {
        c.analyzer == NAME && c.kind != CallKind::Constructor && !tests.contains(&c.place.path)
    }) {
        let Target::Library(library) = &call.target else {
            continue;
        };
        let package = |list: &[&str]| {
            list.iter()
                .any(|p| library == *p || library.starts_with(&format!("{p}.")))
        };
        let reach = |target: &str| Reach {
            id: format!("{}~reach", call.id),
            call: call.id.clone(),
            target: target.to_owned(),
            from: From::Library,
            analyzer: NAME,
            place: call.place.clone(),
        };
        if package(STORES) {
            facts.stores.push(reach(library));
        } else if package(OUTSIDES)
            || (library == "fetch"
                && matches!(call.arguments.first(), Some(Argument::Text(t)) if t.starts_with("http")))
        {
            facts.outsides.push(reach(library));
        }
    }

    // The tests: the symbols each calls, through the functions of its own file, and the
    // requests it makes with a literal method and path.
    for (path, read) in reads {
        for (names, start, end) in &read.tests {
            let inside =
                |c: &Call| c.place.path == *path && c.place.line >= *start && c.place.line <= *end;
            let mut covers: BTreeSet<String> = BTreeSet::new();
            let mut seen: BTreeSet<String> = BTreeSet::new();
            let mut stack: Vec<String> = facts
                .calls
                .iter()
                .filter(|c| inside(c))
                .filter_map(|c| match &c.target {
                    Target::Symbol(id) => Some(id.clone()),
                    _ => None,
                })
                .collect();
            while let Some(id) = stack.pop() {
                if !seen.insert(id.clone()) {
                    continue;
                }
                let Some(symbol) = symbols.get(&id) else {
                    continue;
                };
                if reads.contains_key(&symbol.module) && symbol.module != *path {
                    covers.insert(id);
                } else {
                    stack.extend(
                        facts
                            .calls
                            .iter()
                            .filter(|c| c.within == id)
                            .filter_map(|c| match &c.target {
                                Target::Symbol(t) => Some(t.clone()),
                                _ => None,
                            }),
                    );
                }
            }
            let mut requests = Vec::new();
            for c in facts.calls.iter().filter(|c| inside(c)) {
                let method = c.arguments.iter().find_map(|a| match a {
                    Argument::Text(t)
                        if matches!(t.as_str(), "GET" | "POST" | "PUT" | "PATCH" | "DELETE") =>
                    {
                        Some(t.clone())
                    }
                    _ => None,
                });
                let route = c.arguments.iter().find_map(|a| match a {
                    Argument::Text(t) | Argument::Pattern(t) if t.starts_with('/') => {
                        Some(t.clone())
                    }
                    _ => None,
                });
                if let (Some(method), Some(route)) = (method, route) {
                    let request = Request {
                        method,
                        path: route,
                    };
                    if !requests.contains(&request) {
                        requests.push(request);
                    }
                }
            }
            facts.tests.push(TestFact {
                id: format!("{path}:{start}~test"),
                quoted: names.clone(),
                covers: covers.into_iter().collect(),
                requests,
                analyzer: NAME,
                place: Place {
                    path: path.clone(),
                    line: *start,
                    end: *end,
                },
            });
        }
    }
}

/// A route of a framework as a template: `/payments/:id` becomes `/payments/{id}`.
fn template(route: &str) -> String {
    route
        .split('/')
        .map(|part| {
            part.strip_prefix(':')
                .map_or_else(|| part.to_owned(), |name| format!("{{{name}}}"))
        })
        .collect::<Vec<_>>()
        .join("/")
}
