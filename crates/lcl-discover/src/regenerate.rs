//! Regeneration: a new discovery written over the generated layer it replaces, so that an
//! author's document over that layer keeps compiling and keeps its corrections
//! ([decision record 34]).
//!
//! A regeneration reads three things: the repository at its new revision, the layer it
//! replaces, and the author's documents that read that layer. From the old layer it takes
//! the identifiers: a record keeps its identifier when it points at the same thing (its path
//! and symbol, its operation, or its path and test names), an entity keeps the identifier of
//! the entity whose first record points at the same thing, and a relation keeps the
//! identifier of the relation between the same two entities. No identifier of the old layer
//! is given to anything new, so an override never moves to another object without a word.
//! From the author's documents it takes the identifiers they name: an entity or a relation
//! they name is kept while its code is gone, and a record they name, or that an entity they
//! name cites, is kept with `revision` and `stale` set to the revision where it last held.
//! Everything else that is gone is dropped.
//!
//! [decision record 34]: https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/decisions/0034-an-authors-document-reads-a-generated-layer-and-overrides-it-by-id.md
//!
//! ```
//! use lcl_discover::regenerate::Previous;
//! let previous = Previous::read("lcl: 1.0\ndocument: {id: x, title: y}\nrepositories:\n  - {id: shop, revision: 076d833c88aebe2da6ed245dddd7b36daf2badcd}\n", Vec::new())?;
//! assert_eq!(previous.repository(), "shop");
//! # Ok::<(), String>(())
//! ```

use std::collections::{BTreeMap, BTreeSet, HashMap};

use lcl::syntax::Node;

/// What a record points at, the identity it keeps across regenerations.
#[derive(Clone, Debug, PartialEq, Eq, Hash, PartialOrd, Ord)]
pub(crate) enum Pointer {
    /// A symbol of a file.
    Source(String, String),
    /// An operation of the interface description.
    Interface(String),
    /// A test of a file, by its names.
    Test(String, Vec<String>),
}

/// A record of the old layer.
struct Record {
    id: String,
    pointer: Option<Pointer>,
    /// Its keys other than `id`, `revision` and `stale`, each with its written value.
    fields: Vec<(String, String)>,
    revision: Option<String>,
    stale: Option<String>,
}

/// An entity of the old layer.
struct Entity {
    id: String,
    title: String,
    evidence: Vec<String>,
    /// Its text in the view `code`.
    text: Option<String>,
}

/// A relation of the old layer.
struct Relation {
    id: String,
    from: String,
    to: String,
    label: String,
    evidence: Vec<String>,
}

/// The generated layer a regeneration replaces, and the author's documents that read it.
pub struct Previous {
    repository: String,
    revision: String,
    url: Option<String>,
    records: Vec<Record>,
    entities: Vec<Entity>,
    relations: Vec<Relation>,
    /// Every identifier of the old layer.
    ids: BTreeSet<String>,
    /// The identifiers of the old layer that an author's document names.
    named: BTreeSet<String>,
    /// The texts of the author's documents.
    authors: Vec<String>,
    /// The text of the old layer.
    layer: String,
}

