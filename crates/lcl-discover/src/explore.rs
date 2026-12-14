//! Exploration: a repository's own tests run inside the sandbox, and each record of kind
//! `test` whose test passed becomes `test-backed` ([design 26], Build step 6;
//! [decision record 36]).
//!
//! [`prepare`] checks everything that needs no running: the layer, the commit, the command
//! of the tests, Node.js and the sandbox. [`Prepared::run`] copies the repository without
//! `.git` into a new folder, checks that the sandbox refuses the network, the home folder and
//! writes outside that folder, runs `node --test` there with a reporter of lonely-chart, and
//! rewrites the claims of the layer. A record whose test failed, was skipped or did not run
//! is `unverified`.
//!
//! ```
//! use lcl_discover::explore::{Outcome, claim_after};
//!
//! assert_eq!(claim_after(Outcome::Passed), "test-backed");
//! assert_eq!(claim_after(Outcome::Failed), "unverified");
//! assert_eq!(claim_after(Outcome::NotRun), "unverified");
//! ```
//!
//! [design 26]: https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/designs/26-from-a-repository-to-a-story.md
//! [decision record 36]: https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/decisions/0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md

use std::collections::BTreeMap;
use std::ffi::OsString;
use std::fs;
use std::io::Read as _;
use std::path::{Path, PathBuf};
use std::process::{Child, Command, Stdio};
use std::time::{Duration, Instant};

pub mod capture;

use crate::git;
use crate::regenerate::Previous;
use crate::sandbox::{Jail, Kind, Sandbox, on_path};

/// The reporter given to `node --test`: one line of JSON for each test that ends.
const REPORTER: &str = include_str!("explore/reporter.mjs");

/// What the sandbox is checked against before the tests run: it prints whether it read the
/// home folder, wrote beside its own folder and reached an address of the internet.
const PROBE: &str = r#"const fs = require("node:fs"), net = require("node:net");
const [home, outside] = process.argv.slice(1);
const found = { home: false, outside: false, network: false };
try { if (home) { fs.readdirSync(home); found.home = true; } } catch {}
try { fs.writeFileSync(outside, ""); found.outside = true; } catch {}
const socket = net.connect({ host: "1.1.1.1", port: 443 });
const done = (reached) => { found.network = reached; socket.destroy(); process.stdout.write(JSON.stringify(found)); };
socket.setTimeout(3000, () => done(false));
socket.on("connect", () => done(true));
socket.on("error", () => done(false));
"#;

/// The limits of one exploration.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Limits {
    /// The most files copied; past it, nothing is run.
    pub files: usize,
    /// The most bytes copied; past it, nothing is run.
    pub bytes: u64,
    /// The most folders deep.
    pub depth: usize,
    /// The most time the tests run before they are stopped.
    pub time: Duration,
    /// The most bytes of results read.
    pub results: u64,
}

impl Default for Limits {
    fn default() -> Self {
        Self {
            files: 50_000,
            bytes: 1024 * 1024 * 1024,
            depth: 64,
            time: Duration::from_secs(300),
            results: 16 * 1024 * 1024,
        }
    }
}

/// Why nothing was run, or why a run gave nothing to write.
#[derive(Debug, Clone, PartialEq, Eq)]
pub enum Refusal {
    /// The folder, the layer or the command of the tests is not what exploration reads.
    Unreadable(String),
    /// No sandbox can be used here.
    NoSandbox(String),
    /// The sandbox let the probe reach what it must not: nothing was run.
    Breached(String),
    /// The layer was read at another commit than the folder is at.
    Revision {
        /// The commit of the layer.
        layer: String,
        /// The commit of the folder.
        folder: String,
    },
    /// The tests ran and gave no result: stopped at the time limit, or the runner failed.
    Failed(String),
}

impl std::fmt::Display for Refusal {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        match self {
            Self::Unreadable(why) | Self::Breached(why) | Self::Failed(why) => f.write_str(why),
            Self::NoSandbox(why) => write!(
                f,
                "`explore` runs a repository's code only inside the sandbox of the operating system, and {why}. Nothing was run."
            ),
            Self::Revision { layer, folder } => write!(
                f,
                "The layer was read at `{}`, and the folder is at `{}`: a test that passes at one commit says nothing of the other. Regenerate the layer with `discover --regenerate` first.",
                &layer[..7.min(layer.len())],
                &folder[..7.min(folder.len())]
            ),
        }
    }
}

