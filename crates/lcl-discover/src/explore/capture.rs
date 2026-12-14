//! The capture of a running application: `lonely-chart explore --capture` starts it inside
//! the sandbox with a headless Chromium beside it, loads its pages, and writes a record of
//! kind `capture` with the class `observed` for what the browser saw ([decision record 48]).
//!
//! The browser is the headless shell of Chrome for Testing, found on the machine and never
//! downloaded. A launcher run by `node` inside the sandbox starts the application with the
//! file `scripts.start` names and the browser with the pipes of the protocol of Chrome's tools,
//! and relays the protocol; the driver here, outside the sandbox, reads every message as
//! untrusted. For each page it measures the elements with a `data-test` name, takes one
//! picture of the whole page, then loads the page again for each button or link and clicks
//! it, and keeps the requests that got an answer. A request becomes the operation of the
//! layer's interface description it matches, never its address. An element whose requests
//! match an operation becomes a record, cited by every entity that cites that operation; a
//! page becomes a record when an entity cites its own route.
//!
//! What it writes holds no text of the page: an identifier made of the `data-test` name, the
//! selector built from the name, the region in whole pixels, the matched operations, the
//! file of the repository that holds the name, and the version of the browser. The picture
//! keeps only the chunks of a PNG that hold pixels, so no text chunk of the page passes.
//!
//! ```
//! use lcl_discover::explore::capture::{matched, selector};
//!
//! let operations = ["POST /payments", "POST /payments/{id}/authorize", "GET /payments/{id}"];
//! assert_eq!(matched(&operations, "POST", "/payments/pay_1/authorize"), Some(1));
//! assert_eq!(matched(&operations, "GET", "/payments/pay_1?expand=1"), Some(2));
//! assert_eq!(matched(&operations, "DELETE", "/payments/pay_1"), None);
//! assert_eq!(selector("pay").as_deref(), Some("[data-test=\"pay\"]"));
//! assert_eq!(selector("a\"] *"), None);
//! ```
//!
//! [decision record 48]: https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md

use std::collections::{BTreeMap, BTreeSet};
use std::fmt::Write as _;
use std::fs;
use std::io::{Read as _, Write as _};
use std::path::{Path, PathBuf};
use std::process::{Child, ChildStdin, Command, Stdio};
use std::sync::mpsc::{self, Receiver, RecvTimeoutError};
use std::time::{Duration, Instant};

use serde_json::{Value, json};

use super::{Refusal, Scratch, check, copy_tree, read_small, stop, tail};
use crate::regenerate::Previous;
use crate::sandbox::{Jail, Kind, Sandbox};
use crate::secrets;

/// The launcher run by `node` inside the sandbox.
const LAUNCHER: &str = include_str!("launcher.mjs");

/// The script run in the page: the size of the page and the box of each named element.
const INSPECT: &str = include_str!("inspect.js");

/// The prefix of the name of the service of macOS through which Chromium's processes find
/// each other, the one service of the machine a capture lets the sandbox reach.
pub const SERVICE: &str = "org.chromium.Chromium.MachPortRendezvousServer";

/// Where bubblewrap binds the browser's folder inside the sandbox: a place of its own, so
/// that a browser installed in the person's home does not make the home folder appear there.
pub const BROWSER_INSIDE: &str = "/opt/lonely-chart/browser";

/// The width of the page, in its own pixels.
pub const WIDTH: u32 = 1280;
/// The height of the window; the picture holds the whole page, up to [`TALLEST`].
pub const HEIGHT: u32 = 800;
/// The pixels of the picture for one pixel of the page.
pub const SCALE: u32 = 2;
/// The most pixels of the page a picture holds from top to bottom.
pub const TALLEST: u32 = 8000;
/// The oldest major version of the browser a capture accepts.
pub const OLDEST: u32 = 120;
/// The variable that names the browser when `--browser` does not.
pub const VARIABLE: &str = "LONELY_CHART_BROWSER";
/// The command that installs the browser, given when none is found.
pub const INSTALL: &str = "npx @puppeteer/browsers install chrome-headless-shell@stable";

/// The most bytes of one message of the protocol.
const MOST_MESSAGE: usize = 32 * 1024 * 1024;
/// The most bytes of the protocol in one capture.
const MOST_TOTAL: usize = 512 * 1024 * 1024;
/// How long a page is given to send nothing more before what it sent is read.
const QUIET: Duration = Duration::from_millis(500);
/// The longest wait for a page to load or to fall quiet.
const LONGEST: Duration = Duration::from_secs(10);
/// How long the application is given to start listening.
const STARTING: Duration = Duration::from_secs(15);

/// A headless Chromium found on this machine.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Browser {
    /// The program.
    pub program: PathBuf,
}

impl Browser {
    /// Find the browser: `given`, else the file the variable [`VARIABLE`] names, else the
    /// newest headless shell of Chrome for Testing in the folders where Puppeteer and
    /// Playwright install it. Only the headless shell is taken: Google Chrome itself does not
    /// start inside the sandbox (decision record 48).
    ///
    /// # Errors
    ///
    /// [`Refusal::Unreadable`] when the file given is not a program, or none is found, with
    /// the command that installs one.
    pub fn find(given: Option<&Path>) -> Result<Self, Refusal> {
        let named = given
            .map(Path::to_path_buf)
            .or_else(|| std::env::var_os(VARIABLE).map(PathBuf::from));
        if let Some(program) = named {
            let program = fs::canonicalize(&program).map_err(|error| {
                Refusal::Unreadable(format!(
                    "The browser `{}` cannot be read: {error}.",
                    program.display()
                ))
            })?;
            if !program.is_file() {
                return Err(Refusal::Unreadable(format!(
                    "The browser `{}` is not a file: name the program `chrome-headless-shell`.",
                    program.display()
                )));
            }
            return Ok(Self { program });
        }
        let home = std::env::var_os("HOME").map(PathBuf::from);
        home.as_deref()
            .and_then(|home| installed(home).into_iter().next())
            .map(|program| Self { program })
            .ok_or_else(|| {
                Refusal::Unreadable(format!(
                    "A capture drives the headless shell of Chrome for Testing, and none was found: install it with `{INSTALL}`, or name it with `--browser <path>` or `{VARIABLE}`."
                ))
            })
    }

    /// The folder the browser reads, which the sandbox lets it read: its own.
    #[must_use]
    pub fn folder(&self) -> &Path {
        self.program.parent().unwrap_or(Path::new("/"))
    }
}

/// The headless shells installed under `home` by Puppeteer and Playwright, the newest of each
/// first, Puppeteer's before Playwright's.
///
/// ```
/// use lcl_discover::explore::capture::installed;
/// let home = std::env::temp_dir().join(format!("lcl-installed-{}", std::process::id()));
/// for version in ["mac_arm-131.0.6778.85", "mac_arm-157.0.8103.50"] {
///     let folder = home.join(".cache/puppeteer/chrome-headless-shell").join(version).join("chrome-headless-shell-mac-arm64");
///     std::fs::create_dir_all(&folder).unwrap();
///     std::fs::write(folder.join("chrome-headless-shell"), "").unwrap();
/// }
/// let found = installed(&home);
/// assert!(found[0].to_string_lossy().contains("157.0.8103.50"));
/// std::fs::remove_dir_all(&home).unwrap();
/// ```
#[must_use]
pub fn installed(home: &Path) -> Vec<PathBuf> {
    let mut found = Vec::new();
    let mut newest_first = |base: PathBuf, inside: &[&str]| {
        let Ok(entries) = fs::read_dir(&base) else {
            return;
        };
        let mut versions: Vec<PathBuf> = entries.flatten().map(|entry| entry.path()).collect();
        versions.sort_by_key(|path| std::cmp::Reverse(numbers(&path.to_string_lossy())));
        for version in versions {
            for inner in inside {
                if let Ok(entries) = fs::read_dir(&version) {
                    for entry in entries.flatten() {
                        let program = entry.path().join(inner);
                        if program.is_file() {
                            found.push(program);
                        }
                    }
                }
            }
        }
    };
    newest_first(
        home.join(".cache/puppeteer/chrome-headless-shell"),
        &["chrome-headless-shell"],
    );
    for cache in ["Library/Caches/ms-playwright", ".cache/ms-playwright"] {
        let base = home.join(cache);
        let Ok(entries) = fs::read_dir(&base) else {
            continue;
        };
        let mut shells: Vec<PathBuf> = entries
            .flatten()
            .map(|entry| entry.path())
            .filter(|path| {
                path.file_name().is_some_and(|name| {
                    name.to_string_lossy()
                        .starts_with("chromium_headless_shell-")
                })
            })
            .collect();
        shells.sort_by_key(|path| std::cmp::Reverse(numbers(&path.to_string_lossy())));
        for shell in shells {
            if let Ok(entries) = fs::read_dir(&shell) {
                for entry in entries.flatten() {
                    for name in ["chrome-headless-shell", "headless_shell"] {
                        let program = entry.path().join(name);
                        if program.is_file() {
                            found.push(program);
                        }
                    }
                }
            }
        }
    }
    found
}