impl Previous {
    /// Read the layer a regeneration replaces, `layer`, and the texts of the author's
    /// documents that read it.
    ///
    /// # Errors
    ///
    /// When `layer` declares no repository, or more than one: it is then not a layer that
    /// discovery wrote.
    pub fn read(layer: &str, authors: Vec<String>) -> Result<Self, String> {
        let tree = lcl::parse(layer);
        let root = &tree.root;
        let repositories = items(root, "repositories");
        let [repository] = repositories else {
            return Err(format!(
                "it declares {} repositories, and a layer that discovery wrote declares one",
                repositories.len()
            ));
        };
        let (Some(id), Some(revision)) = (text(repository, "id"), text(repository, "revision"))
        else {
            return Err("its repository has no `id` or no `revision`".to_owned());
        };
        let mut ids = BTreeSet::new();
        let records: Vec<Record> = items(root, "evidence")
            .iter()
            .filter_map(|node| {
                let id = text(node, "id")?.to_owned();
                ids.insert(id.clone());
                Some(Record {
                    pointer: pointer(node),
                    fields: node
                        .entries()
                        .unwrap_or_default()
                        .iter()
                        .filter(|entry| {
                            !matches!(entry.key.name.as_str(), "id" | "revision" | "stale")
                        })
                        .map(|entry| (entry.key.name.clone(), written(&entry.value, &tree.source)))
                        .collect(),
                    revision: text(node, "revision").map(str::to_owned),
                    stale: text(node, "stale").map(str::to_owned),
                    id,
                })
            })
            .collect();
        let model = root.get("model");
        let texts: HashMap<&str, &str> = items(root, "views")
            .iter()
            .filter(|view| text(view, "id") == Some("code"))
            .flat_map(|view| items(view, "appearances"))
            .filter_map(|appearance| Some((text(appearance, "entity")?, text(appearance, "text")?)))
            .collect();
        let entities: Vec<Entity> = model
            .map(|model| items(model, "entities"))
            .unwrap_or_default()
            .iter()
            .filter_map(|node| {
                let id = text(node, "id")?.to_owned();
                ids.insert(id.clone());
                Some(Entity {
                    title: text(node, "title").unwrap_or(&id).to_owned(),
                    evidence: list(node, "evidence"),
                    text: texts.get(id.as_str()).map(|text| (*text).to_owned()),
                    id,
                })
            })
            .collect();
        let relations: Vec<Relation> = model
            .map(|model| items(model, "relations"))
            .unwrap_or_default()
            .iter()
            .filter_map(|node| {
                let id = text(node, "id")?.to_owned();
                ids.insert(id.clone());
                Some(Relation {
                    from: text(node, "from")?.to_owned(),
                    to: text(node, "to")?.to_owned(),
                    label: text(node, "label").unwrap_or("calls").to_owned(),
                    evidence: list(node, "evidence"),
                    id,
                })
            })
            .collect();
        let mut named = BTreeSet::new();
        for author in &authors {
            scalars(&lcl::parse(author).root, &mut |value| {
                if ids.contains(value) {
                    named.insert(value.to_owned());
                }
            });
        }
        Ok(Self {
            repository: id.to_owned(),
            revision: revision.to_owned(),
            url: text(repository, "url").map(str::to_owned),
            records,
            entities,
            relations,
            ids,
            named,
            authors,
            layer: layer.to_owned(),
        })
    }

    /// The identifier of the repository the old layer declares.
    #[must_use]
    pub fn repository(&self) -> &str {
        &self.repository
    }

    /// The address of the repository the old layer declares, if any.
    #[must_use]
    pub fn url(&self) -> Option<&str> {
        self.url.as_deref()
    }

    /// The identifiers of the old layer, which nothing new may take.
    pub(crate) fn ids(&self) -> &BTreeSet<String> {
        &self.ids
    }

    /// The identifier of the old record that points at `pointer`.
    /// The commit the old layer was read at.
    #[must_use]
    pub fn revision(&self) -> &str {
        &self.revision
    }

    /// The written claim of the old record that points at `pointer`.
    pub(crate) fn claim(&self, pointer: &Pointer) -> Option<&str> {
        let record = self
            .records
            .iter()
            .find(|record| record.pointer.as_ref() == Some(pointer))?;
        record
            .fields
            .iter()
            .find(|(key, _)| key == "claim")
            .map(|(_, value)| value.as_str())
    }

    /// The records of kind `test` that still hold, `stale` ones left out: each identifier,
    /// path, names from the outermost suite to the test, and written claim.
    pub(crate) fn tests(&self) -> Vec<(&str, &str, &[String], &str)> {
        self.records
            .iter()
            .filter(|record| record.stale.is_none())
            .filter_map(|record| match &record.pointer {
                Some(Pointer::Test(path, names)) => {
                    let claim = record
                        .fields
                        .iter()
                        .find(|(key, _)| key == "claim")
                        .map_or("unverified", |(_, value)| value.as_str());
                    Some((record.id.as_str(), path.as_str(), names.as_slice(), claim))
                }
                _ => None,
            })
            .collect()
    }

    /// The text of the old layer.
    #[must_use]
    pub fn layer(&self) -> &str {
        &self.layer
    }