impl std::error::Error for Refusal {}

/// How the test of a record ended.
#[derive(Debug, Clone, Copy, PartialEq, Eq, PartialOrd, Ord)]
pub enum Outcome {
    /// It ran and passed.
    Passed,
    /// It ran and failed.
    Failed,
    /// It was skipped or marked to do.
    Skipped,
    /// No test of its file and names ran.
    NotRun,
}

/// The claim a record of kind `test` has after its test ended so.
#[must_use]
pub fn claim_after(outcome: Outcome) -> &'static str {
    match outcome {
        Outcome::Passed => "test-backed",
        Outcome::Failed | Outcome::Skipped | Outcome::NotRun => "unverified",
    }
}

/// One test that ended, as the reporter wrote it.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Ended {
    /// Its file, relative to the repository's folder.
    pub file: String,
    /// The names from the outermost suite to the test.
    pub names: Vec<String>,
    /// `pass`, `fail`, `skip` or `todo`.
    pub outcome: String,
}

/// The tests that ran in one sandboxed run.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Ran {
    /// The sandbox they ran in.
    pub sandbox: Kind,
    /// Each test that ended.
    pub ended: Vec<Ended>,
}

/// A record of kind `test` and what its test did.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Checked {
    /// The record's identifier.
    pub id: String,
    /// The test's file.
    pub path: String,
    /// The test's names.
    pub names: Vec<String>,
    /// How its test ended.
    pub outcome: Outcome,
    /// Its claim before.
    pub before: String,
    /// Its claim after.
    pub after: String,
}

/// What an exploration found, and the layer it rewrote.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Exploration {
    /// The layer with the new claims.
    pub layer: String,
    /// The identifier of the repository.
    pub repository: String,
    /// The commit the tests ran at.
    pub revision: String,
    /// The sandbox they ran in.
    pub sandbox: Kind,
    /// The tests that passed.
    pub passed: usize,
    /// The tests that failed.
    pub failed: usize,
    /// The tests skipped or marked to do.
    pub skipped: usize,
    /// Each record of kind `test` of the layer.
    pub checked: Vec<Checked>,
    /// The tests that ended and that no record of the layer names.
    pub uncited: usize,
}

/// An exploration checked and ready to run.
pub struct Prepared {
    folder: PathBuf,
    previous: Previous,
    revision: String,
    sandbox: Sandbox,
    node: PathBuf,
    readable: Vec<PathBuf>,
    arguments: Vec<String>,
}

/// Check what an exploration of `folder` needs before anything runs: `layer` is a layer
/// discovery wrote, at the commit the folder is at (`revision`, or read from Git), the
/// repository's `package.json` runs its tests with `node --test`, and Node.js and the
/// sandbox are found.
///
/// # Errors
///
/// A [`Refusal`] naming the first of these that does not hold.
pub fn prepare(folder: &Path, layer: &str, revision: Option<&str>) -> Result<Prepared, Refusal> {
    let folder = fs::canonicalize(folder).map_err(|error| {
        Refusal::Unreadable(format!("`{}` cannot be read: {error}.", folder.display()))
    })?;
    let previous = Previous::read(layer, Vec::new()).map_err(|why| {
        Refusal::Unreadable(format!("The layer is not one that discovery wrote: {why}."))
    })?;
    let revision = match revision {
        Some(given) => {
            if let Some(problem) = lcl::evidence::revision_problem(given) {
                return Err(Refusal::Unreadable(format!(
                    "`--revision` takes the full hash of a commit, and `{given}` {problem}."
                )));
            }
            given.to_owned()
        }
        None => git::checkout(&folder).and_then(|c| c.revision).ok_or_else(|| {
            Refusal::Unreadable("No revision: the folder is in no Git repository whose `HEAD` names a commit. Give the commit the files are at with `--revision <full hash>`.".to_owned())
        })?,
    };
    if revision != previous.revision() {
        return Err(Refusal::Revision {
            layer: previous.revision().to_owned(),
            folder: revision,
        });
    }
    let arguments = command(&folder)?;
    let node = on_path("node").ok_or_else(|| {
        Refusal::Unreadable(
            "The tests run with Node.js, and `node` is on no folder of the `PATH`.".to_owned(),
        )
    })?;
    let node = fs::canonicalize(&node).unwrap_or(node);
    let sandbox = Sandbox::find().map_err(|unavailable| Refusal::NoSandbox(unavailable.0))?;
    let readable = runtime(&node);
    Ok(Prepared {
        folder,
        previous,
        revision,
        sandbox,
        node,
        readable,
        arguments,
    })
}