/// The runs of digits of a text, as numbers, to order versions.
fn numbers(text: &str) -> Vec<u64> {
    text.split(|c: char| !c.is_ascii_digit())
        .filter(|run| !run.is_empty())
        .map(|run| run.parse().unwrap_or(u64::MAX))
        .collect()
}

/// The file `scripts.start` of the repository's `package.json` runs: it must be
/// `node <path>`, a path of the repository's own with no option.
///
/// # Errors
///
/// [`Refusal::Unreadable`] when there is no such script or it is another command.
pub fn entry(folder: &Path) -> Result<String, Refusal> {
    let text = read_small(&folder.join("package.json"), 1024 * 1024).ok_or_else(|| {
        Refusal::Unreadable(
            "`package.json` cannot be read: a capture starts the application with its `scripts.start`."
                .to_owned(),
        )
    })?;
    let json: Value = serde_json::from_str(&text)
        .map_err(|error| Refusal::Unreadable(format!("`package.json` is not JSON: {error}.")))?;
    let script = json
        .get("scripts")
        .and_then(|scripts| scripts.get("start"))
        .and_then(Value::as_str)
        .ok_or_else(|| {
            Refusal::Unreadable(
                "`package.json` has no `scripts.start`: a capture starts the application with it."
                    .to_owned(),
            )
        })?;
    let words: Vec<&str> = script.split_whitespace().collect();
    match words.as_slice() {
        ["node", path]
            if !path.starts_with('-')
                && !path.starts_with('/')
                && !path.split('/').any(|part| part == "..")
                && folder.join(path).is_file() =>
        {
            Ok((*path).to_owned())
        }
        _ => Err(Refusal::Unreadable(format!(
            "The application of this repository starts with `{script}`, and a capture starts only `node <file>`, a file of the repository's own."
        ))),
    }
}

/// The selector of an element by its `data-test` name, or `None` for a name that is not
/// made of letters, digits, `-` and `_`, at most 64: such a name is left out, never escaped.
#[must_use]
pub fn selector(name: &str) -> Option<String> {
    let plain = !name.is_empty()
        && name.len() <= 64
        && name
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '-' || c == '_');
    plain.then(|| format!("[data-test=\"{name}\"]"))
}

/// The index of the operation of `operations` that a request of `method` to `path` matches:
/// the same method, and as many parts of the path, each the same or a parameter such as
/// `{id}`. A query is left out. When several match, the one with the most parts written out
/// wins, so `/payments/new` matches `GET /payments/new` before `GET /payments/{id}`.
#[must_use]
pub fn matched(operations: &[&str], method: &str, path: &str) -> Option<usize> {
    let path = path.split(['?', '#']).next().unwrap_or(path);
    let parts: Vec<&str> = path.trim_start_matches('/').split('/').collect();
    operations
        .iter()
        .enumerate()
        .filter_map(|(at, operation)| {
            let (verb, template) = operation.split_once(' ')?;
            if verb != method {
                return None;
            }
            let pattern: Vec<&str> = template.trim_start_matches('/').split('/').collect();
            if pattern.len() != parts.len() {
                return None;
            }
            let mut literal = 0;
            for (expected, part) in pattern.iter().zip(&parts) {
                if expected.starts_with('{') && expected.ends_with('}') {
                    if part.is_empty() {
                        return None;
                    }
                } else if expected == part {
                    literal += 1;
                } else {
                    return None;
                }
            }
            Some((at, literal))
        })
        .max_by_key(|(at, literal)| (*literal, std::cmp::Reverse(*at)))
        .map(|(at, _)| at)
}

/// A picture written beside the story.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Picture {
    /// Its path from the story's folder, as the records name it.
    pub path: String,
    /// The PNG, with only the chunks that hold pixels.
    pub bytes: Vec<u8>,
    /// The page it shows, such as `GET /`.
    pub route: String,
    /// Its width in pixels.
    pub width: u32,
    /// Its height in pixels.
    pub height: u32,
}

/// A record of kind `capture` the layer gains.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Seen {
    /// Its identifier.
    pub id: String,
    /// The page.
    pub route: String,
    /// The element, or `None` for the page itself.
    pub selector: Option<String>,
    /// Where it is in the picture, `[x, y, width, height]`.
    pub region: [u32; 4],
    /// The operations acting on it sent, matched to the interface description, in order.
    pub requests: Vec<String>,
    /// The file of the repository that holds its `data-test` name.
    pub path: String,
    /// The picture.
    pub image: String,
    /// The entities that cite it.
    pub cited_by: Vec<String>,
}

/// An element left out, and why.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Skipped {
    /// Its `data-test` name, as the page gave it, at most 64 characters.
    pub name: String,
    /// Why, for a person.
    pub why: String,
}

/// What a capture saw, and the layer it rewrote.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Captured {
    /// The layer with the new records of kind `capture`, every earlier one replaced.
    pub layer: String,
    /// The browser, as it names itself, such as `HeadlessChrome/157.0.8103.50`.
    pub browser: String,
    /// The sandbox it ran in.
    pub sandbox: Kind,
    /// The pictures to write.
    pub pictures: Vec<Picture>,
    /// The records written.
    pub seen: Vec<Seen>,
    /// The pictures the earlier records named and the new ones do not.
    pub removed: Vec<String>,
    /// The elements left out.
    pub skipped: Vec<Skipped>,
    /// The requests that answered and matched no operation of the layer.
    pub unmatched: usize,
    /// The requests to another address than the application's, refused by the browser.
    pub blocked: usize,
}

/// What a capture needs besides the repository: the browser, the pages, where the story's
/// folder is, and the limit of time.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Request<'a> {
    /// The browser.
    pub browser: &'a Browser,
    /// The paths of the pages to load, each of `GET`, such as `/`.
    pub pages: Vec<String>,
    /// The folder under the story's folder the pictures go to, as the records name it, such
    /// as `generated/captures`.
    pub pictures: String,
    /// The most time the whole capture runs.
    pub time: Duration,
}

/// The arguments of the browser.
#[must_use]
pub fn flags(profile: &Path, kind: Kind) -> Vec<String> {
    let mut flags: Vec<String> = [
        "--headless",
        "--no-sandbox",
        "--remote-debugging-pipe",
        "--no-first-run",
        "--no-default-browser-check",
        "--disable-gpu",
        "--disable-extensions",
        "--disable-background-networking",
        "--disable-component-update",
        "--disable-sync",
        "--hide-scrollbars",
        "--mute-audio",
        "--force-color-profile=srgb",
        "--font-render-hinting=none",
        "--disable-lcd-text",
        "--lang=en-US",
    ]
    .iter()
    .map(|flag| (*flag).to_owned())
    .collect();
    flags.push(format!("--user-data-dir={}", profile.display()));
    if kind == Kind::Bubblewrap {
        flags.push("--disable-dev-shm-usage".to_owned());
        flags.push("--no-zygote".to_owned());
    }
    flags.push("about:blank".to_owned());
    flags
}

