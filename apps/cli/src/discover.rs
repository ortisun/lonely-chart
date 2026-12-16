//! The command `discover`: a repository read into a document whose claims cite their
//! evidence (design 26, Build step 3).

use std::path::Path;
use std::process::ExitCode;

use lcl_discover::regenerate::Previous;
use lcl_discover::{Limits, Options, Refusal};

use crate::UNUSABLE_INPUT;

/// Read the repository in `folder` and write its document to `out`, making its folder when
/// missing, or to `<repository>.lcl.xml` in the current folder. An existing file is never
/// overwritten. The document is written in XML, the primary spelling, unless `out` ends in
/// `.lcl`, which names a document of YAML (decision record 43). With `facts`, the facts the
/// analyzers read are written to that file too.
pub fn discover(
    folder: &Path,
    out: Option<&Path>,
    facts: Option<&Path>,
    flows: Option<&Path>,
    options: &Options,
) -> ExitCode {
    let found = match lcl_discover::discover(folder, options, &Limits::default()) {
        Ok(found) => found,
        Err(refusal) => return refused(&refusal),
    };
    notes(&found);
    let target = out.map_or_else(
        || {
            Path::new(&format!(
                "{}{}",
                found.repository,
                lcl::Syntax::Xml.extension()
            ))
            .to_path_buf()
        },
        Path::to_path_buf,
    );
    let document = match spelled(&found.document, &target) {
        Ok(document) => document,
        Err(status) => return status,
    };
    if target.exists() {
        eprintln!(
            "error: `{}` exists, and discovery never overwrites a file. Remove it, give another with `--out`, or replace a generated layer with `--regenerate`.",
            target.display()
        );
        return ExitCode::from(UNUSABLE_INPUT);
    }
    // The folder of `--out` is made when missing, such as `generated` beside the author's
    // document, where a story reads its generated layer (decision record 34).
    let made = target
        .parent()
        .filter(|parent| !parent.as_os_str().is_empty() && !parent.exists())
        .map_or(Ok(()), std::fs::create_dir_all);
    if let Err(error) = made.and_then(|()| std::fs::write(&target, &document)) {
        eprintln!("error: `{}` cannot be written: {error}.", target.display());
        return ExitCode::from(UNUSABLE_INPUT);
    }
    println!("{}", summary(&found, "Wrote", &target));
    write_inventory(&found, &target, facts, flows)
}

/// The path of the inventory beside a layer: `<repository>.inventory.json` in its folder.
fn inventory_path(found: &lcl_discover::Discovery, layer: &Path) -> std::path::PathBuf {
    layer
        .parent()
        .unwrap_or_else(|| Path::new(""))
        .join(format!("{}.inventory.json", found.repository))
}

