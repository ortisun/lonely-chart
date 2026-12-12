//! Bundles on the command line: `build --package` writes one, `validate` and `build` read
//! one, and `unpack` writes the files of one into a new folder, or a library's into the
//! folder of a story (design 21, decision record 31).
//!
//! The checks themselves are in `lcl-package`, which reads and writes no file. This module
//! reads the files a document names without following a link, and writes a bundle's files
//! only into a folder it has just made.

use std::collections::BTreeMap;
use std::io::Read as _;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use lcl_package::content::{Kind, refused_path};
use lcl_package::{MAX_ARCHIVE_BYTES, Reading, Refusal};

use crate::{UNUSABLE_INPUT, report};

/// True when a path names a bundle, by its extension `.lcpkg`.
pub fn is_bundle(path: &Path) -> bool {
    path.extension()
        .is_some_and(|extension| extension == "lcpkg")
}

/// The program that writes a bundle, for its manifest.
fn written_by() -> String {
    format!("lonely-chart {}", env!("CARGO_PKG_VERSION"))
}

/// A refusal as a person reads it in a terminal: what is wrong, and the entry of the archive
/// or the file it is about.
///
/// ```text
/// error[LCL-R021]: The entry `../outside.mmd` has a name a bundle refuses: its part `..` starts or ends with `.`.
///   --> story.lcpkg: ../outside.mmd
/// ```
pub fn render(file: &Path, refusal: &Refusal) -> String {
    let place = refusal
        .entry
        .as_ref()
        .map_or_else(String::new, |entry| format!(": {entry}"));
    format!(
        "{}[{}]: {}\n  --> {}{place}\n\n",
        refusal.severity.as_str(),
        refusal.code,
        refusal.message,
        file.display()
    )
}

/// Read and check a bundle. A file that is not a regular file, or that cannot be read, ends
/// the command; a file too large is refused by its size, unread, with `LCL-R024`.
pub fn open(file: &Path) -> Result<Reading, ExitCode> {
    let fail = |error: std::io::Error| {
        eprintln!("`{}` cannot be read: {error}.", file.display());
        ExitCode::from(UNUSABLE_INPUT)
    };
    // Before opening: opening a named pipe waits for a writer.
    let metadata = std::fs::metadata(file).map_err(fail)?;
    if !metadata.is_file() {
        eprintln!(
            "`{}` cannot be read: it is not a regular file.",
            file.display()
        );
        return Err(ExitCode::from(UNUSABLE_INPUT));
    }
    if metadata.len() > MAX_ARCHIVE_BYTES as u64 {
        return Ok(Reading {
            bundle: None,
            refusals: vec![Refusal::error(
                "LCL-R024",
                None,
                format!(
                    "The archive has {} bytes, more than the {MAX_ARCHIVE_BYTES} a bundle may have.",
                    metadata.len()
                ),
            )],
        });
    }
    let mut bytes = Vec::new();
    std::fs::File::open(file)
        .and_then(|handle| {
            handle
                .take(MAX_ARCHIVE_BYTES as u64 + 1)
                .read_to_end(&mut bytes)
        })
        .map_err(fail)?;
    Ok(lcl_package::read(&bytes))
}

/// Write the bundle of a document that compiled without an error: the files its views name,
/// the libraries of the author's own it imports and the generated layers it reads are read
/// from its folder, each without
/// passing through a link, then packed. A file at `libraries/<owner>/<name>/library.lcl` is
/// a library, and gives the bundle of that library.
pub fn pack(file: &Path, source: &str) -> Result<Vec<u8>, Vec<Refusal>> {
    if let Some(name) = crate::library_name(file) {
        return lcl_package::write_library(&name, source, &written_by());
    }
    let folder = file
        .parent()
        .filter(|parent| !parent.as_os_str().is_empty())
        .unwrap_or(Path::new("."));
    let mut files = BTreeMap::new();
    let mut refusals = Vec::new();
    for path in lcl_package::sources(source)
        .into_iter()
        .chain(lcl_package::libraries(source))
        .chain(lcl_package::layers(source))
    {
        if files.contains_key(&path) {
            continue;
        }
        match gather(folder, &path) {
            Ok(bytes) => {
                files.insert(path, bytes);
            }
            Err(refusal) => refusals.push(refusal),
        }
    }
    if !refusals.is_empty() {
        return Err(refusals);
    }
    lcl_package::write(source, &files, &written_by())
}

