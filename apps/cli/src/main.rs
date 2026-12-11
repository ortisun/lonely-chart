//! The `lonely-chart` command line.

mod report;

use std::path::{Path, PathBuf};
use std::process::ExitCode;

use clap::{Parser, Subcommand};
use lcl::resolution::Folder;

/// Explain complex things as stories over one model.
#[derive(Parser)]
#[command(
    name = "lonely-chart",
    version,
    about,
    arg_required_else_help = true,
    after_help = "The commands fmt, build and serve arrive with milestone 1 of the roadmap, \
                  docs/project/roadmap.md."
)]
struct Cli {
    #[command(subcommand)]
    command: Command,
}

#[derive(Subcommand)]
enum Command {
    /// Check documents and print what is wrong with them, where, and what to do.
    ///
    /// A path to a folder checks every `.lcl` file under it. The command ends with the
    /// status 1 when a document has an error, and 0 when it has only warnings or
    /// information.
    Validate {
        /// A `.lcl` file, or a folder of them.
        path: PathBuf,
    },
}

/// The status of a command whose input cannot be read, as for a wrong argument.
const UNUSABLE_INPUT: u8 = 2;

fn main() -> ExitCode {
    match Cli::parse().command {
        Command::Validate { path } => validate(&path),
    }
}

fn validate(path: &Path) -> ExitCode {
    let files = match documents(path) {
        Ok(files) if files.is_empty() => {
            eprintln!(
                "There is no `.lcl` file in `{}`. Give a document, or a folder that holds one.",
                path.display()
            );
            return ExitCode::from(UNUSABLE_INPUT);
        }
        Ok(files) => files,
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
            eprintln!(
                "There is no file or folder `{}`. Check the path.",
                path.display()
            );
            return ExitCode::from(UNUSABLE_INPUT);
        }
        Err(error) => {
            eprintln!("`{}` cannot be read: {error}.", path.display());
            return ExitCode::from(UNUSABLE_INPUT);
        }
    };
    let mut counts = report::Counts::default();
    for file in &files {
        let bytes = match std::fs::read(file) {
            Ok(bytes) => bytes,
            Err(error) => {
                eprintln!("`{}` cannot be read: {error}.", file.display());
                return ExitCode::from(UNUSABLE_INPUT);
            }
        };
        let (source, diagnostics) = compile(file, &bytes);
        for diagnostic in &diagnostics {
            print!("{}", report::render(file, &source, diagnostic));
            counts.add(diagnostic.severity);
        }
    }
    println!("{}", counts.summary(files.len()));
    if counts.errors > 0 {
        ExitCode::FAILURE
    } else {
        ExitCode::SUCCESS
    }
}

/// The text of a file and its diagnostics. Paths are checked against the folder of the file.
fn compile(file: &Path, bytes: &[u8]) -> (String, Vec<lcl::Diagnostic>) {
    let folder = file
        .parent()
        .filter(|parent| !parent.as_os_str().is_empty())
        .unwrap_or(Path::new("."));
    if let Ok(text) = std::str::from_utf8(bytes) {
        let diagnostics = lcl::check_in(text, &Folder(folder.to_path_buf()));
        (text.to_owned(), diagnostics)
    } else {
        // A file that is not UTF-8 stops at the parse, with `LCL-P015`.
        let tree = lcl::parse_bytes(bytes);
        (tree.source, tree.diagnostics)
    }
}

/// The documents a path names: the file itself, or every `.lcl` file under a folder, in the
/// order of their paths. Folders whose name starts with a dot are skipped.
fn documents(path: &Path) -> std::io::Result<Vec<PathBuf>> {
    if !std::fs::metadata(path)?.is_dir() {
        return Ok(vec![path.to_path_buf()]);
    }
    let mut found = Vec::new();
    let mut folders = vec![path.to_path_buf()];
    while let Some(folder) = folders.pop() {
        for entry in std::fs::read_dir(&folder)? {
            let entry = entry?;
            let entry_path = entry.path();
            let hidden = entry.file_name().to_string_lossy().starts_with('.');
            if entry.file_type()?.is_dir() {
                if !hidden {
                    folders.push(entry_path);
                }
            } else if entry_path
                .extension()
                .is_some_and(|extension| extension == "lcl")
            {
                found.push(entry_path);
            }
        }
    }
    found.sort();
    Ok(found)
}