impl Prepared {
    /// The identifier of the repository.
    #[must_use]
    pub fn repository(&self) -> &str {
        self.previous.repository()
    }

    /// The commit the tests run at.
    #[must_use]
    pub fn revision(&self) -> &str {
        &self.revision
    }

    /// The sandbox the tests run in.
    #[must_use]
    pub fn sandbox(&self) -> &Sandbox {
        &self.sandbox
    }

    /// What a run does, for `--dry-run`: the command in the sandbox, the variables the code
    /// sees, and what the sandbox lets it reach, with the folder a run would make.
    #[must_use]
    pub fn plan(&self) -> Plan {
        // The folder the next run of this process would make, when its name is free.
        let scratch = scratch_path(RUNS.load(std::sync::atomic::Ordering::Relaxed));
        let folder = scratch.join("repository");
        let jail = Jail {
            scratch: &scratch,
            folder: &folder,
            readable: self.readable.clone(),
            services: Vec::new(),
            moved: Vec::new(),
            port: None,
        };
        let bin = self.node.parent().unwrap_or(Path::new("/"));
        let mut command = vec![self.node.display().to_string()];
        command.extend(
            test_arguments(&scratch, &self.arguments)
                .iter()
                .map(|a| a.to_string_lossy().into_owned()),
        );
        Plan {
            sandbox: self.sandbox.kind(),
            program: self.sandbox.program().to_path_buf(),
            scratch: scratch.clone(),
            command,
            environment: crate::sandbox::environment(&jail, bin),
            confinement: self.sandbox.describe(&jail),
        }
    }

    /// Capture the pages of the running application and rewrite the records of kind
    /// `capture` of `layer`, the layer as the tests left it ([`capture`]).
    ///
    /// # Errors
    ///
    /// A [`Refusal`] when the application or the browser does not start, the sandbox fails
    /// its check, or a text to write looks like a secret.
    pub fn capture(
        &self,
        layer: &str,
        request: &capture::Request,
        limits: &Limits,
    ) -> Result<capture::Captured, Refusal> {
        capture::capture(
            &self.folder,
            layer,
            &self.node,
            &self.readable,
            &self.sandbox,
            limits,
            request,
        )
    }

    /// The folder of the repository.
    #[must_use]
    pub fn folder(&self) -> &Path {
        &self.folder
    }

    /// Run the tests in the sandbox and rewrite the claims of the layer.
    ///
    /// # Errors
    ///
    /// A [`Refusal`] when the copy passes a limit, the sandbox fails its check, or the
    /// tests give no result.
    pub fn run(&self, limits: &Limits) -> Result<Exploration, Refusal> {
        let ran = run_tests(
            &self.folder,
            &self.node,
            &self.readable,
            &self.arguments,
            &self.sandbox,
            limits,
        )?;
        let mut checked = Vec::new();
        for (id, path, names, claim) in self.previous.tests() {
            let outcome = ran
                .ended
                .iter()
                .filter(|ended| ended.file == path && ended.names == names)
                .map(|ended| match ended.outcome.as_str() {
                    "pass" => Outcome::Passed,
                    "fail" => Outcome::Failed,
                    _ => Outcome::Skipped,
                })
                .max_by_key(|outcome| match outcome {
                    Outcome::Failed => 3,
                    Outcome::Skipped => 2,
                    Outcome::Passed => 1,
                    Outcome::NotRun => 0,
                })
                .unwrap_or(Outcome::NotRun);
            checked.push(Checked {
                id: id.to_owned(),
                path: path.to_owned(),
                names: names.to_vec(),
                outcome,
                before: claim.to_owned(),
                after: claim_after(outcome).to_owned(),
            });
        }
        let changes: BTreeMap<&str, &str> = checked
            .iter()
            .filter(|c| c.before != c.after)
            .map(|c| (c.id.as_str(), c.after.as_str()))
            .collect();
        let layer = rewrite(self.previous.layer(), &changes)?;
        let count = |outcome: &str| ran.ended.iter().filter(|e| e.outcome == outcome).count();
        let uncited = ran
            .ended
            .iter()
            .filter(|ended| {
                !checked
                    .iter()
                    .any(|c| c.path == ended.file && c.names == ended.names)
            })
            .count();
        Ok(Exploration {
            layer,
            repository: self.previous.repository().to_owned(),
            revision: self.revision.clone(),
            sandbox: ran.sandbox,
            passed: count("pass"),
            failed: count("fail"),
            skipped: count("skip") + count("todo"),
            checked,
            uncited,
        })
    }
}

