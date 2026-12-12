//! The `lonely-chart` command line.

mod api;
mod offline;
mod report;
mod serve;

use std::path::{Path, PathBuf};
use std::process::ExitCode;

use clap::{Parser, Subcommand};
use lcl::resolution::Folder;

/// Explain complex things as stories over one model.
#[derive(Parser)]
#[command(name = "lonely-chart", version, about, arg_required_else_help = true)]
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
    /// Rewrite documents in the canonical form of LCL, keeping their meaning and comments.
    ///
    /// A path to a folder formats every `.lcl` file under it. A document the parser refuses
    /// is left as it is and reported; the command then ends with the status 1.
    Fmt {
        /// A `.lcl` file, or a folder of them.
        path: PathBuf,
        /// Write nothing; list the documents that are not in the canonical form, and end
        /// with the status 1 when there is one.
        #[arg(long)]
        check: bool,
    },
    /// Compile documents and write each plan, the JSON that the player plays.
    ///
    /// The plan of `<name>.lcl` is written beside it, as `<name>.plan.json`. A document with
    /// an error is reported as `validate` reports it, and gets no plan; the command then ends
    /// with the status 1. A path to a folder builds every `.lcl` file under it.
    Build {
        /// A `.lcl` file, or a folder of them.
        path: PathBuf,
        /// Also write `<name>.html` beside the plan: one file that holds the player and the
        /// plan, and plays the story in a browser with no network and no server.
        #[arg(long)]
        html: bool,
    },
    /// Play the documents of a folder in a browser, from a server on this computer.
    ///
    /// The server lists the documents at the address it prints, and compiles each one when
    /// its page is opened, so that a document edited in a text editor plays as it is after a
    /// reload. It answers only on 127.0.0.1, under a secret address made for the session,
    /// and it writes nothing. Stop it with Control-C.
    Serve {
        /// A `.lcl` file, or a folder of them.
        path: PathBuf,
        /// The port to listen on; 0 lets the system choose a free one.
        #[arg(long, default_value_t = serve::DEFAULT_PORT)]
        port: u16,
    },
}

/// The status of a command whose input cannot be read, as for a wrong argument.
const UNUSABLE_INPUT: u8 = 2;

fn main() -> ExitCode {
    match Cli::parse().command {
        Command::Validate { path } => validate(&path),
        Command::Fmt { path, check } => fmt(&path, check),
        Command::Build { path, html } => build(&path, html),
        Command::Serve { path, port } => serve::serve(&path, port),
    }
}

/// The documents a path names, or the status to end with when it cannot be used.
fn documents_or_status(path: &Path) -> Result<Vec<PathBuf>, ExitCode> {
    match documents(path) {
        Ok(files) if files.is_empty() => {
            eprintln!(
                "There is no `.lcl` file in `{}`. Give a document, or a folder that holds one.",
                path.display()
            );
            Err(ExitCode::from(UNUSABLE_INPUT))
        }
        Ok(files) => Ok(files),
        Err(error) if error.kind() == std::io::ErrorKind::NotFound => {
            eprintln!(
                "There is no file or folder `{}`. Check the path.",
                path.display()
            );
            Err(ExitCode::from(UNUSABLE_INPUT))
        }
        Err(error) => {
            eprintln!("`{}` cannot be read: {error}.", path.display());
            Err(ExitCode::from(UNUSABLE_INPUT))
        }
    }
}