/// Write the inventory beside the layer, replacing the one an earlier discovery wrote
/// (design 29, Contract 1), the facts to `facts` when it is given (Contract 2), and the flows
/// to `flows` when it is given (Decision 3).
fn write_inventory(
    found: &lcl_discover::Discovery,
    layer: &Path,
    facts: Option<&Path>,
    flows: Option<&Path>,
) -> ExitCode {
    let inventory = inventory_path(found, layer);
    let mut files = vec![(
        inventory,
        found.inventory.to_json(),
        "the inventory of every file",
    )];
    // The Mermaid files of the views the recipes drew, by their path from the story's folder,
    // `generated/<repository>/`, where its views name them (design 29, Contract 4).
    let folder = layer.parent().unwrap_or_else(|| Path::new(""));
    let folder = if lcl::layers::is_layer(&layer.to_string_lossy()) {
        folder.parent().unwrap_or_else(|| Path::new(""))
    } else {
        folder
    };
    for (path, text) in &found.diagrams {
        let path = folder.join(path);
        let made = path
            .parent()
            .filter(|parent| !parent.as_os_str().is_empty())
            .map_or(Ok(()), std::fs::create_dir_all);
        if let Err(error) = made.and_then(|()| crate::replace_file(&path, text.as_bytes())) {
            eprintln!("error: `{}` cannot be written: {error}.", path.display());
            return ExitCode::from(UNUSABLE_INPUT);
        }
    }
    if let Some((first, _)) = found.diagrams.first() {
        let drawn = folder.join(Path::new(first).parent().unwrap_or_else(|| Path::new("")));
        println!(
            "Wrote {} {} of Mermaid the views draw to `{}`.",
            found.diagrams.len(),
            if found.diagrams.len() == 1 {
                "file"
            } else {
                "files"
            },
            drawn.display()
        );
    }
    if let Some(facts) = facts {
        files.push((
            facts.to_path_buf(),
            found.facts.to_json(),
            "the facts the analyzers read",
        ));
    }
    if let Some(flows) = flows {
        files.push((
            flows.to_path_buf(),
            found.flows.to_json(),
            "the flows the tracer followed",
        ));
    }
    for (path, text, what) in files {
        let made = path
            .parent()
            .filter(|folder| !folder.as_os_str().is_empty())
            .map_or(Ok(()), std::fs::create_dir_all);
        if let Err(error) = made.and_then(|()| crate::replace_file(&path, text.as_bytes())) {
            eprintln!("error: `{}` cannot be written: {error}.", path.display());
            return ExitCode::from(UNUSABLE_INPUT);
        }
        println!("Wrote {what} to `{}`.", path.display());
    }
    ExitCode::SUCCESS
}

/// Discover the repository in `folder` again over the generated layer at `out`, and write
/// the new layer in its place in one step (decision record 34), in the spelling its name
/// gives: XML for `.lcl.xml`, YAML for a layer of `.lcl` written before decision record 43.
/// The author's documents are the documents, `.lcl.xml` or `.lcl`, beside the layer's folder
/// `generated` that name its repository under `generated`; what they name is kept while its
/// code is gone. With `facts`, the facts the analyzers read are written to that file too.
pub fn regenerate(
    folder: &Path,
    out: Option<&Path>,
    facts: Option<&Path>,
    flows: Option<&Path>,
    options: &Options,
) -> ExitCode {
    let Some(target) = out else {
        eprintln!("error: `--regenerate` replaces a generated layer: name it with `--out`.");
        return ExitCode::from(UNUSABLE_INPUT);
    };
    let layer = match read_text(target) {
        Ok(text) => text,
        Err(why) => {
            eprintln!(
                "error: `{}` cannot be replaced: {why}. `--regenerate` replaces a layer that discovery wrote.",
                target.display()
            );
            return ExitCode::from(UNUSABLE_INPUT);
        }
    };
    let repository = match Previous::read(&layer, Vec::new()) {
        Ok(previous) => previous.repository().to_owned(),
        Err(why) => {
            eprintln!(
                "error: `{}` is not a layer that discovery wrote: {why}.",
                target.display()
            );
            return ExitCode::from(UNUSABLE_INPUT);
        }
    };
    let (documents, authors) = authors_of(target, &repository);
    let previous = match Previous::read(&layer, authors) {
        Ok(previous) => previous,
        Err(why) => {
            eprintln!(
                "error: `{}` is not a layer that discovery wrote: {why}.",
                target.display()
            );
            return ExitCode::from(UNUSABLE_INPUT);
        }
    };
    let found = match lcl_discover::regenerate(folder, options, &previous, &Limits::default()) {
        Ok(found) => found,
        Err(refusal) => return refused(&refusal),
    };
    notes(&found);
    let document = match spelled(&found.document, target) {
        Ok(document) => document,
        Err(status) => return status,
    };
    if let Err(error) = crate::replace_file(target, document.as_bytes()) {
        eprintln!("error: `{}` cannot be written: {error}.", target.display());
        return ExitCode::from(UNUSABLE_INPUT);
    }
    println!("{}", summary(&found, "Rewrote", target));
    if documents.is_empty() {
        println!(
            "note: no document beside the folder `generated` reads `{repository}`, so nothing was kept for an author."
        );
    }
    if let Some(regeneration) = &found.regeneration {
        tell(regeneration, &documents);
    }
    write_inventory(&found, target, facts, flows)
}