/// What a run would do, for a person to read before it does.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Plan {
    /// The sandbox.
    pub sandbox: Kind,
    /// The program that starts it.
    pub program: PathBuf,
    /// The folder a run would make, and remove after.
    pub scratch: PathBuf,
    /// The command run inside it.
    pub command: Vec<String>,
    /// The variables the code sees.
    pub environment: Vec<(String, String)>,
    /// What the sandbox lets the code reach: the profile of Seatbelt or the arguments of
    /// bubblewrap.
    pub confinement: String,
}

/// The arguments of `node --test` in the repository's `package.json`: `scripts.test` is
/// `node --test`, followed by nothing or by paths and patterns of files.
fn command(folder: &Path) -> Result<Vec<String>, Refusal> {
    let path = folder.join("package.json");
    let text = read_small(&path, 1024 * 1024).ok_or_else(|| {
        Refusal::Unreadable(
            "`package.json` cannot be read: `explore` runs the tests its `scripts.test` names."
                .to_owned(),
        )
    })?;
    let json: serde_json::Value = serde_json::from_str(&text)
        .map_err(|error| Refusal::Unreadable(format!("`package.json` is not JSON: {error}.")))?;
    let script = json
        .get("scripts")
        .and_then(|scripts| scripts.get("test"))
        .and_then(serde_json::Value::as_str)
        .ok_or_else(|| {
            Refusal::Unreadable(
                "`package.json` has no `scripts.test`: `explore` runs the tests it names."
                    .to_owned(),
            )
        })?;
    let words: Vec<&str> = script.split_whitespace().collect();
    match words.as_slice() {
        ["node", "--test", rest @ ..]
            if rest.iter().all(|word| {
                !word.starts_with('-') && !word.contains("..") && !word.starts_with('/')
            }) =>
        {
            Ok(rest.iter().map(|word| (*word).to_owned()).collect())
        }
        _ => Err(Refusal::Unreadable(format!(
            "The tests of this repository run with `{script}`, and `explore` runs only `node --test`, followed by paths of the repository's own files."
        ))),
    }
}

/// The folders of the runtime that `node` needs: its own prefix and, for Homebrew, the
/// folder of the libraries it links.
///
/// ```
/// use lcl_discover::explore::runtime;
/// use std::path::{Path, PathBuf};
///
/// let node = Path::new("/opt/hostedtoolcache/node/26.0.0/x64/bin/node");
/// assert_eq!(runtime(node), [PathBuf::from("/opt/hostedtoolcache/node/26.0.0/x64")]);
/// ```
#[must_use]
pub fn runtime(node: &Path) -> Vec<PathBuf> {
    let mut readable = Vec::new();
    if let Some(prefix) = node.parent().and_then(Path::parent) {
        readable.push(prefix.to_path_buf());
    }
    for root in ["/opt/homebrew", "/home/linuxbrew/.linuxbrew"] {
        if node.starts_with(root) {
            readable.push(PathBuf::from(root));
        }
    }
    readable
}

/// The arguments of `node`: the test runner with lonely-chart's reporter writing to a file
/// of `scratch`, then the repository's own.
fn test_arguments(scratch: &Path, arguments: &[String]) -> Vec<OsString> {
    let mut all: Vec<OsString> = vec![
        "--test".into(),
        format!("--test-reporter={}", scratch.join("reporter.mjs").display()).into(),
        format!(
            "--test-reporter-destination={}",
            scratch.join("results.jsonl").display()
        )
        .into(),
    ];
    all.extend(arguments.iter().map(OsString::from));
    all
}

/// The runs this process has started, which names the folder of each run.
static RUNS: std::sync::atomic::AtomicU64 = std::sync::atomic::AtomicU64::new(0);