    /// The written value of `key` of the record `record`.
    fn field<'a>(record: &'a Record, key: &str) -> Option<&'a str> {
        record
            .fields
            .iter()
            .find(|(name, _)| name == key)
            .map(|(_, value)| value.as_str())
    }

    /// The records of kind `interface` that still hold, `stale` ones left out: each
    /// identifier and operation, such as `POST /payments/{id}/capture`.
    pub(crate) fn interfaces(&self) -> Vec<(&str, &str)> {
        self.records
            .iter()
            .filter(|record| record.stale.is_none())
            .filter_map(|record| match &record.pointer {
                Some(Pointer::Interface(operation)) => {
                    Some((record.id.as_str(), operation.as_str()))
                }
                _ => None,
            })
            .collect()
    }

    /// Each entity of the old layer: its identifier and the records it cites, in order.
    pub(crate) fn citations(&self) -> Vec<(&str, &[String])> {
        self.entities
            .iter()
            .map(|entity| (entity.id.as_str(), entity.evidence.as_slice()))
            .collect()
    }

    /// The records of kind `capture`: each identifier and the picture it names, which the
    /// next capture replaces (decision record 48).
    pub(crate) fn captures(&self) -> Vec<(&str, Option<&str>)> {
        self.records
            .iter()
            .filter(|record| Self::field(record, "kind") == Some("capture"))
            .map(|record| (record.id.as_str(), Self::field(record, "image")))
            .collect()
    }

    pub(crate) fn record(&self, pointer: &Pointer) -> Option<&str> {
        self.records
            .iter()
            .find(|record| record.pointer.as_ref() == Some(pointer))
            .map(|record| record.id.as_str())
    }

    /// The identifier of the old entity whose first record points at `pointer`.
    pub(crate) fn entity(&self, pointer: &Pointer) -> Option<&str> {
        let record = self.record(pointer)?;
        self.entities
            .iter()
            .find(|entity| entity.evidence.first().map(String::as_str) == Some(record))
            .map(|entity| entity.id.as_str())
    }

    /// Whether the old layer has an entity of this identifier: an entity a recipe draws, as
    /// `module-src-server`, keeps its identifier by its name, which its subject gives.
    pub(crate) fn has_entity(&self, id: &str) -> bool {
        self.entities.iter().any(|entity| entity.id == id)
    }

    /// Whether the old layer has a relation of this identifier.
    pub(crate) fn has_relation(&self, id: &str) -> bool {
        self.relations.iter().any(|relation| relation.id == id)
    }

    /// The identifier of the old relation from `from` to `to`.
    pub(crate) fn relation(&self, from: &str, to: &str) -> Option<&str> {
        self.relations
            .iter()
            .find(|relation| relation.from == from && relation.to == to)
            .map(|relation| relation.id.as_str())
    }

    /// What is kept of the old layer although discovery no longer finds it, given the
    /// identifiers the new discovery writes.
    pub(crate) fn kept(
        &self,
        records: &BTreeSet<String>,
        entities: &BTreeSet<String>,
        relations: &BTreeSet<String>,
    ) -> Kept {
        let mut kept = Kept::default();
        let mut needed: BTreeSet<&str> = self.named.iter().map(String::as_str).collect();
        let mut present: BTreeSet<&str> = entities.iter().map(String::as_str).collect();
        for entity in &self.entities {
            if !self.named.contains(&entity.id) {
                continue;
            }
            needed.extend(entity.evidence.iter().map(String::as_str));
            if entities.contains(&entity.id) {
                // A record gone from an entity that is still found stays cited by it.
                let gone: Vec<String> = entity
                    .evidence
                    .iter()
                    .filter(|id| !records.contains(*id))
                    .cloned()
                    .collect();
                if !gone.is_empty() {
                    kept.cited.insert(entity.id.clone(), gone);
                }
            } else {
                present.insert(&entity.id);
                kept.entities.push(KeptEntity {
                    id: entity.id.clone(),
                    title: entity.title.clone(),
                    text: entity.text.clone().unwrap_or_else(|| entity.title.clone()),
                    evidence: entity.evidence.clone(),
                });
            }
        }
        for relation in &self.relations {
            if relations.contains(&relation.id)
                || !self.named.contains(&relation.id)
                || !present.contains(relation.from.as_str())
                || !present.contains(relation.to.as_str())
            {
                continue;
            }
            needed.extend(relation.evidence.iter().map(String::as_str));
            kept.relations.push(KeptRelation {
                id: relation.id.clone(),
                from: relation.from.clone(),
                to: relation.to.clone(),
                label: relation.label.clone(),
                evidence: relation.evidence.clone(),
            });
        }
        for record in &self.records {
            if records.contains(&record.id) || !needed.contains(record.id.as_str()) {
                continue;
            }
            // A record already stale keeps the revision where it last held.
            let last = record
                .stale
                .clone()
                .or_else(|| record.revision.clone())
                .unwrap_or_else(|| self.revision.clone());
            let mut lines = vec![format!("  - id: {}", record.id)];
            lines.extend(
                record
                    .fields
                    .iter()
                    .map(|(key, value)| format!("    {key}: {value}")),
            );
            lines.push(format!("    revision: {last}"));
            lines.push(format!("    stale: {last}"));
            kept.records.push(lines.join("\n"));
            kept.stale.push(record.id.clone());
        }
        let carried: BTreeSet<&str> = records
            .iter()
            .chain(entities)
            .chain(relations)
            .map(String::as_str)
            .chain(kept.entities.iter().map(|entity| entity.id.as_str()))
            .chain(kept.relations.iter().map(|relation| relation.id.as_str()))
            .chain(kept.stale.iter().map(String::as_str))
            .collect();
        kept.dropped = self
            .ids
            .iter()
            .filter(|id| !carried.contains(id.as_str()))
            .cloned()
            .collect();
        kept
    }

    /// What an author must hear about a new layer: each value an override keeps whose
    /// generated value changed, and each override that names an object the new layer no
    /// longer has.
    pub(crate) fn report(&self, new: &str) -> Report {
        let old = values(&lcl::parse(&self.layer).root);
        let fresh = values(&lcl::parse(new).root);
        let present = identifiers(&lcl::parse(new).root);
        let mut report = Report::default();
        for author in &self.authors {
            let tree = lcl::parse(author);
            let Some(overrides) = tree.root.get("overrides") else {
                continue;
            };
            for (what, id, key) in overridden(overrides) {
                if !present.contains(&id) {
                    report.orphaned.push(format!("the {what} `{id}`"));
                    continue;
                }
                let place = (what.clone(), id.clone(), key.clone());
                let (before, after) = (old.get(&place), fresh.get(&place));
                if before != after && before.is_some() {
                    report.changed.push(format!(
                        "the generated {key} of the {what} `{id}` changed from {} to {}, and the override keeps its own",
                        shown(before),
                        shown(after)
                    ));
                }
            }
        }
        report.orphaned.sort();
        report.orphaned.dedup();
        report
    }
}