/// A free port of `localhost` for the application, chosen by the system.
fn free_port() -> Result<u16, Refusal> {
    std::net::TcpListener::bind("127.0.0.1:0")
        .and_then(|listener| listener.local_addr())
        .map(|address| address.port())
        .map_err(|error| Refusal::Failed(format!("No port is free for the application: {error}.")))
}

/// Capture the pages of the application in `folder` and rewrite the records of kind
/// `capture` of `layer`.
///
/// # Errors
///
/// A [`Refusal`] when the copy passes a limit, the sandbox fails its check, the application
/// or the browser does not start, the browser is too old, or a text to write looks like a
/// secret.
#[allow(clippy::too_many_arguments)]
pub fn capture(
    folder: &Path,
    layer: &str,
    node: &Path,
    readable: &[PathBuf],
    sandbox: &Sandbox,
    limits: &super::Limits,
    request: &Request,
) -> Result<Captured, Refusal> {
    let previous = Previous::read(layer, Vec::new()).map_err(|why| {
        Refusal::Unreadable(format!("The layer is not one that discovery wrote: {why}."))
    })?;
    let entry = entry(folder)?;
    let scratch = Scratch::new().map_err(|error| {
        Refusal::Failed(format!("A folder for the capture cannot be made: {error}."))
    })?;
    let root = scratch.path();
    let copy = root.join("repository");
    for made in [
        root.join("home"),
        root.join("tmp"),
        root.join("browser"),
        copy.clone(),
    ] {
        fs::create_dir(&made).map_err(|error| {
            Refusal::Failed(format!("A folder for the capture cannot be made: {error}."))
        })?;
    }
    let mut counted = (0, 0);
    copy_tree(folder, &copy, 0, limits, &mut counted)?;
    fs::write(root.join("launcher.mjs"), LAUNCHER)
        .map_err(|error| Refusal::Failed(format!("The launcher cannot be written: {error}.")))?;
    let port = free_port()?;
    let mut readable = readable.to_vec();
    let inside = Path::new(BROWSER_INSIDE);
    let program = sandbox
        .kind()
        .place(request.browser.folder(), inside)
        .join(request.browser.program.file_name().unwrap_or_default());
    if sandbox.kind() == Kind::Bubblewrap && Path::new("/etc/fonts").is_dir() {
        readable.push(PathBuf::from("/etc/fonts"));
    }
    let jail = Jail {
        scratch: root,
        folder: &copy,
        readable,
        services: vec![SERVICE.to_owned()],
        moved: vec![(request.browser.folder().to_path_buf(), inside.to_path_buf())],
        port: Some(port),
    };
    check(sandbox, &jail, node, &scratch.probe_target())?;
    let mut arguments: Vec<std::ffi::OsString> = vec![
        root.join("launcher.mjs").into(),
        entry.clone().into(),
        port.to_string().into(),
        program.into(),
    ];
    arguments.extend(
        flags(&root.join("browser"), sandbox.kind())
            .into_iter()
            .map(Into::into),
    );
    let output = root.join("output.txt");
    let log = fs::File::create(&output)
        .map_err(|error| Refusal::Failed(format!("The output cannot be kept: {error}.")))?;
    let mut command: Command = sandbox.command(&jail, node, &arguments);
    command
        .stdin(Stdio::piped())
        .stdout(Stdio::piped())
        .stderr(log);
    #[cfg(unix)]
    {
        use std::os::unix::process::CommandExt as _;
        command.process_group(0);
    }
    let mut child = command
        .spawn()
        .map_err(|error| Refusal::NoSandbox(format!("the sandbox cannot start: {error}")))?;
    let origin = format!("http://127.0.0.1:{port}");
    let result = drive(&mut child, &origin, request);
    stop(&mut child);
    let (browser, pages, blocked) = result.map_err(|refusal| match refusal {
        Refusal::Failed(why) => Refusal::Failed(format!(
            "{why} What the application and the browser printed last:\n{}",
            tail(&output)
        )),
        other => other,
    })?;
    write_layer(
        &previous,
        browser,
        pages,
        blocked,
        &copy,
        request,
        sandbox.kind(),
    )
}

/// An element with a `data-test` name: its name, its region, and the requests a click on
/// it sent, by method and path, when it was clicked.
type Element = (String, [u32; 4], Option<Vec<(String, String)>>);

/// One page as the browser saw it.
struct Page {
    route: String,
    picture: Vec<u8>,
    width: u32,
    height: u32,
    elements: Vec<Element>,
    unmatched_names: Vec<Skipped>,
}

/// Drive the browser: its version, then each page.
fn drive(
    child: &mut Child,
    origin: &str,
    request: &Request,
) -> Result<(String, Vec<Page>, usize), Refusal> {
    let started = Instant::now();
    let stdin = child
        .stdin
        .take()
        .ok_or_else(|| Refusal::Failed("The launcher has no input.".to_owned()))?;
    let stdout = child
        .stdout
        .take()
        .ok_or_else(|| Refusal::Failed("The launcher has no output.".to_owned()))?;
    let mut channel = Channel::new(stdin, stdout, origin, started + request.time);
    let browser = open(&mut channel)?;
    let mut pages = Vec::new();
    for path in &request.pages {
        pages.push(page(&mut channel, origin, path)?);
    }
    Ok((browser, pages, channel.blocked))
}

/// Ask the browser its version, open its page and set the page up: the window, reduced
/// motion, the time zone, and every request paused for the channel to let through or refuse.
fn open(channel: &mut Channel) -> Result<String, Refusal> {
    let version = channel.call("Browser.getVersion", &json!({}), None)?;
    let product = version
        .get("product")
        .and_then(Value::as_str)
        .unwrap_or_default()
        .to_owned();
    let browser = browser_name(&product)?;
    let target = channel.call("Target.createTarget", &json!({"url": "about:blank"}), None)?;
    let target = target
        .get("targetId")
        .and_then(Value::as_str)
        .ok_or_else(|| Refusal::Failed("The browser opened no page.".to_owned()))?
        .to_owned();
    let attached = channel.call(
        "Target.attachToTarget",
        &json!({"targetId": target, "flatten": true}),
        None,
    )?;
    let session = attached
        .get("sessionId")
        .and_then(Value::as_str)
        .ok_or_else(|| Refusal::Failed("The browser gave no session of its page.".to_owned()))?
        .to_owned();
    channel.session = Some(session);
    channel.call_page(
        "Emulation.setDeviceMetricsOverride",
        &json!({"width": WIDTH, "height": HEIGHT, "deviceScaleFactor": SCALE, "mobile": false}),
    )?;
    channel.call_page(
        "Emulation.setEmulatedMedia",
        &json!({"features": [{"name": "prefers-reduced-motion", "value": "reduce"}]}),
    )?;
    channel.call_page(
        "Emulation.setTimezoneOverride",
        &json!({"timezoneId": "UTC"}),
    )?;
    channel.call_page("Network.enable", &json!({}))?;
    channel.call_page("Page.enable", &json!({}))?;
    channel.call_page("Fetch.enable", &json!({"patterns": [{"urlPattern": "*"}]}))?;
    Ok(browser)
}