/// The bytes of one file a document names. Every part of its path, from the document's
/// folder down, is looked at without following it: a folder for each part but the last, a
/// regular file for the last, and no symbolic link anywhere, so that a link planted in a
/// folder from someone else cannot put a file from outside it into a bundle.
fn gather(folder: &Path, path: &str) -> Result<Vec<u8>, Refusal> {
    if let Some(problem) = refused_path(path) {
        return Err(Refusal::error(
            "LCL-R021",
            Some(path),
            format!("The path `{path}` is refused: {problem}. Rename the file and its `source`."),
        ));
    }
    let Some(kind) = Kind::of(path) else {
        return Err(Refusal::error(
            "LCL-R027",
            Some(path),
            format!(
                "The file `{path}` is of a kind a bundle does not hold: `.mmd`, `.svg` and `.png` files."
            ),
        ));
    };
    let cannot = |why: String| {
        Refusal::error(
            "LCL-R032",
            Some(path),
            format!("The file `{path}` cannot be packed: {why}."),
        )
    };
    let parts: Vec<&str> = path.split('/').collect();
    let mut at = folder.to_path_buf();
    for (number, part) in parts.iter().enumerate() {
        at.push(part);
        let metadata = std::fs::symlink_metadata(&at)
            .map_err(|error| cannot(format!("`{}` cannot be read: {error}", at.display())))?;
        let last = number + 1 == parts.len();
        if metadata.file_type().is_symlink() {
            return Err(cannot(format!(
                "`{}` is a symbolic link, and a bundle packs only the files inside the document's folder, following no link",
                at.display()
            )));
        }
        if last && !metadata.is_file() {
            return Err(cannot("it is not a regular file".to_owned()));
        }
        if !last && !metadata.is_dir() {
            return Err(cannot(format!("`{}` is not a folder", at.display())));
        }
        if last && metadata.len() > kind.largest() as u64 {
            return Err(too_large(path, metadata.len(), kind));
        }
    }
    let mut bytes = Vec::new();
    std::fs::File::open(&at)
        .and_then(|handle| {
            handle
                .take(kind.largest() as u64 + 1)
                .read_to_end(&mut bytes)
        })
        .map_err(|error| cannot(error.to_string()))?;
    if bytes.len() > kind.largest() {
        return Err(too_large(path, bytes.len() as u64, kind));
    }
    Ok(bytes)
}

fn too_large(path: &str, size: u64, kind: Kind) -> Refusal {
    Refusal::error(
        "LCL-R024",
        Some(path),
        format!(
            "The file `{path}` has {size} bytes, more than the {} a file of its kind may have in a bundle.",
            kind.largest()
        ),
    )
}

/// Write the files of a bundle into a new folder: the document and the files it names, not
/// the manifest, which `build --package` writes again. The bundle is checked whole before
/// anything is written; the folder must not exist, and the command makes it, so that no
/// link can be waiting inside; each file is created new. When writing fails, the folder is
/// removed.
pub fn unpack(bundle: &Path, folder: &Path) -> ExitCode {
    let reading = match open(bundle) {
        Ok(reading) => reading,
        Err(status) => return status,
    };
    let mut counts = report::Counts::default();
    for refusal in &reading.refusals {
        print!("{}", render(bundle, refusal));
        counts.add(refusal.severity);
    }
    let Some(read) = reading.bundle else {
        println!("Checked 1 bundle: {} Unpacked nothing.", found(&counts));
        return ExitCode::FAILURE;
    };
    if let Some(name) = read.library() {
        // The library itself is checked before anything is written, so that a library a
        // story cannot use never enters its folder.
        let text = String::from_utf8_lossy(read.document());
        let shown = bundle.join(lcl::library::FILE);
        let diagnostics = lcl::library::check(name, &text);
        if !diagnostics.is_empty() {
            let index = lcl::LineIndex::new(&text);
            for diagnostic in &diagnostics {
                print!("{}", report::render(&shown, &text, &index, diagnostic));
                counts.add(diagnostic.severity);
            }
        }
        if lcl::diagnostic::has_error(&diagnostics) {
            println!("Checked 1 bundle: {} Unpacked nothing.", found(&counts));
            return ExitCode::FAILURE;
        }
        return unpack_library(name, read.document(), folder, &counts);
    }
    if let Err(error) = std::fs::create_dir(folder) {
        if error.kind() == std::io::ErrorKind::AlreadyExists {
            eprintln!(
                "`{}` exists. Give the name of a new folder: `unpack` writes into nothing that exists.",
                folder.display()
            );
        } else {
            eprintln!("`{}` cannot be made: {error}.", folder.display());
        }
        return ExitCode::from(UNUSABLE_INPUT);
    }
    let written = (|| -> std::io::Result<usize> {
        use std::io::Write as _;
        let mut count = 0;
        for (path, bytes) in read.files() {
            let mut target = PathBuf::from(folder);
            let path = unpacked_name(path, bytes);
            let parts: Vec<&str> = path.split('/').collect();
            for part in &parts[..parts.len() - 1] {
                target.push(part);
                if !target.is_dir() {
                    std::fs::create_dir(&target)?;
                }
            }
            target.push(parts[parts.len() - 1]);
            let mut file = std::fs::OpenOptions::new()
                .write(true)
                .create_new(true)
                .open(&target)?;
            file.write_all(bytes)?;
            count += 1;
        }
        Ok(count)
    })();
    match written {
        Ok(count) => {
            println!(
                "Checked 1 bundle: {} Unpacked {} into `{}`.",
                found(&counts),
                report::plural(count, "file", "files"),
                folder.display()
            );
            ExitCode::SUCCESS
        }
        Err(error) => {
            let _ = std::fs::remove_dir_all(folder);
            eprintln!(
                "`{}` cannot be written: {error}. Nothing was left there.",
                folder.display()
            );
            ExitCode::from(UNUSABLE_INPUT)
        }
    }
}