/// The name of the folder of run `run` of this process, under the temporary folder of the
/// system: `lonely-chart-explore-<process>-<run>`.
///
/// The run is a count, not the clock: the clock of macOS counts microseconds, and two runs
/// started together in one process got the same name from it, so the second could not make
/// its folder and, removing it, took the first one's away.
fn scratch_path(run: u64) -> PathBuf {
    let base = fs::canonicalize(std::env::temp_dir()).unwrap_or_else(|_| std::env::temp_dir());
    base.join(format!("lonely-chart-explore-{}-{run}", std::process::id()))
}

/// The folder of one run, removed when the run ends, however it ends.
pub(crate) struct Scratch(PathBuf);

impl Scratch {
    /// The most names tried before giving up: a name is taken only by a folder left by an
    /// earlier process with the same id, or made by someone else in a shared temporary
    /// folder.
    const TRIES: u32 = 1_000;

    /// Make a new folder that no other run, of this process or another, has. A name already
    /// taken is never used, as `mkdtemp` does: the folder is made new or not at all.
    pub(crate) fn new() -> std::io::Result<Self> {
        let mut taken = None;
        for _ in 0..Self::TRIES {
            let path = scratch_path(RUNS.fetch_add(1, std::sync::atomic::Ordering::Relaxed));
            match fs::create_dir(&path) {
                // Only a folder this run made is removed when it ends.
                Ok(()) => return Ok(Self(path)),
                Err(error) if error.kind() == std::io::ErrorKind::AlreadyExists => {
                    taken = Some(error);
                }
                Err(error) => return Err(error),
            }
        }
        Err(taken.unwrap_or_else(|| std::io::Error::other("no name is free")))
    }

    /// Where the probe tries to write: beside the folder, as unique as its name, so two runs
    /// at once never look at each other's file, and not its name with more after it, so no
    /// rule of the sandbox that matched a name's start could let the write through.
    /// The folder.
    pub(crate) fn path(&self) -> &Path {
        &self.0
    }

    pub(crate) fn probe_target(&self) -> PathBuf {
        let name = self.0.file_name().unwrap_or_default().to_string_lossy();
        let run = name.strip_prefix("lonely-chart-explore-").unwrap_or(&name);
        self.0
            .with_file_name(format!("lonely-chart-explore-probe-{run}"))
    }
}

impl Drop for Scratch {
    fn drop(&mut self) {
        let _ = fs::remove_dir_all(&self.0);
    }
}

/// Run `node --test` on a copy of `folder` inside the sandbox, after checking the sandbox,
/// and read the tests that ended.
///
/// # Errors
///
/// A [`Refusal`] when the copy passes a limit, the sandbox fails its check, or the tests
/// give no result in `limits.time`.
pub fn run_tests(
    folder: &Path,
    node: &Path,
    readable: &[PathBuf],
    arguments: &[String],
    sandbox: &Sandbox,
    limits: &Limits,
) -> Result<Ran, Refusal> {
    let scratch = Scratch::new().map_err(|error| {
        Refusal::Failed(format!("A folder for the run cannot be made: {error}."))
    })?;
    let root = &scratch.0;
    let copy = root.join("repository");
    for made in [root.join("home"), root.join("tmp"), copy.clone()] {
        fs::create_dir(&made).map_err(|error| {
            Refusal::Failed(format!("A folder for the run cannot be made: {error}."))
        })?;
    }
    let mut counted = (0, 0);
    copy_tree(folder, &copy, 0, limits, &mut counted)?;
    fs::write(root.join("reporter.mjs"), REPORTER)
        .map_err(|error| Refusal::Failed(format!("The reporter cannot be written: {error}.")))?;
    let jail = Jail {
        scratch: root,
        folder: &copy,
        readable: readable.to_vec(),
        services: Vec::new(),
        moved: Vec::new(),
        port: None,
    };
    check(sandbox, &jail, node, &scratch.probe_target())?;
    let output = root.join("output.txt");
    let log = fs::File::create(&output)
        .map_err(|error| Refusal::Failed(format!("The output cannot be kept: {error}.")))?;
    let mut command = sandbox.command(&jail, node, &test_arguments(root, arguments));
    command
        .stdin(Stdio::null())
        .stdout(
            log.try_clone()
                .map_err(|error| Refusal::Failed(error.to_string()))?,
        )
        .stderr(log);
    let finished = wait(command, limits.time)?;
    let results = read_small(&root.join("results.jsonl"), limits.results).unwrap_or_default();
    let ended = parse(&results, &copy);
    if ended.is_empty() && !finished {
        return Err(Refusal::Failed(format!(
            "The test runner stopped before any test ended. What it printed last:\n{}",
            tail(&output)
        )));
    }
    Ok(Ran {
        sandbox: sandbox.kind(),
        ended,
    })
}

