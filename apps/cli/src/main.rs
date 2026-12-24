//! The `lonely-chart` command line.

mod api;
mod discover;
mod explore;
mod mcp;
mod offline;
mod package;
mod proposal;
mod report;
mod review;
mod serve;
mod studio;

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
    /// A path to a folder checks every document under it, `.lcl.xml` and `.lcl`. A bundle, `.lcpkg`, is checked
    /// whole, then its document against the files it holds. The command ends with the
    /// status 1 when a document or a bundle has an error, and 0 when it has only warnings or
    /// information.
    Validate {
        /// A document, `.lcl.xml` or `.lcl`, a folder of them, or a bundle `.lcpkg`.
        path: PathBuf,
    },
    /// Rewrite documents in the canonical form of LCL, keeping their meaning and comments.
    ///
    /// Each document keeps its spelling: a `.lcl.xml` file is written in the canonical XML,
    /// a `.lcl` file in the canonical YAML. A path to a folder formats every document under
    /// it. A document the parser refuses is left as it is and reported; the command then
    /// ends with the status 1.
    Fmt {
        /// A document, `.lcl.xml` or `.lcl`, or a folder of them.
        path: PathBuf,
        /// Write nothing; list the documents that are not in the canonical form, and end
        /// with the status 1 when there is one.
        #[arg(long)]
        check: bool,
    },
    /// Compile documents and write each plan, the JSON that the player plays.
    ///
    /// The plan of `<name>.lcl.xml` or `<name>.lcl` is written beside it, as
    /// `<name>.plan.json`. A document with an error is reported as `validate` reports it, and
    /// gets no plan; the command then ends with the status 1. A path to a folder builds every
    /// document under it. A bundle, `.lcpkg`, is checked whole and its plan is written
    /// beside it.
    Build {
        /// A document, `.lcl.xml` or `.lcl`, a folder of them, or a bundle `.lcpkg`.
        path: PathBuf,
        /// Also write `<name>.html` beside the plan: one file that holds the player and the
        /// plan, and plays the story in a browser with no network and no server. It also
        /// carries the text of the document, comments included, and the compiler, so that it
        /// edits the story and saves a new copy of itself.
        #[arg(long)]
        html: bool,
        /// With `--html`, write a file that only plays: without the text of the document and
        /// the compiler, and without the editor. For an audience that should not read the
        /// comments of the document.
        #[arg(long, requires = "html")]
        play_only: bool,
        /// Also write `<name>.lcpkg` beside the plan: a bundle of the document and the files
        /// its views name, each with its checksum, to move the story to another machine.
        #[arg(long)]
        package: bool,
    },
    /// Play the documents of a folder in a browser, from a server on this computer.
    ///
    /// The server lists the documents at the address it prints, and compiles each one when
    /// its page is opened, so that a document edited in a text editor plays as it is after a
    /// reload. It answers only on 127.0.0.1, under a secret address made for the session, and
    /// it writes a document of the folder only when the studio it serves saves one. Stop it
    /// with Control-C.
    Serve {
        /// A document, `.lcl.xml` or `.lcl`, or a folder of them.
        path: PathBuf,
        /// The port to listen on; 0 lets the system choose a free one.
        #[arg(long, default_value_t = serve::DEFAULT_PORT)]
        port: u16,
    },
    /// Read a repository of TypeScript and write a document whose every entity and relation
    /// cites its evidence.
    ///
    /// Each exported function and class becomes an entity, each direct call between them a
    /// relation, and records of evidence point at their source, at the operations of
    /// `openapi.json` and at the tests that call them. Nothing of the repository is run, and
    /// its comments are never read. Every text is scanned for secrets first: one stops the
    /// command, and nothing is written. The document is written in XML to
    /// `<repository>.lcl.xml` in the current folder, never over a file that exists; an
    /// `--out` that ends in `.lcl` gives it in YAML. With `--regenerate`, the layer
    /// `--out` names is replaced: identifiers are kept for what they point at, and what the
    /// author's documents beside its folder `generated` name is kept while its code is gone.
    ///
    /// Every file of the repository is swept first, the files Git tracks in a working tree,
    /// and given a kind; `<repository>.inventory.json`, written beside the document, lists
    /// each with the analyzer that read it or the reason none did, and the coverage. With
    /// `--facts`, the facts the analyzers read are written too, and with `--flows` the flows
    /// the tracer followed, as JSON.
    Discover {
        /// The folder of the repository, or a folder inside one.
        folder: PathBuf,
        /// The file to write; by default `<repository>.lcl.xml` in the current folder.
        #[arg(long)]
        out: Option<PathBuf>,
        /// The identifier of the repository; by default made from its folder's name.
        #[arg(long)]
        id: Option<String>,
        /// The full hash of the commit the files are at; by default read from Git's `HEAD`.
        #[arg(long)]
        revision: Option<String>,
        /// The `https` address of the repository's home page.
        #[arg(long)]
        url: Option<String>,
        /// Replace the generated layer `--out` names, keeping its identifiers and what the
        /// author's documents name.
        #[arg(long)]
        regenerate: bool,
        /// A folder of the repository, from its top with `/`, that limits the files read;
        /// the others are counted in the inventory as outside the scope.
        #[arg(long)]
        scope: Option<String>,
        /// Also write the facts the analyzers read to this file, as JSON: the symbols, the
        /// calls, the entry points, the dispatches, the guards, the transitions, the catches
        /// and the tests, for an agent or a test. An existing file is replaced.
        #[arg(long, value_name = "FILE")]
        facts: Option<PathBuf>,
        /// Also write the flows the tracer followed from each entry point to this file, as
        /// JSON: their steps, their answers and their gaps. An existing file is replaced.
        #[arg(long, value_name = "FILE")]
        flows: Option<PathBuf>,
    },
    /// Run a repository's own tests inside the sandbox of the operating system, and mark
    /// `test-backed` each record of the generated layer whose test passed; with `--capture`,
    /// also capture the running application.
    ///
    /// The folder is copied without `.git` into a new folder, and `node --test` runs there in
    /// Seatbelt on macOS or bubblewrap on Linux: it reads only the system, Node.js and the
    /// copy, writes only the copy, reaches no network but its own `localhost`, and sees no
    /// variable of yours. Without a sandbox nothing runs. The layer must have been read at
    /// the commit the folder is at. A record whose test failed, was skipped or did not run is
    /// `unverified`. With `--capture`, the application and a headless Chromium run in a new
    /// copy, in the same sandbox, which lets them reach one port; a click on each button and
    /// link with a `data-test` name is seen sending operations of the layer, and becomes a
    /// record of kind `capture`, `observed`, with a picture beside the layer.
    ///
    /// Before it runs anything, it says what would run and asks on the terminal, and runs
    /// only when the answer is `y` or `yes`. With `--yes`, it runs without the question;
    /// with `--dry-run`, it says what would run and runs nothing. Without a terminal and
    /// without `--yes`, it runs nothing.
    Explore {
        /// The folder of the repository, or a folder inside one.
        folder: PathBuf,
        /// The generated layer whose claims are rewritten, `generated/<repository>.lcl.xml`.
        #[arg(long)]
        out: Option<PathBuf>,
        /// The full hash of the commit the files are at; by default read from Git's `HEAD`.
        #[arg(long)]
        revision: Option<String>,
        /// Say what would run, with what the sandbox lets it reach, and run nothing.
        #[arg(long, conflicts_with = "yes")]
        dry_run: bool,
        /// Run the repository's code without asking first, as a script or continuous
        /// integration does: read what would run with `--dry-run` before you give it.
        #[arg(long)]
        yes: bool,
        /// After the tests, start the application with its `scripts.start` and a headless
        /// Chromium beside it in the sandbox, and write what the browser saw as records of
        /// kind `capture`, with a picture of each page.
        #[arg(long)]
        capture: bool,
        /// The headless shell of Chrome for Testing that `--capture` drives; by default the
        /// file `LONELY_CHART_BROWSER` names, else the newest that Puppeteer or Playwright
        /// installed.
        #[arg(long, requires = "capture")]
        browser: Option<PathBuf>,
        /// A page that `--capture` loads, as a path such as `/checkout`; by default `/`.
        /// Give it once for each page.
        #[arg(long, requires = "capture")]
        page: Vec<String>,
    },
    /// Serve the tools of lonely-chart to an agent over the Model Context Protocol, on the
    /// standard input and output.
    ///
    /// A client of the protocol, such as an agent's assistant, starts this command and sends
    /// it one message of JSON-RPC a line. It offers ten tools: `sweep`, `discover`, `flows`,
    /// `facts`, `validate`, `propose` and `build`, and for a story written from a subject
    /// `guide`, `storyboard` and `draft`. Every path a tool takes is resolved inside
    /// `--root`, links followed, and one that leaves it is refused. No tool runs the
    /// repository's code, every string of an answer is scanned for secrets, and no tool
    /// changes a document that exists: `draft` starts a story as a new file, and `propose`
    /// writes a proposal into `proposals/` of the root, which a person accepts with `apply`.
    /// What the server logs goes to the standard error.
    Mcp {
        /// The folder of the project, which every path of a tool stays inside.
        #[arg(long)]
        root: PathBuf,
    },
    /// Accept a proposal an agent wrote: show what it changes, and write its document.
    ///
    /// The proposal names its document from the folder that holds `proposals/`. It is
    /// refused when the document changed since it was written, and nothing is written. The
    /// command prints the proposal's summary and the difference it makes, then writes the
    /// document and says what its diagnostics are. With `--dry-run`, it only shows.
    Apply {
        /// The proposal, `proposals/<name>.json`.
        proposal: PathBuf,
        /// Show the summary and the difference, and write nothing.
        #[arg(long)]
        dry_run: bool,
    },
    /// Write a document in the other spelling of LCL: XML, the primary one, or YAML.
    ///
    /// The document is written beside its file, as `<name>.lcl.xml` or `<name>.lcl`, never
    /// over a file that exists, and its comments go with it. The command compiles both texts
    /// and writes nothing unless they give the same plan and the same diagnostics. The file
    /// given is left as it is: remove it once the new one is the document.
    Convert {
        /// The spelling to write: `xml` or `yaml`.
        #[arg(long, value_enum)]
        to: Spelling,
        /// The document, `.lcl` or `.lcl.xml`.
        file: PathBuf,
        /// Write the document to the standard output instead of a file.
        #[arg(long)]
        stdout: bool,
    },
    /// Check a bundle whole, then write its document and files into a new folder.
    ///
    /// Nothing is written when the bundle has an error. The folder must not exist: the
    /// command makes it. The manifest is not written; `build --package` writes it again.
    Unpack {
        /// The bundle, `<name>.lcpkg`.
        bundle: PathBuf,
        /// The folder to make and fill.
        folder: PathBuf,
    },
}