/// Load the page at `path`, measure its named elements, take its picture, then click each
/// button and link on a fresh load and keep what it sent.
fn page(channel: &mut Channel, origin: &str, path: &str) -> Result<Page, Refusal> {
    let url = format!("{origin}{path}");
    channel.load(&url, STARTING)?;
    let seen = channel.call_page(
        "Runtime.evaluate",
        &json!({"expression": INSPECT, "returnByValue": true}),
    )?;
    let value = seen
        .get("result")
        .and_then(|result| result.get("value"))
        .cloned()
        .unwrap_or(Value::Null);
    let (page_width, page_height, named) = inspected(&value)?;
    let (picture, width, height) = picture(channel, page_width, page_height)?;
    let mut elements = Vec::new();
    let mut unmatched_names = Vec::new();
    for (name, actionable, box_) in named {
        let Some(selector) = selector(&name) else {
            unmatched_names.push(Skipped {
                name: name.chars().take(64).collect(),
                why: "its `data-test` name holds a character other than a letter, a digit, `-` or `_`, or is longer than 64".to_owned(),
            });
            continue;
        };
        let Some(region) = region(box_, width, height) else {
            unmatched_names.push(Skipped {
                name,
                why: "it has no size, or lies outside the picture".to_owned(),
            });
            continue;
        };
        let requests = if actionable {
            channel.load(&url, LONGEST)?;
            // The selector holds only letters, digits, `-`, `_`, `[`, `=`, `]` and `"`.
            let click = format!(
                "(() => {{ const element = document.querySelector('{selector}'); if (element) element.click(); return element !== null; }})()"
            );
            channel.log.clear();
            channel.call_page(
                "Runtime.evaluate",
                &json!({"expression": click, "returnByValue": true, "userGesture": true}),
            )?;
            channel.quiet(QUIET, LONGEST)?;
            Some(channel.answered())
        } else {
            None
        };
        elements.push((name, region, requests));
    }
    Ok(Page {
        route: format!("GET {path}"),
        picture,
        width,
        height,
        elements,
        unmatched_names,
    })
}

/// The picture of the whole page, as wide as the window and at most [`TALLEST`] high, with
/// only the chunks that hold pixels, and its size, checked against the page's.
fn picture(
    channel: &mut Channel,
    page_width: f64,
    page_height: f64,
) -> Result<(Vec<u8>, u32, u32), Refusal> {
    let clip_width = page_width.min(f64::from(WIDTH)).max(1.0);
    let clip_height = page_height.min(f64::from(TALLEST)).max(1.0);
    let shot = channel.call_page(
        "Page.captureScreenshot",
        &json!({
            "format": "png",
            "captureBeyondViewport": true,
            "clip": {"x": 0, "y": 0, "width": clip_width, "height": clip_height, "scale": 1},
        }),
    )?;
    let data = shot
        .get("data")
        .and_then(Value::as_str)
        .ok_or_else(|| Refusal::Failed("The browser gave no picture.".to_owned()))?;
    let png = base64(data)
        .ok_or_else(|| Refusal::Failed("The picture the browser gave is not base64.".to_owned()))?;
    let (picture, width, height) = pixels_only(&png).map_err(|why| {
        Refusal::Failed(format!("The picture the browser gave is refused: {why}."))
    })?;
    let expected_width = (clip_width * f64::from(SCALE)).round();
    if (f64::from(width) - expected_width).abs() > f64::from(SCALE) * 2.0
        || f64::from(height) > f64::from(TALLEST * SCALE) + 4.0
    {
        return Err(Refusal::Failed(format!(
            "The picture the browser gave is {width} by {height} pixels, and a page {clip_width} wide gives one {expected_width} wide."
        )));
    }
    Ok((picture, width, height))
}

/// The name of the browser from what `Browser.getVersion` gives, such as
/// `HeadlessChrome/157.0.8103.50`, when it is a headless Chromium at least [`OLDEST`].
fn browser_name(product: &str) -> Result<String, Refusal> {
    let plain = !product.is_empty()
        && product.len() <= 64
        && product
            .chars()
            .all(|c| c.is_ascii_alphanumeric() || c == '/' || c == '.');
    let major = product
        .split_once('/')
        .and_then(|(_, version)| version.split('.').next())
        .and_then(|major| major.parse::<u32>().ok());
    match major {
        Some(major) if plain && product.starts_with("HeadlessChrome/") && major >= OLDEST => {
            Ok(product.to_owned())
        }
        _ => Err(Refusal::Unreadable(format!(
            "The browser names itself `{}`, and a capture drives the headless shell of Chrome for Testing {OLDEST} or newer. Install it with `{INSTALL}`.",
            product.chars().take(64).collect::<String>()
        ))),
    }
}

/// The size of the page and its named elements from what the script in the page gave:
/// each name, whether a click acts on it, and its box.
#[allow(clippy::type_complexity)]
fn inspected(value: &Value) -> Result<(f64, f64, Vec<(String, bool, [f64; 4])>), Refusal> {
    let number = |value: &Value, key: &str| {
        value
            .get(key)
            .and_then(Value::as_f64)
            .filter(|number| number.is_finite() && *number >= -1e7 && *number <= 1e7)
    };
    let bad = || {
        Refusal::Failed(
            "The page gave its size and elements in a form that is not the script's.".to_owned(),
        )
    };
    let width = number(value, "width").ok_or_else(bad)?;
    let height = number(value, "height").ok_or_else(bad)?;
    let mut elements = Vec::new();
    for element in value
        .get("elements")
        .and_then(Value::as_array)
        .ok_or_else(bad)?
        .iter()
        .take(1000)
    {
        let name = element
            .get("name")
            .and_then(Value::as_str)
            .ok_or_else(bad)?
            .chars()
            .take(65)
            .collect();
        let actionable = element
            .get("actionable")
            .and_then(Value::as_bool)
            .unwrap_or(false);
        let box_ = [
            number(element, "x").ok_or_else(bad)?,
            number(element, "y").ok_or_else(bad)?,
            number(element, "width").ok_or_else(bad)?,
            number(element, "height").ok_or_else(bad)?,
        ];
        elements.push((name, actionable, box_));
    }
    Ok((width, height, elements))
}

/// The region in the picture's pixels of a box in the page's: scaled, rounded outward and
/// clipped to the picture, or `None` when nothing of it is left.
///
/// ```
/// use lcl_discover::explore::capture::region;
/// assert_eq!(region([10.25, 20.0, 100.0, 40.5], 2560, 1600), Some([20, 40, 201, 81]));
/// assert_eq!(region([1270.0, 0.0, 100.0, 10.0], 2560, 1600), Some([2540, 0, 20, 20]));
/// assert_eq!(region([0.0, 0.0, 0.0, 10.0], 2560, 1600), None);
/// assert_eq!(region([0.0, 900.0, 10.0, 10.0], 2560, 1600), None);
/// ```
#[must_use]
pub fn region(box_: [f64; 4], width: u32, height: u32) -> Option<[u32; 4]> {
    let [x, y, w, h] = box_;
    if !(w > 0.0 && h > 0.0) {
        return None;
    }
    let scale = f64::from(SCALE);
    let left = (x * scale).floor().max(0.0);
    let top = (y * scale).floor().max(0.0);
    let right = ((x + w) * scale).ceil().min(f64::from(width));
    let bottom = ((y + h) * scale).ceil().min(f64::from(height));
    if right <= left || bottom <= top {
        return None;
    }
    #[allow(clippy::cast_possible_truncation, clippy::cast_sign_loss)]
    let whole = |value: f64| value as u32;
    Some([
        whole(left),
        whole(top),
        whole(right - left),
        whole(bottom - top),
    ])
}

/// What the records of a capture are made from: the layer's operations, the entities that
/// cite them, the files of the copy, and the identifiers already taken.
struct Recorder<'a> {
    interfaces: Vec<(&'a str, &'a str)>,
    citations: Vec<(&'a str, &'a [String])>,
    files: Vec<(String, String)>,
    tests: BTreeSet<&'a str>,
    taken: BTreeSet<&'a str>,
    ids: BTreeSet<String>,
    skipped: Vec<Skipped>,
    unmatched: usize,
}

impl<'a> Recorder<'a> {
    fn new(previous: &'a Previous, copy: &Path) -> Self {
        let earlier: BTreeSet<&str> = previous.captures().iter().map(|(id, _)| *id).collect();
        Self {
            interfaces: previous.interfaces(),
            citations: previous.citations(),
            files: text_files(copy),
            tests: previous
                .tests()
                .iter()
                .map(|(_, path, _, _)| *path)
                .collect(),
            taken: previous
                .ids()
                .iter()
                .map(String::as_str)
                .filter(|id| !earlier.contains(id))
                .collect(),
            ids: BTreeSet::new(),
            skipped: Vec::new(),
            unmatched: 0,
        }
    }