fn validate(path: &Path) -> ExitCode {
    let files = match documents_or_status(path) {
        Ok(files) => files,
        Err(status) => return status,
    };
    let mut counts = report::Counts::default();
    for file in &files {
        let (source, diagnostics) = match read(file) {
            Ok(Read::Bytes(bytes)) => compile(file, &bytes),
            Ok(Read::TooLarge(size)) => (String::new(), vec![lcl::syntax::file_too_large(size)]),
            Err(error) => {
                eprintln!("`{}` cannot be read: {error}.", file.display());
                return ExitCode::from(UNUSABLE_INPUT);
            }
        };
        let index = lcl::LineIndex::new(&source);
        for diagnostic in &diagnostics {
            print!("{}", report::render(file, &source, &index, diagnostic));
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

fn fmt(path: &Path, check: bool) -> ExitCode {
    let files = match documents_or_status(path) {
        Ok(files) => files,
        Err(status) => return status,
    };
    let (mut changed, mut refused) = (0, 0);
    for file in &files {
        let text = match read(file) {
            Ok(Read::Bytes(bytes)) => String::from_utf8(bytes),
            Ok(Read::TooLarge(_)) => {
                eprintln!(
                    "`{}` is not formatted: it is larger than the limit of {} bytes. Run `lonely-chart validate` on it to see its size.",
                    file.display(),
                    lcl::syntax::MAX_FILE_BYTES
                );
                refused += 1;
                continue;
            }
            Err(error) => {
                eprintln!("`{}` cannot be read: {error}.", file.display());
                return ExitCode::from(UNUSABLE_INPUT);
            }
        };
        let Ok(text) = text else {
            eprintln!(
                "`{}` is not formatted: it is not UTF-8. Run `lonely-chart validate` on it to see where.",
                file.display()
            );
            refused += 1;
            continue;
        };
        let formatted = match lcl::format::format(&text) {
            Ok(formatted) => formatted,
            Err(errors) => {
                eprintln!(
                    "`{}` is not formatted: the parser reports {}. Run `lonely-chart validate` on it to see them.",
                    file.display(),
                    report::plural(errors.len(), "error", "errors")
                );
                refused += 1;
                continue;
            }
        };
        if formatted == text {
            continue;
        }
        changed += 1;
        if check {
            println!("`{}` is not in the canonical form.", file.display());
        } else if let Err(error) = replace_file(file, &formatted) {
            eprintln!("`{}` cannot be written: {error}.", file.display());
            return ExitCode::from(UNUSABLE_INPUT);
        } else {
            println!("Formatted `{}`.", file.display());
        }
    }
    let mut found = Vec::new();
    if changed > 0 {
        found.push(if check {
            format!("{changed} not in the canonical form")
        } else {
            format!("formatted {changed}")
        });
    }
    if refused > 0 {
        found.push(format!("{refused} refused by the parser"));
    }
    let checked = report::plural(files.len(), "file", "files");
    let summary = if found.is_empty() {
        format!("Checked {checked}: every one is in the canonical form.")
    } else {
        format!("Checked {checked}: {}.", found.join(", "))
    };
    println!("{summary}");
    if refused > 0 || (check && changed > 0) {
        ExitCode::FAILURE
    } else {
        ExitCode::SUCCESS
    }
}

fn build(path: &Path, html: bool) -> ExitCode {
    let files = match documents_or_status(path) {
        Ok(files) => files,
        Err(status) => return status,
    };
    let mut counts = report::Counts::default();
    let mut built = 0;
    for file in &files {
        let (source, diagnostics, plan) = match read(file) {
            Ok(Read::Bytes(bytes)) => compile_plan(file, &bytes),
            Ok(Read::TooLarge(size)) => {
                (String::new(), vec![lcl::syntax::file_too_large(size)], None)
            }
            Err(error) => {
                eprintln!("`{}` cannot be read: {error}.", file.display());
                return ExitCode::from(UNUSABLE_INPUT);
            }
        };
        let index = lcl::LineIndex::new(&source);
        for diagnostic in &diagnostics {
            print!("{}", report::render(file, &source, &index, diagnostic));
            counts.add(diagnostic.severity);
        }
        let Some(plan) = plan else {
            continue;
        };
        let json = plan.to_json();
        if let Err(status) = write_output(&file.with_extension("plan.json"), &json) {
            return status;
        }
        if html {
            let page = offline::page(&plan.document.title, &json);
            if let Err(status) = write_output(&file.with_extension("html"), &page) {
                return status;
            }
        }
        built += 1;
    }
    let checked = counts.summary(files.len());
    let not_built = files.len() - built;
    if not_built == 0 {
        println!(
            "{checked} Built {}.",
            report::plural(built, "plan", "plans")
        );
        ExitCode::SUCCESS
    } else {
        println!(
            "{checked} Built {}; {} with an error {} no plan.",
            report::plural(built, "plan", "plans"),
            report::plural(not_built, "document", "documents"),
            if not_built == 1 { "has" } else { "have" }
        );
        ExitCode::FAILURE
    }
}

/// Write a file that `build` makes, and say so. A link or a special file in its place is not
/// written through, so that a folder from someone else cannot lead the command to write
/// outside it.
fn write_output(target: &Path, contents: &str) -> Result<(), ExitCode> {
    if std::fs::symlink_metadata(target).is_ok_and(|metadata| !metadata.is_file()) {
        eprintln!(
            "`{}` is not written: it is a symbolic link or a special file. Remove it, then build again.",
            target.display()
        );
        return Err(ExitCode::from(UNUSABLE_INPUT));
    }
    if let Err(error) = replace_file(target, contents) {
        eprintln!("`{}` cannot be written: {error}.", target.display());
        return Err(ExitCode::from(UNUSABLE_INPUT));
    }
    println!("Wrote `{}`.", target.display());
    Ok(())
}

/// Put `contents` in the place of `target` in one step: write a new file beside it, with a
/// name nobody else holds, then rename it over `target`. A link or a second name of the file
/// put at `target` while the command runs is replaced, never written through, and a reader
/// never sees half a file. The new file keeps the permissions of the one it replaces.
///
/// # Errors
///
/// When the folder cannot hold the new file, or the rename fails; the new file is then
/// removed.
fn replace_file(target: &Path, contents: &str) -> std::io::Result<()> {
    use std::io::Write as _;
    let folder = target
        .parent()
        .filter(|folder| !folder.as_os_str().is_empty())
        .unwrap_or_else(|| Path::new("."));
    let mut bytes = [0u8; 8];
    getrandom::fill(&mut bytes).map_err(std::io::Error::other)?;
    let name = u64::from_le_bytes(bytes);
    let temporary = folder.join(format!(".lonely-chart-{name:016x}.tmp"));
    let written = (|| {
        // `create_new` refuses a name that exists, a link included, so nothing is followed.
        let mut file = std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&temporary)?;
        file.write_all(contents.as_bytes())?;
        file.sync_all()?;
        if let Ok(metadata) = std::fs::symlink_metadata(target)
            && metadata.is_file()
        {
            file.set_permissions(metadata.permissions())?;
        }
        std::fs::rename(&temporary, target)
    })();
    if written.is_err() {
        let _ = std::fs::remove_file(&temporary);
    }
    written
}

/// The text of a file and its diagnostics. Paths are checked against the folder of the file.
fn compile(file: &Path, bytes: &[u8]) -> (String, Vec<lcl::Diagnostic>) {
    let (source, diagnostics, _) = compile_plan(file, bytes);
    (source, diagnostics)
}

/// The text of a file, its diagnostics and its plan, which a document with an error does not
/// have.
fn compile_plan(
    file: &Path,
    bytes: &[u8],
) -> (String, Vec<lcl::Diagnostic>, Option<lcl::lowering::Plan>) {
    let folder = file
        .parent()
        .filter(|parent| !parent.as_os_str().is_empty())
        .unwrap_or(Path::new("."));
    if let Ok(text) = std::str::from_utf8(bytes) {
        let compilation = lcl::compile_in(text, &Folder(folder.to_path_buf()));
        (text.to_owned(), compilation.diagnostics, compilation.plan)
    } else {
        // A file that is not UTF-8 stops at the parse, with `LCL-P015`.
        let tree = lcl::parse_bytes(bytes);
        (tree.source, tree.diagnostics, None)
    }
}

/// The documents a path names: the file itself, or every `.lcl` file under a folder, in the
/// order of their paths. Folders whose name starts with a dot are skipped. Under a folder, a
/// symbolic link is not followed and a file that is not a regular file is not read: each is
/// reported on the standard error, so that a folder from someone else cannot lead the
/// command to read or write outside it.
fn documents(path: &Path) -> std::io::Result<Vec<PathBuf>> {
    if !std::fs::metadata(path)?.is_dir() {
        return Ok(vec![path.to_path_buf()]);
    }
    let mut found = Vec::new();
    let mut skipped = Vec::new();
    let mut folders = vec![path.to_path_buf()];
    while let Some(folder) = folders.pop() {
        for entry in std::fs::read_dir(&folder)? {
            let entry = entry?;
            let entry_path = entry.path();
            let hidden = entry.file_name().to_string_lossy().starts_with('.');
            // The type of the entry itself: a symbolic link is neither a folder nor a file.
            let kind = entry.file_type()?;
            if kind.is_dir() {
                if !hidden {
                    folders.push(entry_path);
                }
            } else if entry_path
                .extension()
                .is_some_and(|extension| extension == "lcl")
            {
                if kind.is_file() {
                    found.push(entry_path);
                } else {
                    skipped.push(entry_path);
                }
            }
        }
    }
    skipped.sort();
    for file in skipped {
        eprintln!(
            "`{}` is skipped: it is a symbolic link or a special file, not a regular file. Give it as the path to check it.",
            file.display()
        );
    }
    found.sort();
    Ok(found)
}

/// What reading a document gave.
enum Read {
    /// Its bytes, at most [`lcl::syntax::MAX_FILE_BYTES`] and one.
    Bytes(Vec<u8>),
    /// Its size, larger than the limit: the file was not read.
    TooLarge(u64),
}

/// Read a document without reading past the size limit, and refuse what is not a regular
/// file, such as a device or a named pipe, whose reading may never end.
fn read(file: &Path) -> std::io::Result<Read> {
    use std::io::Read as _;
    let not_regular =
        || std::io::Error::new(std::io::ErrorKind::InvalidInput, "it is not a regular file");
    // Before opening: opening a named pipe waits for a writer.
    if !std::fs::metadata(file)?.is_file() {
        return Err(not_regular());
    }
    let handle = std::fs::File::open(file)?;
    let metadata = handle.metadata()?;
    if !metadata.is_file() {
        return Err(not_regular());
    }
    let limit = lcl::syntax::MAX_FILE_BYTES as u64;
    if metadata.len() > limit {
        return Ok(Read::TooLarge(metadata.len()));
    }
    let mut bytes = Vec::new();
    // A file that grows after its size was read is still read only up to the limit and one.
    handle.take(limit + 1).read_to_end(&mut bytes)?;
    Ok(Read::Bytes(bytes))
}