/// A spelling of LCL, as `convert --to` names it.
#[derive(Clone, Copy, clap::ValueEnum)]
enum Spelling {
    /// XML in the namespace of LCL, checked by its XSD: the primary spelling.
    Xml,
    /// The subset of YAML of LCL, also accepted.
    Yaml,
}

impl From<Spelling> for lcl::Syntax {
    fn from(spelling: Spelling) -> Self {
        match spelling {
            Spelling::Xml => Self::Xml,
            Spelling::Yaml => Self::Yaml,
        }
    }
}

/// The status of a command whose input cannot be read, as for a wrong argument.
const UNUSABLE_INPUT: u8 = 2;

fn main() -> ExitCode {
    match Cli::parse().command {
        Command::Validate { path } => validate(&path),
        Command::Fmt { path, check } => fmt(&path, check),
        Command::Build {
            path,
            html,
            play_only,
            package,
        } => build(
            &path,
            match (html, play_only) {
                (false, _) => Html::None,
                (true, false) => Html::Editable,
                (true, true) => Html::PlayOnly,
            },
            package,
        ),
        Command::Serve { path, port } => {
            if package::is_bundle(&path) {
                return not_for_a_bundle(&path, "serve");
            }
            serve::serve(&path, port)
        }
        Command::Convert { to, file, stdout } => convert(&file, to.into(), stdout),
        Command::Unpack { bundle, folder } => package::unpack(&bundle, &folder),
        Command::Mcp { root } => mcp::serve(&root),
        Command::Apply { proposal, dry_run } => proposal::apply(&proposal, dry_run),
        Command::Explore {
            folder,
            out,
            revision,
            dry_run,
            yes,
            capture,
            browser,
            page,
        } => explore::explore(
            &folder,
            out.as_deref(),
            revision.as_deref(),
            if dry_run {
                explore::Consent::DryRun
            } else if yes {
                explore::Consent::Given
            } else {
                explore::Consent::Ask
            },
            capture.then_some(explore::Capture {
                browser: browser.as_deref(),
                pages: page,
            }),
        ),
        Command::Discover {
            folder,
            out,
            id,
            revision,
            url,
            regenerate,
            scope,
            facts,
            flows,
        } => {
            let options = lcl_discover::Options {
                id,
                revision,
                url,
                scope,
            };
            if regenerate {
                discover::regenerate(
                    &folder,
                    out.as_deref(),
                    facts.as_deref(),
                    flows.as_deref(),
                    &options,
                )
            } else {
                discover::discover(
                    &folder,
                    out.as_deref(),
                    facts.as_deref(),
                    flows.as_deref(),
                    &options,
                )
            }
        }
    }
}