/// Tell the author what a regeneration kept, dropped and changed under an override.
fn tell(regeneration: &lcl_discover::Regeneration, documents: &[String]) {
    let kept: Vec<String> = regeneration
        .entities
        .iter()
        .map(|id| format!("the entity `{id}`"))
        .chain(
            regeneration
                .relations
                .iter()
                .map(|id| format!("the relation `{id}`")),
        )
        .chain(
            regeneration
                .stale
                .iter()
                .map(|id| format!("the record `{id}`")),
        )
        .collect();
    if !kept.is_empty() {
        let stale = if regeneration.stale.is_empty() {
            ""
        } else {
            " A record kept is marked `stale` at the revision where it last held."
        };
        println!(
            "Kept what {} {} although discovery no longer finds it: {}.{stale}",
            listed(documents),
            if documents.len() == 1 {
                "names"
            } else {
                "name"
            },
            joined(&kept),
        );
    }
    for (old, new) in &regeneration.renamed {
        println!(
            "note: `{old}` may now be `{new}`: both cite the same operation or tests. Move what names `{old}` to `{new}`, and the next regeneration drops `{old}`."
        );
    }
    if !regeneration.dropped.is_empty() {
        println!(
            "Dropped {} that no document names.",
            crate::report::plural(regeneration.dropped.len(), "identifier", "identifiers")
        );
    }
    for changed in &regeneration.report.changed {
        println!("note: {}{}.", changed[..1].to_uppercase(), &changed[1..]);
    }
    for orphaned in &regeneration.report.orphaned {
        println!(
            "warning: An override names {orphaned}, which the new layer does not have: the document reports `LCL-R050` until the override is removed."
        );
    }
}

/// The text of a regular file of at most the size of a document.
pub(crate) fn read_text(path: &Path) -> Result<String, String> {
    let metadata = std::fs::symlink_metadata(path).map_err(|error| format!("{error}"))?;
    if !metadata.is_file() {
        return Err("it is not a regular file".to_owned());
    }
    if metadata.len() > lcl::syntax::MAX_FILE_BYTES as u64 {
        return Err(format!(
            "it has more than {} bytes",
            lcl::syntax::MAX_FILE_BYTES
        ));
    }
    let bytes = std::fs::read(path).map_err(|error| format!("{error}"))?;
    String::from_utf8(bytes).map_err(|_| "it is not text in UTF-8".to_owned())
}

/// The document discovery gave, in XML, written in the spelling the name of `target` gives:
/// as it is for `.lcl.xml` or any other name, in YAML for `.lcl`.
fn spelled(document: &str, target: &Path) -> Result<String, ExitCode> {
    if lcl::Syntax::of_path(target) != Some(lcl::Syntax::Yaml) {
        return Ok(document.to_owned());
    }
    lcl::convert::convert(document, lcl::Syntax::Xml, lcl::Syntax::Yaml).map_err(|_| {
        eprintln!(
            "error: the layer cannot be written in YAML without changing what it means. Name it `.lcl.xml`, the primary spelling."
        );
        ExitCode::from(UNUSABLE_INPUT)
    })
}