    /// The entities that cite `operation`, through a record of kind `interface`.
    fn citing(&self, operation: &str) -> Vec<String> {
        let records: Vec<&str> = self
            .interfaces
            .iter()
            .filter(|(_, written)| *written == operation)
            .map(|(id, _)| *id)
            .collect();
        self.citations
            .iter()
            .filter(|(_, cited)| cited.iter().any(|id| records.contains(&id.as_str())))
            .map(|(entity, _)| (*entity).to_owned())
            .collect()
    }

    /// A new identifier from `base`.
    fn id(&mut self, base: &str) -> String {
        let id = fresh(base, &self.taken, &self.ids);
        self.ids.insert(id.clone());
        id
    }

    /// The record of a clicked element, or `None` when it is left out, with why.
    fn element(
        &mut self,
        page: &str,
        route: &str,
        image: &str,
        (name, region, requests): Element,
    ) -> Option<Seen> {
        let requests = requests?;
        let operations: Vec<&str> = self
            .interfaces
            .iter()
            .map(|(_, operation)| *operation)
            .collect();
        let (seen, missed) = sent(&requests, &operations);
        self.unmatched += missed;
        let why = if seen.is_empty() && requests.is_empty() {
            Some("a click on it sent no request that got an answer".to_owned())
        } else if seen.is_empty() {
            Some("what a click on it sent matches no operation of the layer".to_owned())
        } else {
            None
        };
        if let Some(why) = why {
            self.skipped.push(Skipped { name, why });
            return None;
        }
        let path = match holder(&self.files, &self.tests, &name) {
            Ok(path) => path,
            Err(why) => {
                self.skipped.push(Skipped { name, why });
                return None;
            }
        };
        let mut cited_by: Vec<String> = Vec::new();
        for entity in seen.iter().flat_map(|operation| self.citing(operation)) {
            if !cited_by.contains(&entity) {
                cited_by.push(entity);
            }
        }
        if cited_by.is_empty() {
            self.skipped.push(Skipped {
                name,
                why: "no entity of the layer cites the operations it sent".to_owned(),
            });
            return None;
        }
        let element = crate::names::identifier(&name).unwrap_or_else(|| "element".to_owned());
        Some(Seen {
            id: self.id(&format!("capture-{page}-{element}")),
            route: route.to_owned(),
            selector: selector(&name),
            region,
            requests: seen,
            path,
            image: image.to_owned(),
            cited_by,
        })
    }

    /// The records of one page, and its picture when a record names it: each clicked
    /// element, and the page itself when an entity cites its route and one file holds the
    /// names of its records.
    fn page(&mut self, page: Page, pictures: &str) -> (Vec<Seen>, Option<Picture>) {
        let name = crate::names::identifier(page.route.trim_start_matches("GET "))
            .unwrap_or_else(|| "root".to_owned());
        let image = format!("{pictures}/{name}.png");
        self.skipped.extend(page.unmatched_names);
        let mut seen: Vec<Seen> = Vec::new();
        for element in page.elements {
            if let Some(record) = self.element(&name, &page.route, &image, element) {
                seen.push(record);
            }
        }
        let holders: BTreeSet<&str> = seen.iter().map(|record| record.path.as_str()).collect();
        let citing = self.citing(&page.route);
        if let ([holder], false) = (
            holders.into_iter().collect::<Vec<_>>().as_slice(),
            citing.is_empty(),
        ) {
            let holder = (*holder).to_owned();
            let record = Seen {
                id: self.id(&format!("capture-{name}")),
                route: page.route.clone(),
                selector: None,
                region: [0, 0, page.width, page.height],
                requests: Vec::new(),
                path: holder,
                image: image.clone(),
                cited_by: citing,
            };
            seen.insert(0, record);
        }
        let picture = (!seen.is_empty()).then_some(Picture {
            path: image,
            bytes: page.picture,
            route: page.route,
            width: page.width,
            height: page.height,
        });
        (seen, picture)
    }
}

/// The records and the layer from what the browser saw.
fn write_layer(
    previous: &Previous,
    browser: String,
    pages: Vec<Page>,
    blocked: usize,
    copy: &Path,
    request: &Request,
    sandbox: Kind,
) -> Result<Captured, Refusal> {
    let mut recorder = Recorder::new(previous, copy);
    let mut seen = Vec::new();
    let mut pictures = Vec::new();
    for page in pages {
        let (records, picture) = recorder.page(page, &request.pictures);
        seen.extend(records);
        pictures.extend(picture);
    }
    let note = format!(
        "Seen by {browser} in a sandbox, at {WIDTH} by {HEIGHT} pixels of the page, {SCALE} pixels of the picture to one."
    );
    scan(&seen, &note)?;
    let used: BTreeSet<&str> = pictures
        .iter()
        .map(|picture| picture.path.as_str())
        .collect();
    let removed: Vec<String> = previous
        .captures()
        .iter()
        .filter_map(|(_, image)| *image)
        .filter(|image| {
            !used.contains(image) && image.starts_with(&format!("{}/", request.pictures))
        })
        .map(str::to_owned)
        .collect::<BTreeSet<_>>()
        .into_iter()
        .collect();
    let layer = rewrite(previous, &seen, &note)?;
    Ok(Captured {
        layer,
        browser,
        sandbox,
        pictures,
        seen,
        removed,
        skipped: recorder.skipped,
        unmatched: recorder.unmatched,
        blocked,
    })
}

/// The operations of `operations` that `requests` matched, each once, in the order first
/// sent, and how many requests matched none.
fn sent(requests: &[(String, String)], operations: &[&str]) -> (Vec<String>, usize) {
    let mut seen: Vec<String> = Vec::new();
    let mut missed = 0;
    for (method, path) in requests {
        match matched(operations, method, path) {
            Some(at) => {
                let operation = operations[at].to_owned();
                if !seen.contains(&operation) {
                    seen.push(operation);
                }
            }
            None => missed += 1,
        }
    }
    (seen, missed)
}

/// Refuse to write a record any of whose texts looks like a secret.
fn scan(seen: &[Seen], note: &str) -> Result<(), Refusal> {
    let texts = seen
        .iter()
        .flat_map(|seen| {
            [&seen.id, &seen.path, &seen.image]
                .into_iter()
                .chain(seen.selector.iter())
                .chain(seen.requests.iter())
                .map(String::as_str)
        })
        .chain(std::iter::once(note));
    for text in texts {
        if let Some(kind) = secrets::found(text) {
            return Err(Refusal::Failed(format!(
                "A text the capture would write looks like {kind}, and nothing was written."
            )));
        }
    }
    Ok(())
}

/// An identifier from `base` that no other object of the layer and no record of this capture
/// has: `base`, else `base-2`, `base-3`…
fn fresh(base: &str, taken: &BTreeSet<&str>, ids: &BTreeSet<String>) -> String {
    let free = |id: &str| !taken.contains(id) && !ids.contains(id);
    if free(base) {
        return base.to_owned();
    }
    (2..100_000)
        .map(|number| format!("{base}-{number}"))
        .find(|id| free(id))
        .unwrap_or_else(|| base.to_owned())
}

/// The text files of the copy, by their path from its root: at most 5,000, each at most
/// 1 MiB, outside `node_modules`.
fn text_files(copy: &Path) -> Vec<(String, String)> {
    let mut found = Vec::new();
    let mut folders = vec![copy.to_path_buf()];
    while let Some(folder) = folders.pop() {
        let Ok(entries) = fs::read_dir(&folder) else {
            continue;
        };
        let mut entries: Vec<_> = entries.flatten().collect();
        entries.sort_by_key(std::fs::DirEntry::file_name);
        for entry in entries {
            if found.len() >= 5000 {
                return found;
            }
            let Ok(kind) = entry.file_type() else {
                continue;
            };
            let path = entry.path();
            if kind.is_dir() && entry.file_name() != "node_modules" {
                folders.push(path);
            } else if kind.is_file()
                && let Some(text) = read_small(&path, 1024 * 1024)
                && let Ok(relative) = path.strip_prefix(copy)
            {
                let relative = relative
                    .components()
                    .map(|part| part.as_os_str().to_string_lossy().into_owned())
                    .collect::<Vec<_>>()
                    .join("/");
                found.push((relative, text));
            }
        }
    }
    found.sort();
    found
}