/// The answer to a command that works on documents, not on a bundle.
fn not_for_a_bundle(path: &Path, command: &str) -> ExitCode {
    eprintln!(
        "`{command}` works on documents, `.lcl.xml` and `.lcl`, and `{}` is a bundle. Write its files into a folder with `lonely-chart unpack`, then give the folder.",
        path.display()
    );
    ExitCode::from(UNUSABLE_INPUT)
}

/// A document compiled from its file, or from a bundle.
struct Compiled {
    /// The path its diagnostics name: the file, or `<bundle>/document.lcl`.
    shown: PathBuf,
    source: String,
    diagnostics: Vec<lcl::Diagnostic>,
    /// The refusals and warnings of a bundle.
    refusals: Vec<lcl_package::Refusal>,
    plan: Option<lcl::lowering::Plan>,
}

impl Compiled {
    /// Print the refusals, then the diagnostics, and count them.
    fn report(&self, file: &Path, counts: &mut report::Counts) {
        for refusal in &self.refusals {
            print!("{}", package::render(file, refusal));
            counts.add(refusal.severity);
        }
        let index = lcl::LineIndex::new(&self.source);
        for diagnostic in &self.diagnostics {
            print!(
                "{}",
                report::render(&self.shown, &self.source, &index, diagnostic)
            );
            counts.add(diagnostic.severity);
        }
    }
}