/// An entity kept while its code is gone.
pub(crate) struct KeptEntity {
    pub id: String,
    pub title: String,
    pub text: String,
    pub evidence: Vec<String>,
}

/// A relation kept while the call is gone.
pub(crate) struct KeptRelation {
    pub id: String,
    pub from: String,
    pub to: String,
    pub label: String,
    pub evidence: Vec<String>,
}

/// What a regeneration keeps of the old layer.
#[derive(Default)]
pub(crate) struct Kept {
    /// The written blocks of the records kept stale.
    pub records: Vec<String>,
    /// The identifiers of the records kept stale.
    pub stale: Vec<String>,
    pub entities: Vec<KeptEntity>,
    pub relations: Vec<KeptRelation>,
    /// For an entity still found, the records it cited that are kept stale.
    pub cited: BTreeMap<String, Vec<String>>,
    /// The identifiers of the old layer that the new one does not carry.
    pub dropped: Vec<String>,
    /// Each entity kept whose records, other than its source, one new entity alone also
    /// cites: likely the same code under a new name.
    pub renamed: Vec<(String, String)>,
}

/// What a regeneration tells the author.
#[derive(Debug, Default, Clone, PartialEq, Eq)]
pub struct Report {
    /// Each overridden value whose generated value changed, in words.
    pub changed: Vec<String>,
    /// Each object an override names that the new layer does not have.
    pub orphaned: Vec<String>,
}

/// The pointer of a record, from its kind.
fn pointer(node: &Node) -> Option<Pointer> {
    let path = text(node, "path")?.to_owned();
    match text(node, "kind")? {
        "source" => Some(Pointer::Source(path, text(node, "symbol")?.to_owned())),
        "interface" => Some(Pointer::Interface(text(node, "operation")?.to_owned())),
        "test" => Some(Pointer::Test(path, list(node, "test"))),
        _ => None,
    }
}

/// The written value of a node, a sequence written in flow form.
fn written(node: &Node, source: &str) -> String {
    match (node.items(), source.trim_start().starts_with('<')) {
        // A layer of XML: its values written as YAML, the text the new layer is made of
        // before it is written in XML (decision record 43).
        (_, true) => lcl::convert::inline(node),
        (Some(items), false) => format!(
            "[{}]",
            items
                .iter()
                .map(|item| written(item, source))
                .collect::<Vec<_>>()
                .join(", ")
        ),
        (None, false) => node.span.text(source).trim().to_owned(),
    }
}

/// The overridden places of an author's `overrides`: what, the identifier, and the key.
fn overridden(overrides: &Node) -> Vec<(String, String, String)> {
    let mut places = Vec::new();
    let mut add = |what: &str, node: &Node, id_key: &str| {
        let Some(id) = text(node, id_key) else { return };
        for entry in node.entries().unwrap_or_default() {
            if !matches!(
                entry.key.name.as_str(),
                "id" | "entity" | "relation" | "appearances" | "hidden"
            ) {
                places.push((what.to_owned(), id.to_owned(), entry.key.name.clone()));
            }
        }
    };
    for record in items(overrides, "evidence") {
        add("record", record, "id");
    }
    if let Some(model) = overrides.get("model") {
        for entity in items(model, "entities") {
            add("entity", entity, "id");
        }
        for relation in items(model, "relations") {
            add("relation", relation, "id");
        }
    }
    for view in items(overrides, "views") {
        if text(view, "id") != Some("code") {
            continue;
        }
        for appearance in items(view, "appearances") {
            add("box", appearance, "entity");
        }
    }
    places
}