/// The one file whose text holds the `data-test` name `name`, written `data-test="<name>"`,
/// `data-test='<name>'` or `data-test=<name>`, tests left out: a test that names an element
/// to reach it does not hold it. A test is a file a record of kind `test` of the layer
/// names, or one whose name has `.test.` or `.spec.`.
fn holder(
    files: &[(String, String)],
    tests: &BTreeSet<&str>,
    name: &str,
) -> Result<String, String> {
    let written = [
        format!("data-test=\"{name}\""),
        format!("data-test='{name}'"),
        format!("data-test={name}"),
    ];
    let holders: Vec<&str> = files
        .iter()
        .filter(|(path, _)| {
            let file = path.rsplit('/').next().unwrap_or(path);
            !tests.contains(path.as_str()) && !file.contains(".test.") && !file.contains(".spec.")
        })
        .filter(|(_, text)| {
            written.iter().any(|form| {
                text.match_indices(form.as_str()).any(|(at, _)| {
                    text[at + form.len()..].chars().next().is_none_or(|next| {
                        !(next.is_ascii_alphanumeric() || next == '-' || next == '_')
                    })
                })
            })
        })
        .map(|(path, _)| path.as_str())
        .collect();
    match holders.as_slice() {
        [one] => Ok((*one).to_owned()),
        [] => Err("no file of the repository holds its `data-test` name".to_owned()),
        many => Err(format!(
            "{} files of the repository hold its `data-test` name, and a record names one",
            many.len()
        )),
    }
}

/// The layer with every earlier record of kind `capture` and its citations removed and the
/// records of `seen` added and cited, by one transaction of the compiler.
fn rewrite(previous: &Previous, seen: &[Seen], note: &str) -> Result<String, Refusal> {
    use lcl::transaction::{Operation, Transaction, Value as Written, apply};
    let earlier: BTreeSet<&str> = previous.captures().iter().map(|(id, _)| *id).collect();
    let mut operations = Vec::new();
    let mut lists: BTreeMap<&str, Vec<String>> = BTreeMap::new();
    for (entity, cited) in previous.citations() {
        let kept: Vec<String> = cited
            .iter()
            .filter(|id| !earlier.contains(id.as_str()))
            .cloned()
            .collect();
        let mut list = kept;
        for record in seen
            .iter()
            .filter(|seen| seen.cited_by.iter().any(|e| e == entity))
        {
            list.push(record.id.clone());
        }
        if list.as_slice() != cited {
            lists.insert(entity, list);
        }
    }
    for id in &earlier {
        operations.push(Operation::remove(&format!("evidence/{id}")));
    }
    for record in seen {
        operations.push(Operation::add(
            "evidence",
            Written::source(&written(previous, record, note)),
        ));
    }
    for (entity, list) in &lists {
        operations.push(Operation::set(
            &format!("model/entities/{entity}/evidence"),
            Written::source(&format!("[{}]", list.join(", "))),
        ));
    }
    if operations.is_empty() {
        return Ok(previous.layer().to_owned());
    }
    apply(previous.layer(), &Transaction::new(operations))
        .map(|applied| applied.source)
        .map_err(|error| {
            Refusal::Unreadable(format!(
                "The layer is not written as discovery writes it, and its captures cannot be rewritten: {error:?}. Regenerate it with `discover --regenerate`."
            ))
        })
}

/// A record of kind `capture` written as a mapping of LCL.
fn written(previous: &Previous, record: &Seen, note: &str) -> String {
    let quoted = |text: &str| serde_json::to_string(text).unwrap_or_default();
    let mut text = format!(
        "{{id: {}, kind: capture, claim: observed, repository: {}, path: {}, image: {}, route: {}",
        record.id,
        previous.repository(),
        quoted(&record.path),
        quoted(&record.image),
        quoted(&record.route),
    );
    if let Some(selector) = &record.selector {
        let _ = write!(text, ", selector: {}", quoted(selector));
    }
    let [x, y, w, h] = record.region;
    let _ = write!(text, ", region: [{x}, {y}, {w}, {h}]");
    if !record.requests.is_empty() {
        let requests: Vec<String> = record.requests.iter().map(|r| quoted(r)).collect();
        let _ = write!(text, ", requests: [{}]", requests.join(", "));
    }
    let _ = write!(text, ", note: {}}}", quoted(note));
    text
}

/// One message of the protocol.
enum Message {
    Json(Value),
    Closed(String),
}

/// A request the page sent, as the browser reported it.
struct Sent {
    id: String,
    method: String,
    url: String,
    kind: String,
    answered: bool,
    done: bool,
}

/// The protocol with the browser, through the launcher's input and output.
struct Channel {
    input: ChildStdin,
    messages: Receiver<Message>,
    next: u64,
    origin: String,
    session: Option<String>,
    deadline: Instant,
    log: Vec<Sent>,
    loaded: bool,
    last: Instant,
    blocked: usize,
}

impl Channel {
    fn new(
        input: ChildStdin,
        output: std::process::ChildStdout,
        origin: &str,
        deadline: Instant,
    ) -> Self {
        let (sender, messages) = mpsc::channel();
        std::thread::spawn(move || read_messages(output, &sender));
        Self {
            input,
            messages,
            next: 0,
            origin: origin.to_owned(),
            session: None,
            deadline,
            log: Vec::new(),
            loaded: false,
            last: Instant::now(),
            blocked: 0,
        }
    }

    /// Send a command, and return its id.
    fn send(
        &mut self,
        method: &str,
        params: &Value,
        session: Option<&str>,
    ) -> Result<u64, Refusal> {
        self.next += 1;
        let mut message = json!({"id": self.next, "method": method, "params": params});
        if let Some(session) = session {
            message["sessionId"] = json!(session);
        }
        let mut bytes = serde_json::to_vec(&message).unwrap_or_default();
        bytes.push(0);
        self.input
            .write_all(&bytes)
            .and_then(|()| self.input.flush())
            .map_err(|error| Refusal::Failed(format!("The browser stopped reading: {error}.")))?;
        Ok(self.next)
    }

    /// Send a command to the browser, or to its page with `session`, and wait for its answer,
    /// handling every event that comes before it.
    fn call(
        &mut self,
        method: &str,
        params: &Value,
        session: Option<&str>,
    ) -> Result<Value, Refusal> {
        let id = self.send(method, params, session)?;
        loop {
            let message = self.receive(self.deadline)?;
            let Some(message) = message else {
                return Err(Refusal::Failed(format!(
                    "The capture ran past its limit of time while the browser answered `{method}`, and was stopped."
                )));
            };
            if message.get("id").and_then(Value::as_u64) == Some(id) {
                if let Some(error) = message.get("error") {
                    let said = error
                        .get("message")
                        .and_then(Value::as_str)
                        .unwrap_or("no reason")
                        .chars()
                        .take(200)
                        .collect::<String>();
                    return Err(Refusal::Failed(format!(
                        "The browser refused `{method}`: {said}."
                    )));
                }
                return Ok(message.get("result").cloned().unwrap_or(Value::Null));
            }
            self.event(&message)?;
        }
    }

    fn call_page(&mut self, method: &str, params: &Value) -> Result<Value, Refusal> {
        let session = self.session.clone();
        self.call(method, params, session.as_deref())
    }