/// The name a file of a bundle is unpacked as. A bundle keeps its document at
/// `document.lcl` in either spelling, told apart by its first character; on disk the
/// extension decides the spelling, so a document in XML is unpacked as `document.lcl.xml`.
fn unpacked_name<'a>(path: &'a str, bytes: &[u8]) -> std::borrow::Cow<'a, str> {
    let xml =
        std::str::from_utf8(bytes).is_ok_and(|text| lcl::Syntax::of_text(text) == lcl::Syntax::Xml);
    if path == lcl_package::DOCUMENT && xml {
        std::borrow::Cow::Owned(format!("{path}.xml"))
    } else {
        std::borrow::Cow::Borrowed(path)
    }
}

/// Write the library of a library's bundle into the folder of a story, at
/// `libraries/<owner>/<name>/library.lcl`. The story's folder must exist; `libraries` and
/// the owner's folder are made when missing and must otherwise be folders, not links; the
/// library's own folder must not exist, so that `unpack` replaces no library: remove the old
/// version first. When writing fails, what was made is removed.
fn unpack_library(name: &str, text: &[u8], story: &Path, counts: &report::Counts) -> ExitCode {
    let is_folder = |path: &Path| {
        std::fs::symlink_metadata(path).is_ok_and(|metadata| metadata.file_type().is_dir())
    };
    if !is_folder(story) {
        eprintln!(
            "`{}` is not the folder of a story. The bundle of a library unpacks into the folder of the story that imports it.",
            story.display()
        );
        return ExitCode::from(UNUSABLE_INPUT);
    }
    let (owner, own) = name.split_once('/').unwrap_or((name, name));
    let mut made: Vec<PathBuf> = Vec::new();
    let mut target = story.join("libraries");
    for part in [None, Some(owner)] {
        if let Some(part) = part {
            target.push(part);
        }
        match std::fs::symlink_metadata(&target) {
            Ok(metadata) if metadata.file_type().is_dir() => {}
            Ok(_) => {
                eprintln!(
                    "`{}` is not a folder. `unpack` writes a library only into folders it can see are folders.",
                    target.display()
                );
                return ExitCode::from(UNUSABLE_INPUT);
            }
            Err(_) => {
                if let Err(error) = std::fs::create_dir(&target) {
                    eprintln!("`{}` cannot be made: {error}.", target.display());
                    return ExitCode::from(UNUSABLE_INPUT);
                }
                made.push(target.clone());
            }
        }
    }
    target.push(own);
    let remove = |made: &[PathBuf]| {
        for folder in made.iter().rev() {
            let _ = std::fs::remove_dir_all(folder);
        }
    };
    if let Err(error) = std::fs::create_dir(&target) {
        if error.kind() == std::io::ErrorKind::AlreadyExists {
            eprintln!(
                "`{}` exists: the story holds the library `{name}` already. Remove that folder to put this version in its place.",
                target.display()
            );
        } else {
            eprintln!("`{}` cannot be made: {error}.", target.display());
        }
        remove(&made);
        return ExitCode::from(UNUSABLE_INPUT);
    }
    made.push(target.clone());
    let file = target.join(lcl::library::FILE);
    let written = (|| -> std::io::Result<()> {
        use std::io::Write as _;
        std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&file)?
            .write_all(text)
    })();
    match written {
        Ok(()) => {
            println!(
                "Checked 1 bundle: {} Unpacked the library `{name}` into `{}`. Import it with `library: {name}`.",
                found(counts),
                file.display()
            );
            ExitCode::SUCCESS
        }
        Err(error) => {
            remove(&made);
            eprintln!(
                "`{}` cannot be written: {error}. Nothing was left there.",
                file.display()
            );
            ExitCode::from(UNUSABLE_INPUT)
        }
    }
}

/// What a check found, as a clause: `no problems.`, or the counts.
fn found(counts: &report::Counts) -> String {
    if counts.errors + counts.warnings + counts.info == 0 {
        return "no problems.".to_owned();
    }
    let mut parts = Vec::new();
    if counts.errors > 0 {
        parts.push(report::plural(counts.errors, "error", "errors"));
    }
    if counts.warnings > 0 {
        parts.push(report::plural(counts.warnings, "warning", "warnings"));
    }
    if counts.info > 0 {
        parts.push(format!("{} info", counts.info));
    }
    format!("{}.", parts.join(", "))
}