/// Compile the document of a file or of a bundle, or the status to end with when the file
/// cannot be read.
fn compile_file(file: &Path) -> Result<Compiled, ExitCode> {
    if package::is_bundle(file) {
        let reading = package::open(file)?;
        let shown = file.join(lcl_package::DOCUMENT);
        let Some(bundle) = reading.bundle else {
            return Ok(Compiled {
                shown,
                source: String::new(),
                diagnostics: Vec::new(),
                refusals: reading.refusals,
                plan: None,
            });
        };
        let shown = file.join(package::disk_name(&bundle));
        let (source, diagnostics, plan) = if let Ok(text) = std::str::from_utf8(bundle.document()) {
            let mut compilation = lcl::compile_as(text, bundle.syntax(), &bundle);
            // A library is checked as a library, and has no plan to build.
            if let Some(name) = bundle.library() {
                compilation.diagnostics = lcl::library::check_as(name, text, bundle.syntax());
                compilation.plan = None;
            }
            (text.to_owned(), compilation.diagnostics, compilation.plan)
        } else {
            // A document that is not UTF-8 stops at the parse, with `LCL-P015`.
            let tree = lcl::parse_bytes(bundle.document());
            (tree.source, tree.diagnostics, None)
        };
        return Ok(Compiled {
            shown,
            source,
            diagnostics,
            refusals: reading.refusals,
            plan,
        });
    }
    let (source, diagnostics, plan) = match read(file) {
        Ok(Read::Bytes(bytes)) => compile_plan(file, &bytes),
        Ok(Read::TooLarge(size)) => (String::new(), vec![lcl::syntax::file_too_large(size)], None),
        Err(error) => {
            eprintln!("`{}` cannot be read: {error}.", file.display());
            return Err(ExitCode::from(UNUSABLE_INPUT));
        }
    };
    Ok(Compiled {
        shown: file.to_path_buf(),
        source,
        diagnostics,
        refusals: Vec::new(),
        plan,
    })
}