/// Run the probe in the sandbox: it must read no home folder, write nothing beside its own
/// folder and reach no address of the internet.
pub(crate) fn check(
    sandbox: &Sandbox,
    jail: &Jail,
    node: &Path,
    outside: &Path,
) -> Result<(), Refusal> {
    let home = std::env::var_os("HOME").unwrap_or_default();
    let mut command = sandbox.command(
        jail,
        node,
        &["-e".into(), PROBE.into(), home, outside.into()],
    );
    command
        .stdin(Stdio::null())
        .stdout(Stdio::piped())
        .stderr(Stdio::piped());
    let child = command.spawn().map_err(|error| {
        Refusal::NoSandbox(format!(
            "`{}` cannot start: {error}",
            sandbox.program().display()
        ))
    })?;
    let output = child
        .wait_with_output()
        .map_err(|error| Refusal::NoSandbox(format!("the sandbox did not answer: {error}")))?;
    let wrote = outside.exists();
    let _ = fs::remove_file(outside);
    let found: serde_json::Value = serde_json::from_slice(&output.stdout).map_err(|_| {
        let why = String::from_utf8_lossy(&output.stderr);
        Refusal::NoSandbox(format!(
            "{} cannot start here: {}",
            sandbox.kind().name(),
            why.trim().lines().next().unwrap_or("it printed nothing")
        ))
    })?;
    let reached = |key: &str| {
        found
            .get(key)
            .and_then(serde_json::Value::as_bool)
            .unwrap_or(true)
    };
    let mut breaches = Vec::new();
    if reached("home") {
        breaches.push("read your home folder");
    }
    // Under bubblewrap `/tmp` is a folder of the sandbox's own, so a write the probe
    // reports may have stayed inside: what counts is whether the file appeared here.
    if wrote {
        breaches.push("wrote outside its own folder");
    }
    if reached("network") {
        breaches.push("reached an address of the internet");
    }
    if breaches.is_empty() {
        return Ok(());
    }
    Err(Refusal::Breached(format!(
        "The sandbox let a probe that runs before the tests do what it must not: it {}. Nothing of the repository was run.",
        breaches.join(", ")
    )))
}

/// Start `command` in a process group of its own and wait for it, stopping the whole group
/// at `time`. True when it finished in time.
fn wait(mut command: Command, time: Duration) -> Result<bool, Refusal> {
    #[cfg(unix)]
    {
        use std::os::unix::process::CommandExt as _;
        command.process_group(0);
    }
    let mut child: Child = command
        .spawn()
        .map_err(|error| Refusal::NoSandbox(format!("the sandbox cannot start: {error}")))?;
    let start = Instant::now();
    loop {
        if child
            .try_wait()
            .map_err(|error| Refusal::Failed(error.to_string()))?
            .is_some()
        {
            return Ok(true);
        }
        if start.elapsed() >= time {
            stop(&mut child);
            return Err(Refusal::Failed(format!(
                "The tests ran past the limit of {} seconds and were stopped, with every process they started. Nothing was written.",
                time.as_secs()
            )));
        }
        std::thread::sleep(Duration::from_millis(25));
    }
}

/// Stop a process and every process of its group.
pub(crate) fn stop(child: &mut Child) {
    let group = format!("-{}", child.id());
    // On macOS a group whose only member is the leader, ended and not yet waited for, cannot
    // be signaled, and `kill` would print "Operation not permitted" to the person.
    let _ = Command::new("/bin/kill")
        .args(["-KILL", "--", &group])
        .stdout(Stdio::null())
        .stderr(Stdio::null())
        .status();
    let _ = child.kill();
    let _ = child.wait();
}