    /// The next message before `until`, or `None` when none came.
    fn receive(&mut self, until: Instant) -> Result<Option<Value>, Refusal> {
        let until = until.min(self.deadline);
        let wait = until.saturating_duration_since(Instant::now());
        match self.messages.recv_timeout(wait) {
            Ok(Message::Json(value)) => Ok(Some(value)),
            Ok(Message::Closed(why)) => Err(Refusal::Failed(why)),
            Err(RecvTimeoutError::Timeout) => Ok(None),
            Err(RecvTimeoutError::Disconnected) => Err(Refusal::Failed(
                "The browser closed the protocol.".to_owned(),
            )),
        }
    }

    /// Handle an event: let a request to the application through and refuse any other, and
    /// keep the log of the requests and whether the page loaded.
    fn event(&mut self, message: &Value) -> Result<(), Refusal> {
        let Some(method) = message.get("method").and_then(Value::as_str) else {
            return Ok(());
        };
        let params = message.get("params").cloned().unwrap_or(Value::Null);
        let text = |key: &str| {
            params
                .get(key)
                .and_then(Value::as_str)
                .unwrap_or_default()
                .to_owned()
        };
        match method {
            "Fetch.requestPaused" => {
                let id = text("requestId");
                let url = params
                    .get("request")
                    .and_then(|request| request.get("url"))
                    .and_then(Value::as_str)
                    .unwrap_or_default();
                let session = self.session.clone();
                if same_origin(url, &self.origin) {
                    self.send(
                        "Fetch.continueRequest",
                        &json!({"requestId": id}),
                        session.as_deref(),
                    )?;
                } else {
                    self.blocked += 1;
                    self.send(
                        "Fetch.failRequest",
                        &json!({"requestId": id, "errorReason": "BlockedByClient"}),
                        session.as_deref(),
                    )?;
                }
            }
            "Network.requestWillBeSent" => {
                let request = params.get("request").cloned().unwrap_or(Value::Null);
                let field = |key: &str| {
                    request
                        .get(key)
                        .and_then(Value::as_str)
                        .unwrap_or_default()
                        .chars()
                        .take(4096)
                        .collect::<String>()
                };
                if self.log.len() < 10_000 {
                    self.log.push(Sent {
                        id: text("requestId"),
                        method: field("method"),
                        url: field("url"),
                        kind: text("type"),
                        answered: false,
                        done: false,
                    });
                }
                self.last = Instant::now();
            }
            "Network.responseReceived" => {
                let id = text("requestId");
                for sent in self.log.iter_mut().filter(|sent| sent.id == id) {
                    sent.answered = true;
                }
                self.last = Instant::now();
            }
            "Network.loadingFinished" | "Network.loadingFailed" => {
                let id = text("requestId");
                for sent in self.log.iter_mut().filter(|sent| sent.id == id) {
                    sent.done = true;
                }
                self.last = Instant::now();
            }
            "Page.loadEventFired" => self.loaded = true,
            _ => {}
        }
        Ok(())
    }

    /// Load `url` in the page, trying again while the application is not listening yet, for
    /// at most `starting`, then wait until it loaded and fell quiet.
    fn load(&mut self, url: &str, starting: Duration) -> Result<(), Refusal> {
        let until = Instant::now() + starting;
        loop {
            self.loaded = false;
            let answer = self.call_page("Page.navigate", &json!({"url": url}))?;
            match answer.get("errorText").and_then(Value::as_str) {
                None | Some("") => break,
                Some(error) => {
                    if Instant::now() >= until {
                        return Err(Refusal::Failed(format!(
                            "The application did not answer `{}` in {} seconds: the browser said {}.",
                            url.trim_start_matches(&self.origin),
                            starting.as_secs(),
                            error.chars().take(100).collect::<String>()
                        )));
                    }
                    self.pause(Duration::from_millis(200))?;
                }
            }
        }
        let until = Instant::now() + LONGEST;
        while !self.loaded {
            match self.receive(until)? {
                Some(message) => self.event(&message)?,
                None => {
                    return Err(Refusal::Failed(format!(
                        "The page `{}` did not finish loading in {} seconds.",
                        url.trim_start_matches(&self.origin),
                        LONGEST.as_secs()
                    )));
                }
            }
        }
        self.quiet(QUIET, LONGEST)
    }

    /// Handle events for `time`.
    fn pause(&mut self, time: Duration) -> Result<(), Refusal> {
        let until = Instant::now() + time;
        while let Some(message) = self.receive(until)? {
            self.event(&message)?;
        }
        Ok(())
    }

    /// Handle events until no request is open and none started for `quiet`, or `longest`
    /// passed.
    fn quiet(&mut self, quiet: Duration, longest: Duration) -> Result<(), Refusal> {
        let end = Instant::now() + longest;
        self.last = Instant::now();
        loop {
            let open = self.log.iter().any(|sent| !sent.done);
            if (!open && self.last.elapsed() >= quiet) || Instant::now() >= end {
                return Ok(());
            }
            let step = (Instant::now() + Duration::from_millis(50)).min(end);
            if let Some(message) = self.receive(step)? {
                self.event(&message)?;
            }
        }
    }

    /// The requests of the log that the application answered, by method and path, in the
    /// order they were sent: those a script or a form sent, not the page's own files.
    fn answered(&self) -> Vec<(String, String)> {
        self.log
            .iter()
            .filter(|sent| {
                sent.answered && matches!(sent.kind.as_str(), "Fetch" | "XHR" | "Document")
            })
            .filter(|sent| same_origin(&sent.url, &self.origin))
            .map(|sent| {
                let path = sent.url[self.origin.len()..].to_owned();
                let path = if path.is_empty() {
                    "/".to_owned()
                } else {
                    path
                };
                (sent.method.clone(), path)
            })
            .collect()
    }
}

/// True when `url` is of `origin`: the origin itself, or followed by `/`, `?` or `#`.
fn same_origin(url: &str, origin: &str) -> bool {
    url.strip_prefix(origin)
        .is_some_and(|rest| rest.is_empty() || rest.starts_with(['/', '?', '#']))
}

/// Read the messages of the protocol, each ended by a zero byte, and send them on; a message
/// past [`MOST_MESSAGE`] or a protocol past [`MOST_TOTAL`] closes it.
fn read_messages(mut output: std::process::ChildStdout, sender: &mpsc::Sender<Message>) {
    let mut buffer: Vec<u8> = Vec::new();
    let mut chunk = vec![0u8; 64 * 1024];
    let mut total = 0usize;
    loop {
        let read = match output.read(&mut chunk) {
            Ok(0) | Err(_) => {
                let _ = sender.send(Message::Closed(
                    "The browser closed the protocol.".to_owned(),
                ));
                return;
            }
            Ok(read) => read,
        };
        total += read;
        if total > MOST_TOTAL {
            let _ = sender.send(Message::Closed(format!(
                "The browser sent more than {} MiB, the limit of a capture.",
                MOST_TOTAL / (1024 * 1024)
            )));
            return;
        }
        let mut start = 0;
        for (at, byte) in chunk[..read].iter().enumerate() {
            if *byte == 0 {
                buffer.extend_from_slice(&chunk[start..at]);
                start = at + 1;
                let message = std::mem::take(&mut buffer);
                if let Ok(value) = serde_json::from_slice::<Value>(&message)
                    && sender.send(Message::Json(value)).is_err()
                {
                    return;
                }
            }
        }
        buffer.extend_from_slice(&chunk[start..read]);
        if buffer.len() > MOST_MESSAGE {
            let _ = sender.send(Message::Closed(format!(
                "The browser sent a message of more than {} MiB, the limit of one.",
                MOST_MESSAGE / (1024 * 1024)
            )));
            return;
        }
    }
}