/// The documents a path names, or the status to end with when it cannot be used.
fn documents_or_status(path: &Path) -> Result<Vec<PathBuf>, ExitCode> {
    match documents(path) {
        Ok(files) if files.is_empty() => {
            eprintln!(
                "There is no document, `.lcl.xml` or `.lcl`, in `{}`. Give a document, or a folder that holds one.",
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
        match compile_file(file) {
            Ok(compiled) => compiled.report(file, &mut counts),
            Err(status) => return status,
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
    if package::is_bundle(path) {
        return not_for_a_bundle(path, "fmt");
    }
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
        let formatted = match lcl::format::format_as(&text, syntax_of(file, &text)) {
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
        } else if let Err(error) = replace_file(file, formatted.as_bytes()) {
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

/// Which offline file `build` writes beside each plan.
#[derive(Clone, Copy, PartialEq, Eq)]
enum Html {
    /// None.
    None,
    /// One that plays, edits its document and saves a new copy of itself.
    Editable,
    /// One that only plays (`--play-only`).
    PlayOnly,
}

/// What an editable offline file carries of the document `file`, whose text is `source`.
fn offline_source(file: &Path, source: &str) -> Result<offline::Source, ExitCode> {
    if package::is_bundle(file) {
        let reading = package::open(file)?;
        let bundle = reading.bundle.ok_or(ExitCode::from(UNUSABLE_INPUT))?;
        let name = package::disk_name(&bundle);
        return Ok(api::source_of(&name, source, bundle));
    }
    let name = file
        .file_name()
        .map_or_else(String::new, |name| name.to_string_lossy().into_owned());
    let folder = file.parent().unwrap_or(Path::new("."));
    Ok(api::source_of(
        &name,
        source,
        lcl::resolution::Folder(folder.to_path_buf()),
    ))
}

/// Write the offline file of `file` beside it as `html` asks, with the pictures its captures
/// name, and say whether it carries the text of its document to edit it.
fn write_offline(
    file: &Path,
    source: &str,
    plan: &lcl::lowering::Plan,
    plan_json: &str,
    html: Html,
) -> Result<bool, ExitCode> {
    if html == Html::None {
        return Ok(false);
    }
    let read = offline_source(file, source)?;
    // An editable file carries its images among the texts its editor compiles with; a file
    // that only plays carries them in their own element, and no text of its document.
    let (images, source) = match html {
        Html::Editable => ("{}".to_owned(), Some(read)),
        _ => (offline::images_json(&read.texts), None),
    };
    let mode = source
        .as_ref()
        .map_or(offline::Mode::PlayOnly, offline::Mode::File);
    let pictures = offline::pictures(plan, |path| package::named_file(file, path));
    let page = offline::page(&plan.document.title, plan_json, &images, &pictures, mode);
    write_output(&beside(file, "html"), page.as_bytes())?;
    Ok(source.is_some())
}

fn build(path: &Path, html: Html, packing: bool) -> ExitCode {
    if packing && package::is_bundle(path) {
        eprintln!(
            "`{}` is a bundle already. Give the document it was written from, or `unpack` it first.",
            path.display()
        );
        return ExitCode::from(UNUSABLE_INPUT);
    }
    if package::is_bundle(path)
        && let Ok(reading) = package::open(path)
        && let Some(name) = reading
            .bundle
            .as_ref()
            .and_then(lcl_package::Bundle::library)
    {
        eprintln!(
            "`{}` is the bundle of the library `{name}`, which holds no story to build. Unpack it into the folder of a story that imports it: `lonely-chart unpack {} <story folder>`.",
            path.display(),
            path.display()
        );
        return ExitCode::from(UNUSABLE_INPUT);
    }
    let files = match documents_or_status(path) {
        Ok(files) => files,
        Err(status) => return status,
    };
    let mut counts = report::Counts::default();
    let (mut plans, mut bundles, mut libraries, mut layers, mut editable) = (0, 0, 0, 0, 0);
    for file in &files {
        let compiled = match compile_file(file) {
            Ok(compiled) => compiled,
            Err(status) => return status,
        };
        compiled.report(file, &mut counts);
        // A generated layer is played and packed through the author's document that reads it
        // (decision record 34): it is checked, and gives no plan and no bundle of its own.
        if lcl::layers::is_layer(&file.to_string_lossy()) {
            layers += usize::from(!lcl::diagnostic::has_error(&compiled.diagnostics));
            continue;
        }
        // A library of the author's own holds no story: it has no plan, and with `--package`
        // it gives the bundle of the library (decision record 31).
        if library_name(file).is_some() {
            if lcl::diagnostic::has_error(&compiled.diagnostics) {
                continue;
            }
            libraries += 1;
        } else {
            let Some(plan) = &compiled.plan else {
                continue;
            };
            let json = plan.to_json();
            if let Err(status) = write_output(&beside(file, "plan.json"), json.as_bytes()) {
                return status;
            }
            match write_offline(file, &compiled.source, plan, &json, html) {
                Ok(written) => editable += usize::from(written),
                Err(status) => return status,
            }
            plans += 1;
        }
        if packing {
            match write_bundle(file, &compiled.source, &mut counts) {
                Ok(written) => bundles += usize::from(written),
                Err(status) => return status,
            }
        }
    }
    let mut built = report::plural(plans, "plan", "plans");
    if packing {
        built = format!(
            "{built} and {}",
            report::plural(bundles, "bundle", "bundles")
        );
    }
    let mut missing = Vec::new();
    let no_plan = files.len() - plans - libraries - layers;
    if no_plan > 0 {
        missing.push(format!(
            "{} with an error {} no plan",
            report::plural(no_plan, "document", "documents"),
            if no_plan == 1 { "has" } else { "have" }
        ));
    }
    if packing && plans + libraries > bundles {
        let no_bundle = plans + libraries - bundles;
        missing.push(format!(
            "{} {} no bundle",
            report::plural(no_bundle, "document", "documents"),
            if no_bundle == 1 { "has" } else { "have" }
        ));
    }
    if editable > 0 {
        println!(
            "Each offline file carries the text of its document, comments included, to edit it. Write one without it for an audience with `--play-only`."
        );
    }
    let checked = counts.summary(files.len());
    if missing.is_empty() {
        println!("{checked} Built {built}.");
        ExitCode::SUCCESS
    } else {
        println!("{checked} Built {built}; {}.", missing.join("; "));
        ExitCode::FAILURE
    }
}

/// Write the bundle of a document, or of a library, beside it: true when it was written,
/// false when it was refused, each refusal printed and counted.
fn write_bundle(file: &Path, source: &str, counts: &mut report::Counts) -> Result<bool, ExitCode> {
    match package::pack(file, source) {
        Ok(bytes) => {
            write_output(&beside(file, "lcpkg"), &bytes)?;
            Ok(true)
        }
        Err(refusals) => {
            for refusal in &refusals {
                print!("{}", package::render(file, refusal));
                counts.add(refusal.severity);
            }
            Ok(false)
        }
    }
}

/// Write a file that `build` makes, and say so. A link or a special file in its place is not
/// written through, so that a folder from someone else cannot lead the command to write
/// outside it.
fn write_output(target: &Path, contents: &[u8]) -> Result<(), ExitCode> {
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
pub(crate) fn replace_file(target: &Path, contents: &[u8]) -> std::io::Result<()> {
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
        file.write_all(contents)?;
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

/// Make the file `target` with `contents`, only if no file, folder or link is there.
///
/// The contents are written to a temporary file of the same folder first, then given the
/// name by a hard link, which the system refuses when the name exists: a file that appears
/// at the name meanwhile is kept, and the call fails with [`std::io::ErrorKind::AlreadyExists`].
pub(crate) fn create_file(target: &Path, contents: &[u8]) -> std::io::Result<()> {
    use std::io::Write as _;
    let folder = target
        .parent()
        .filter(|folder| !folder.as_os_str().is_empty())
        .unwrap_or_else(|| Path::new("."));
    let mut bytes = [0u8; 8];
    getrandom::fill(&mut bytes).map_err(std::io::Error::other)?;
    let temporary = folder.join(format!(
        ".lonely-chart-{:016x}.tmp",
        u64::from_le_bytes(bytes)
    ));
    let written = (|| {
        let mut file = std::fs::OpenOptions::new()
            .write(true)
            .create_new(true)
            .open(&temporary)?;
        file.write_all(contents)?;
        file.sync_all()?;
        std::fs::hard_link(&temporary, target)
    })();
    let _ = std::fs::remove_file(&temporary);
    written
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
    // A generated layer names its files from the story's folder, the one that holds
    // `generated/`, since it is played through the document there (decision record 48).
    let layer = lcl::layers::is_layer(&file.to_string_lossy());
    let folder = if layer {
        folder
            .parent()
            .filter(|parent| !parent.as_os_str().is_empty())
            .unwrap_or(Path::new("."))
    } else {
        folder
    };
    if let Ok(text) = std::str::from_utf8(bytes) {
        let mut compilation =
            lcl::compile_as(text, syntax_of(file, text), &Folder(folder.to_path_buf()));
        // A library of the author's own is checked as a library (decision record 31), so
        // that `validate` shows what its import reports, and has no plan.
        if let Some(name) = library_name(file) {
            compilation.diagnostics = lcl::library::check(&name, text);
            compilation.plan = None;
        }
        // A generated layer is played through the author's document that reads it
        // (decision record 34), so it is checked and has no plan of its own.
        if layer {
            compilation.plan = None;
        }
        (text.to_owned(), compilation.diagnostics, compilation.plan)
    } else {
        // A file that is not UTF-8 stops at the parse, with `LCL-P015`.
        let tree = lcl::parse_bytes(bytes);
        (tree.source, tree.diagnostics, None)
    }
}

/// The spelling of a document: the one its extension gives, `.lcl.xml` or `.lcl`, or for a
/// file named otherwise the one its first character gives.
pub(crate) fn syntax_of(file: &Path, text: &str) -> lcl::Syntax {
    lcl::Syntax::of_path(file).unwrap_or_else(|| lcl::Syntax::of_text(text))
}

/// The file beside a document that has its name with another extension: `story.lcl.xml`
/// and `story.lcl` both give `story.plan.json`.
pub(crate) fn beside(file: &Path, extension: &str) -> PathBuf {
    let name = file
        .file_name()
        .map(|name| name.to_string_lossy().into_owned());
    let stem = name.as_deref().and_then(|name| {
        lcl::Syntax::ALL
            .into_iter()
            .find_map(|syntax| syntax.stem(name))
    });
    match stem {
        Some(stem) => file.with_file_name(format!("{stem}.{extension}")),
        None => file.with_extension(extension),
    }
}

/// Write a document in the other spelling, beside it or to the standard output.
fn convert(file: &Path, to: lcl::Syntax, stdout: bool) -> ExitCode {
    let text = match read(file) {
        Ok(Read::Bytes(bytes)) => String::from_utf8(bytes),
        Ok(Read::TooLarge(_)) => {
            eprintln!(
                "`{}` is not converted: it is larger than the limit of {} bytes.",
                file.display(),
                lcl::syntax::MAX_FILE_BYTES
            );
            return ExitCode::FAILURE;
        }
        Err(error) => {
            eprintln!("`{}` cannot be read: {error}.", file.display());
            return ExitCode::from(UNUSABLE_INPUT);
        }
    };
    let Ok(text) = text else {
        eprintln!(
            "`{}` is not converted: it is not UTF-8. Run `lonely-chart validate` on it to see where.",
            file.display()
        );
        return ExitCode::FAILURE;
    };
    let from = syntax_of(file, &text);
    let folder = file
        .parent()
        .filter(|parent| !parent.as_os_str().is_empty())
        .unwrap_or(Path::new("."));
    let written =
        match lcl::convert::convert_in(&text, from, to, Some(&Folder(folder.to_path_buf()))) {
            Ok(written) => written,
            Err(errors) => {
                let index = lcl::LineIndex::new(&text);
                for diagnostic in &errors {
                    print!("{}", report::render(file, &text, &index, diagnostic));
                }
                println!(
                    "`{}` is not converted: {}.",
                    file.display(),
                    report::plural(errors.len(), "error", "errors")
                );
                return ExitCode::FAILURE;
            }
        };
    if stdout {
        print!("{written}");
        return ExitCode::SUCCESS;
    }
    let target = beside(file, &to.extension()[1..]);
    match create_file(&target, written.as_bytes()) {
        Ok(()) => {
            println!(
                "Wrote `{}`, the document in {}. `{}` is left as it is.",
                target.display(),
                to.name(),
                file.display()
            );
            ExitCode::SUCCESS
        }
        Err(error) if error.kind() == std::io::ErrorKind::AlreadyExists => {
            eprintln!(
                "`{}` is not written: a file of that name exists. Move it away, or give `--stdout`.",
                target.display()
            );
            ExitCode::from(UNUSABLE_INPUT)
        }
        Err(error) => {
            eprintln!("`{}` cannot be written: {error}.", target.display());
            ExitCode::from(UNUSABLE_INPUT)
        }
    }
}

/// The name of the library of the author's own whose file `file` is, read from the path made
/// absolute, so that the answer does not depend on the folder the command runs in.
pub(crate) fn library_name(file: &Path) -> Option<String> {
    let absolute = std::path::absolute(file).unwrap_or_else(|_| file.to_path_buf());
    lcl::library::name_at(&absolute.to_string_lossy())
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
            } else if lcl::Syntax::of_path(&entry_path).is_some() {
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