/// Copy `from` into `to`, leaving out every `.git` and every link, within the limits.
pub(crate) fn copy_tree(
    from: &Path,
    to: &Path,
    depth: usize,
    limits: &Limits,
    counted: &mut (usize, u64),
) -> Result<(), Refusal> {
    if depth > limits.depth {
        return Err(Refusal::Unreadable(format!(
            "The repository is more than {} folders deep, the limit of a copy. Nothing was run.",
            limits.depth
        )));
    }
    let entries = fs::read_dir(from).map_err(|error| {
        Refusal::Unreadable(format!("`{}` cannot be read: {error}.", from.display()))
    })?;
    for entry in entries.flatten() {
        let name = entry.file_name();
        if name == ".git" {
            continue;
        }
        let Ok(kind) = entry.file_type() else {
            continue;
        };
        let target = to.join(&name);
        if kind.is_dir() {
            fs::create_dir(&target)
                .map_err(|error| Refusal::Failed(format!("The copy failed: {error}.")))?;
            copy_tree(&entry.path(), &target, depth + 1, limits, counted)?;
        } else if kind.is_file() {
            counted.0 += 1;
            counted.1 += entry.metadata().map_or(0, |m| m.len());
            if counted.0 > limits.files || counted.1 > limits.bytes {
                return Err(Refusal::Unreadable(format!(
                    "The repository has more than {} files or {} MiB, the limits of a copy. Nothing was run.",
                    limits.files,
                    limits.bytes / (1024 * 1024)
                )));
            }
            fs::copy(entry.path(), &target)
                .map_err(|error| Refusal::Failed(format!("The copy failed: {error}.")))?;
        }
    }
    Ok(())
}

/// The tests that ended, from the lines of the reporter; a file outside `copy` and a line
/// that is not of the reporter's form are left out.
fn parse(results: &str, copy: &Path) -> Vec<Ended> {
    let prefix = format!("{}/", copy.display());
    results
        .lines()
        .filter_map(|line| {
            let value: serde_json::Value = serde_json::from_str(line).ok()?;
            let file = value
                .get("file")?
                .as_str()?
                .strip_prefix(&prefix)?
                .to_owned();
            let names = value
                .get("names")?
                .as_array()?
                .iter()
                .map(|name| name.as_str().map(str::to_owned))
                .collect::<Option<Vec<_>>>()?;
            let outcome = value.get("outcome")?.as_str()?;
            matches!(outcome, "pass" | "fail" | "skip" | "todo").then(|| Ended {
                file,
                names,
                outcome: outcome.to_owned(),
            })
        })
        .collect()
}

/// The layer with the claim of each record of `changes` replaced, in the spelling the layer
/// is written in, by one transaction of the compiler, which keeps every other byte: an XML
/// layer as discovery writes it, or one of YAML written before decision record 43.
fn rewrite(layer: &str, changes: &BTreeMap<&str, &str>) -> Result<String, Refusal> {
    use lcl::transaction::{Operation, Transaction, Value, apply};
    let operations = changes
        .iter()
        .map(|(id, claim)| Operation::set(&format!("evidence/{id}/claim"), Value::text(claim)))
        .collect();
    apply(layer, &Transaction::new(operations))
        .map(|applied| applied.source)
        .map_err(|_| {
            Refusal::Unreadable(
                "The layer is not written as discovery writes it: a record's `claim` was not found under its `id`. Regenerate it with `discover --regenerate`.".to_owned(),
            )
        })
}

/// At most `most` bytes of a regular file, when it is one and is text.
pub(crate) fn read_small(path: &Path, most: u64) -> Option<String> {
    let metadata = fs::symlink_metadata(path).ok()?;
    if !metadata.is_file() || metadata.len() > most {
        return None;
    }
    let mut text = String::new();
    fs::File::open(path)
        .ok()?
        .take(most)
        .read_to_string(&mut text)
        .ok()?;
    Some(text)
}