/// The names and texts of the author's documents that read the layer at `layer`: the
/// regular documents, `.lcl.xml` or `.lcl`, of the folder that holds its folder `generated`,
/// each naming `repository` under `generated`. A link is not followed.
pub(crate) fn authors_of(layer: &Path, repository: &str) -> (Vec<String>, Vec<String>) {
    let mut found = Vec::new();
    let story = layer
        .parent()
        .filter(|folder| {
            folder
                .file_name()
                .is_some_and(|name| name == lcl::layers::FOLDER)
        })
        .and_then(Path::parent)
        .map(|story| {
            if story.as_os_str().is_empty() {
                Path::new(".")
            } else {
                story
            }
        });
    let Some(story) = story else {
        return (Vec::new(), Vec::new());
    };
    let Ok(entries) = std::fs::read_dir(story) else {
        return (Vec::new(), Vec::new());
    };
    for entry in entries.flatten() {
        let path = entry.path();
        if lcl::Syntax::of_path(&path).is_none() {
            continue;
        }
        let Ok(text) = read_text(&path) else { continue };
        let reads = lcl::parse(&text)
            .root
            .get("generated")
            .and_then(lcl::syntax::Node::items)
            .unwrap_or_default()
            .iter()
            .any(|item| {
                item.get("repository")
                    .and_then(lcl::syntax::Node::scalar)
                    .is_some_and(|scalar| scalar.value == repository)
            });
        if reads {
            found.push((entry.file_name().to_string_lossy().into_owned(), text));
        }
    }
    found.sort();
    found.into_iter().unzip()
}

/// Names in code format, joined with commas and "and".
fn listed(names: &[String]) -> String {
    joined(
        &names
            .iter()
            .map(|name| format!("`{name}`"))
            .collect::<Vec<_>>(),
    )
}

/// Texts joined with commas and "and".
fn joined(texts: &[String]) -> String {
    match texts {
        [] => String::new(),
        [one] => one.clone(),
        [rest @ .., last] => format!("{} and {last}", rest.join(", ")),
    }
}

/// The line that says what discovery read and wrote.
fn summary(found: &lcl_discover::Discovery, verb: &str, target: &Path) -> String {
    let short = &found.revision[..7];
    let untested = if found.uncited_tests == 0 {
        String::new()
    } else {
        format!(
            " {} tests call no exported function and are left out.",
            found.uncited_tests
        )
    };
    format!(
        "Read {} files of `{}` at {short}. {verb} `{}`: {} entities, {} relations and {} records of evidence, each `unverified` or `documented` until a person or a test checks it.{untested}",
        found.files,
        found.repository,
        target.display(),
        found.entities,
        found.relations,
        found.records,
    )
}

/// The coverage of the sweep, the files changed since Git tracked them, and the files read
/// in part.
fn notes(found: &lcl_discover::Discovery) {
    println!("{}.", found.inventory.summary());
    let modified: Vec<&str> = found
        .inventory
        .files
        .iter()
        .filter(|file| file.modified)
        .map(|file| file.path.as_str())
        .collect();
    if !modified.is_empty() {
        println!(
            "note: {} files differ from what Git tracks, so their lines are cited as they are on disk and may not hold at {}: {}. Commit them and run discovery again.",
            modified.len(),
            &found.revision[..7],
            joined(
                &modified
                    .iter()
                    .map(|path| format!("`{path}`"))
                    .collect::<Vec<_>>()
            )
        );
    }
    for path in &found.broken {
        println!(
            "note: `{path}` has a part the parser could not read; what it could read is kept."
        );
    }
}

/// Report a refusal and give the status it ends with.
fn refused(refusal: &Refusal) -> ExitCode {
    let unusable = matches!(
        refusal,
        Refusal::Unreadable(_) | Refusal::Option(_) | Refusal::NoRevision
    );
    if unusable {
        eprintln!("error: {refusal}");
        return ExitCode::from(UNUSABLE_INPUT);
    }
    println!("error: {refusal}");
    if let Refusal::Invalid(diagnostics, document) = refusal {
        let index = lcl::LineIndex::new(document);
        for diagnostic in diagnostics {
            print!(
                "{}",
                crate::report::render(Path::new("<discovered>"), document, &index, diagnostic)
            );
        }
    }
    ExitCode::FAILURE
}