/// The bytes of a text in base64, or `None` when it is not base64.
///
/// ```
/// use lcl_discover::explore::capture::base64;
/// assert_eq!(base64("aGVsbG8=").as_deref(), Some(&b"hello"[..]));
/// assert_eq!(base64("aGVsbG8"), None);
/// ```
#[must_use]
pub fn base64(text: &str) -> Option<Vec<u8>> {
    let bytes = text.as_bytes();
    if !bytes.len().is_multiple_of(4) {
        return None;
    }
    let value = |byte: u8| -> Option<u32> {
        match byte {
            b'A'..=b'Z' => Some(u32::from(byte - b'A')),
            b'a'..=b'z' => Some(u32::from(byte - b'a') + 26),
            b'0'..=b'9' => Some(u32::from(byte - b'0') + 52),
            b'+' => Some(62),
            b'/' => Some(63),
            _ => None,
        }
    };
    let mut out = Vec::with_capacity(bytes.len() / 4 * 3);
    for (index, group) in bytes.chunks(4).enumerate() {
        let last = index + 1 == bytes.len() / 4;
        let padding = group.iter().rev().take_while(|byte| **byte == b'=').count();
        if padding > 2 || (padding > 0 && !last) {
            return None;
        }
        let mut word = 0u32;
        for byte in &group[..4 - padding] {
            word = (word << 6) | value(*byte)?;
        }
        word <<= 6 * padding;
        let [_, first, second, third] = word.to_be_bytes();
        out.extend_from_slice(&[first, second, third][..3 - padding]);
    }
    Some(out)
}

/// A PNG with only the chunks that hold its pixels, `IHDR`, `PLTE`, `IDAT` and `IEND`, and
/// its width and height: a text chunk, or any other, does not pass.
///
/// ```
/// use lcl_discover::explore::capture::pixels_only;
/// let chunk = |kind: &[u8], data: &[u8]| {
///     let mut bytes = (data.len() as u32).to_be_bytes().to_vec();
///     bytes.extend_from_slice(kind);
///     bytes.extend_from_slice(data);
///     bytes.extend_from_slice(&[0, 0, 0, 0]);
///     bytes
/// };
/// let mut png = b"\x89PNG\r\n\x1a\n".to_vec();
/// png.extend(chunk(b"IHDR", &[0, 0, 0, 2, 0, 0, 0, 3, 8, 6, 0, 0, 0]));
/// png.extend(chunk(b"tEXt", b"Comment\0lccanary_7f3a"));
/// png.extend(chunk(b"IDAT", &[1, 2, 3]));
/// png.extend(chunk(b"IEND", &[]));
/// let (kept, width, height) = pixels_only(&png).unwrap();
/// assert_eq!((width, height), (2, 3));
/// assert!(!kept.windows(4).any(|w| w == b"tEXt"));
/// assert!(kept.ends_with(b"IEND\0\0\0\0"));
/// assert!(pixels_only(b"GIF89a").is_err());
/// ```
///
/// # Errors
///
/// Why the bytes are not a PNG this keeps.
pub fn pixels_only(bytes: &[u8]) -> Result<(Vec<u8>, u32, u32), String> {
    const SIGNATURE: &[u8] = b"\x89PNG\r\n\x1a\n";
    if bytes.len() > MOST_MESSAGE {
        return Err("it is larger than a picture may be".to_owned());
    }
    let mut rest = bytes
        .strip_prefix(SIGNATURE)
        .ok_or_else(|| "it is not a PNG".to_owned())?;
    let mut kept = SIGNATURE.to_vec();
    let mut size = None;
    loop {
        if rest.len() < 12 {
            return Err("it ends before its last chunk".to_owned());
        }
        let length = u32::from_be_bytes([rest[0], rest[1], rest[2], rest[3]]) as usize;
        let kind = &rest[4..8];
        let whole = length
            .checked_add(12)
            .filter(|whole| *whole <= rest.len())
            .ok_or_else(|| "a chunk is longer than the file".to_owned())?;
        let chunk = &rest[..whole];
        match kind {
            b"IHDR" => {
                if size.is_some() || length != 13 {
                    return Err("its header is not one of 13 bytes, first".to_owned());
                }
                let data = &chunk[8..21];
                let width = u32::from_be_bytes([data[0], data[1], data[2], data[3]]);
                let height = u32::from_be_bytes([data[4], data[5], data[6], data[7]]);
                if width == 0 || height == 0 || width > 32_768 || height > 32_768 {
                    return Err(format!("it is {width} by {height} pixels"));
                }
                size = Some((width, height));
                kept.extend_from_slice(chunk);
            }
            _ if size.is_none() => return Err("its first chunk is not its header".to_owned()),
            b"PLTE" | b"IDAT" => kept.extend_from_slice(chunk),
            b"IEND" => {
                kept.extend_from_slice(chunk);
                let (width, height) = size.unwrap_or((0, 0));
                return Ok((kept, width, height));
            }
            _ => {}
        }
        rest = &rest[whole..];
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn literal_parts_win_over_parameters() {
        let operations = ["GET /payments/{id}", "GET /payments/new"];
        assert_eq!(matched(&operations, "GET", "/payments/new"), Some(1));
        assert_eq!(matched(&operations, "GET", "/payments/p_1"), Some(0));
        assert_eq!(
            matched(&operations, "GET", "/payments/"),
            None,
            "a parameter is not empty"
        );
        assert_eq!(matched(&operations, "GET", "/payments/p_1/x"), None);
    }

    #[test]
    fn only_the_application_s_own_address_is_its_origin() {
        let origin = "http://127.0.0.1:4000";
        assert!(same_origin("http://127.0.0.1:4000/payments", origin));
        assert!(same_origin("http://127.0.0.1:4000", origin));
        assert!(!same_origin("http://127.0.0.1:40001/payments", origin));
        assert!(!same_origin("http://127.0.0.1:4000.evil.test/", origin));
        assert!(!same_origin("https://example.com/", origin));
    }

    #[test]
    fn only_a_headless_chromium_new_enough_is_driven() {
        assert_eq!(
            browser_name("HeadlessChrome/157.0.8103.50").unwrap(),
            "HeadlessChrome/157.0.8103.50"
        );
        assert!(browser_name("Chrome/157.0.8103.50").is_err());
        assert!(browser_name("HeadlessChrome/119.0.1").is_err());
        assert!(browser_name("HeadlessChrome/157 lccanary_x").is_err());
    }

    #[test]
    fn a_name_is_found_in_the_one_file_that_holds_it() {
        let files = vec![
            (
                "src/page.ts".to_owned(),
                "<button data-test=\"pay\">".to_owned(),
            ),
            (
                "src/other.ts".to_owned(),
                "<b data-test=\"payment\">".to_owned(),
            ),
        ];
        let none = BTreeSet::new();
        assert_eq!(holder(&files, &none, "pay").unwrap(), "src/page.ts");
        assert!(holder(&files, &none, "card").is_err());
        let twice = vec![
            ("a.ts".to_owned(), "data-test=pay ".to_owned()),
            ("b.ts".to_owned(), "data-test='pay'".to_owned()),
        ];
        assert!(
            holder(&twice, &none, "pay")
                .unwrap_err()
                .starts_with("2 files")
        );
        let with_a_test = vec![
            ("src/page.ts".to_owned(), "data-test=\"pay\"".to_owned()),
            (
                "test/http.test.ts".to_owned(),
                "data-test=\"pay\"".to_owned(),
            ),
            ("checks/page.ts".to_owned(), "data-test=\"pay\"".to_owned()),
        ];
        let tests = BTreeSet::from(["checks/page.ts"]);
        assert_eq!(holder(&with_a_test, &tests, "pay").unwrap(), "src/page.ts");
    }

    #[test]
    fn a_base64_of_every_length_decodes() {
        assert_eq!(base64("").as_deref(), Some(&b""[..]));
        assert_eq!(base64("YQ==").as_deref(), Some(&b"a"[..]));
        assert_eq!(base64("YWI=").as_deref(), Some(&b"ab"[..]));
        assert_eq!(base64("YWJj").as_deref(), Some(&b"abc"[..]));
        assert_eq!(base64("YQ==YQ=="), None, "padding only at the end");
        assert_eq!(base64("Y!=="), None);
    }
}