/// The last lines of a file of output, at most 2 KiB.
pub(crate) fn tail(path: &Path) -> String {
    let text = fs::read(path).unwrap_or_default();
    let start = text.len().saturating_sub(2048);
    String::from_utf8_lossy(&text[start..]).trim().to_owned()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_reporter_lines_become_tests_of_the_copy() {
        let copy = Path::new("/tmp/run/repository");
        let lines = concat!(
            r#"{"file":"/tmp/run/repository/test/a.test.ts","names":["a suite","a test"],"outcome":"pass"}"#,
            "\n",
            r#"{"file":"/elsewhere/b.test.ts","names":["b"],"outcome":"pass"}"#,
            "\n",
            r#"{"file":"/tmp/run/repository/test/a.test.ts","names":["c"],"outcome":"exploded"}"#,
            "\n",
            "not json\n",
        );
        assert_eq!(
            parse(lines, copy),
            vec![Ended {
                file: "test/a.test.ts".to_owned(),
                names: vec!["a suite".to_owned(), "a test".to_owned()],
                outcome: "pass".to_owned(),
            }]
        );
    }

    #[test]
    fn a_rewrite_changes_only_the_claims_it_names_in_either_spelling() {
        let layer = "lcl: 1.0\nevidence:\n  - id: a\n    kind: test\n    claim: unverified\n  - id: b\n    kind: test\n    claim: unverified\n";
        let changes = BTreeMap::from([("b", "test-backed")]);
        assert_eq!(
            rewrite(layer, &changes).unwrap(),
            "lcl: 1.0\nevidence:\n  - id: a\n    kind: test\n    claim: unverified\n  - id: b\n    kind: test\n    claim: test-backed\n"
        );
        assert!(rewrite(layer, &BTreeMap::from([("c", "test-backed")])).is_err());

        let xml = lcl::convert::convert(layer, lcl::Syntax::Yaml, lcl::Syntax::Xml).unwrap();
        let rewritten = rewrite(&xml, &changes).unwrap();
        assert!(
            rewritten.contains(r#"<test id="a" claim="unverified"/>"#),
            "{rewritten}"
        );
        assert!(
            rewritten.contains(r#"<test id="b" claim="test-backed"/>"#),
            "{rewritten}"
        );
        assert_eq!(
            rewritten.len(),
            xml.len() + "test-backed".len() - "unverified".len()
        );
    }

    /// Runs started together get a folder each, and none removes another's: with names from
    /// the clock of macOS, which counts microseconds, two threads released at once shared a
    /// name 12 times in 200 (the note of 2026-12-12 on the tests that failed at random).
    #[test]
    fn runs_started_together_get_a_folder_each_and_keep_it() {
        let together = 16;
        let barrier = std::sync::Arc::new(std::sync::Barrier::new(together));
        let made: Vec<std::io::Result<Scratch>> = (0..together)
            .map(|_| {
                let barrier = barrier.clone();
                std::thread::spawn(move || {
                    barrier.wait();
                    Scratch::new()
                })
            })
            .collect::<Vec<_>>()
            .into_iter()
            .map(|thread| thread.join().unwrap())
            .collect();
        let made: Vec<Scratch> = made.into_iter().map(Result::unwrap).collect();
        let names: std::collections::BTreeSet<&Path> = made.iter().map(|s| s.0.as_path()).collect();
        assert_eq!(names.len(), together);
        assert!(made.iter().all(|scratch| scratch.0.is_dir()));
        let paths: Vec<PathBuf> = made.iter().map(|s| s.0.clone()).collect();
        drop(made);
        assert!(paths.iter().all(|path| !path.exists()));
    }

    /// A folder already at the next name, left by an earlier process with the same id, is
    /// passed over and kept as it is.
    #[test]
    fn a_name_already_taken_is_passed_over_and_left_alone() {
        let taken = scratch_path(RUNS.load(std::sync::atomic::Ordering::Relaxed));
        fs::create_dir_all(&taken).unwrap();
        fs::write(taken.join("kept.txt"), "kept").unwrap();
        let scratch = Scratch::new().unwrap();
        assert_ne!(scratch.0, taken);
        drop(scratch);
        assert_eq!(fs::read_to_string(taken.join("kept.txt")).unwrap(), "kept");
        fs::remove_dir_all(&taken).unwrap();
    }

    #[test]
    fn only_node_test_and_the_repository_s_own_paths_are_run() {
        let folder =
            std::env::temp_dir().join(format!("lcl-explore-command-{}", std::process::id()));
        fs::create_dir_all(&folder).unwrap();
        let script = |text: &str| {
            fs::write(
                folder.join("package.json"),
                format!(r#"{{"scripts":{{"test":"{text}"}}}}"#),
            )
            .unwrap();
            command(&folder)
        };
        assert_eq!(script("node --test"), Ok(vec![]));
        assert_eq!(script("node --test test/"), Ok(vec!["test/".to_owned()]));
        assert!(script("jest").is_err());
        assert!(script("node --test --import=./x.mjs").is_err());
        assert!(script("node --test ../elsewhere").is_err());
        let _ = fs::remove_dir_all(&folder);
    }
}