/// The values the report compares, by what, identifier and key.
fn values(root: &Node) -> BTreeMap<(String, String, String), String> {
    let mut found = BTreeMap::new();
    let mut add = |what: &str, node: &Node, id_key: &str| {
        let Some(id) = text(node, id_key) else { return };
        for entry in node.entries().unwrap_or_default() {
            if let Some(scalar) = entry.value.scalar() {
                found.insert(
                    (what.to_owned(), id.to_owned(), entry.key.name.clone()),
                    scalar.value.clone(),
                );
            }
        }
    };
    for record in items(root, "evidence") {
        add("record", record, "id");
    }
    if let Some(model) = root.get("model") {
        for entity in items(model, "entities") {
            add("entity", entity, "id");
        }
        for relation in items(model, "relations") {
            add("relation", relation, "id");
        }
    }
    for view in items(root, "views") {
        if text(view, "id") == Some("code") {
            for appearance in items(view, "appearances") {
                add("box", appearance, "entity");
            }
        }
    }
    found
}

/// The identifiers of the records, entities and relations of a layer.
fn identifiers(root: &Node) -> BTreeSet<String> {
    let model = root.get("model");
    items(root, "evidence")
        .iter()
        .chain(
            model
                .map(|model| items(model, "entities"))
                .unwrap_or_default(),
        )
        .chain(
            model
                .map(|model| items(model, "relations"))
                .unwrap_or_default(),
        )
        .filter_map(|node| text(node, "id").map(str::to_owned))
        .collect()
}

/// A value of the report, quoted, or "nothing".
fn shown(value: Option<&String>) -> String {
    value.map_or_else(|| "nothing".to_owned(), |value| format!("\"{value}\""))
}

/// Call `found` with the value of every scalar under `node`.
fn scalars(node: &Node, found: &mut impl FnMut(&str)) {
    if let Some(scalar) = node.scalar() {
        found(&scalar.value);
    }
    for item in node.items().unwrap_or_default() {
        scalars(item, found);
    }
    for entry in node.entries().unwrap_or_default() {
        scalars(&entry.value, found);
    }
}

fn items<'a>(node: &'a Node, key: &str) -> &'a [Node] {
    node.get(key).and_then(Node::items).unwrap_or_default()
}

fn text<'a>(node: &'a Node, key: &str) -> Option<&'a str> {
    node.get(key)
        .and_then(Node::scalar)
        .map(|scalar| scalar.value.as_str())
}

fn list(node: &Node, key: &str) -> Vec<String> {
    items(node, key)
        .iter()
        .filter_map(|item| item.scalar().map(|scalar| scalar.value.clone()))
        .collect()
}

#[cfg(test)]
mod tests {
    use super::Previous;

    const HEAD: &str = "lcl: 1.0\ndocument: {id: x, title: y}\nrepositories:\n  - {id: shop, revision: 076d833c88aebe2da6ed245dddd7b36daf2badcd}\n";

    #[test]
    fn the_report_names_a_changed_value_under_an_override_and_an_override_left_alone() {
        let old = format!(
            "{HEAD}model:\n  entities:\n    - {{id: pay, title: pay}}\n    - {{id: gone, title: gone}}\n"
        );
        let new = format!("{HEAD}model:\n  entities:\n    - {{id: pay, title: payNow}}\n");
        let author = "overrides:\n  model:\n    entities:\n      - {id: pay, title: Pay}\n      - {id: gone, title: Gone}\n";
        let previous = Previous::read(&old, vec![author.to_owned()]).unwrap();
        let report = previous.report(&new);
        assert_eq!(
            report.changed,
            [
                "the generated title of the entity `pay` changed from \"pay\" to \"payNow\", and the override keeps its own"
            ]
        );
        assert_eq!(report.orphaned, ["the entity `gone`"]);
    }

    #[test]
    fn a_layer_with_no_repository_is_not_one_discovery_wrote() {
        let refused = Previous::read("lcl: 1.0\ndocument: {id: x, title: y}\n", Vec::new());
        assert_eq!(
            refused.err().as_deref(),
            Some("it declares 0 repositories, and a layer that discovery wrote declares one")
        );
    }
}
