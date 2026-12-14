//! The sandbox in which a repository's own code runs ([decision record 36]).
//!
//! A repository is untrusted, and running its tests runs its code. That code runs only
//! inside the sandbox of the operating system: Seatbelt (`sandbox-exec`) on macOS and
//! bubblewrap (`bwrap`) on Linux. Inside it the code reads the system's folders, the runtime
//! it was started with and its own folder, writes only its own folder, and reaches no network
//! but its own `localhost`. Its environment holds only the variables [`environment`] names.
//! Where neither sandbox is found, [`Sandbox::find`] says so and nothing is run: there is no
//! way to run the code without one.
//!
//! ```
//! use lcl_discover::sandbox::{Jail, environment};
//! use std::path::Path;
//!
//! let jail = Jail {
//!     scratch: Path::new("/tmp/lonely-chart-explore-1"),
//!     folder: Path::new("/tmp/lonely-chart-explore-1/repository"),
//!     readable: vec![Path::new("/opt/node").to_path_buf()],
//!     services: Vec::new(),
//!     moved: Vec::new(),
//!     port: None,
//! };
//! let variables = environment(&jail, Path::new("/opt/node/bin"));
//! assert!(variables.iter().any(|(name, value)| name == "HOME" && value.ends_with("/home")));
//! assert!(!variables.iter().any(|(name, _)| name == "NODE_OPTIONS"));
//! ```
//!
//! [decision record 36]: https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/decisions/0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md

use std::ffi::OsString;
use std::fmt::Write as _;
use std::path::{Path, PathBuf};
use std::process::Command;

/// The sandbox of the operating system that confines a repository's code.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Kind {
    /// Seatbelt, by `sandbox-exec`, on macOS.
    Seatbelt,
    /// Bubblewrap, by `bwrap`, on Linux.
    Bubblewrap,
}

impl Kind {
    /// Where the code finds a folder of [`Jail::moved`] bound at `inside` from `outside`.
    #[must_use]
    pub fn place<'a>(self, outside: &'a Path, inside: &'a Path) -> &'a Path {
        match self {
            Self::Seatbelt => outside,
            Self::Bubblewrap => inside,
        }
    }

    /// The name a person reads.
    #[must_use]
    pub fn name(self) -> &'static str {
        match self {
            Self::Seatbelt => "Seatbelt",
            Self::Bubblewrap => "bubblewrap",
        }
    }
}

/// A sandbox found on this machine.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Sandbox {
    kind: Kind,
    program: PathBuf,
}

/// What the code inside the sandbox may reach.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Jail<'a> {
    /// The one folder the code may write, which holds its own `HOME` and `TMPDIR`; removed
    /// after the run.
    pub scratch: &'a Path,
    /// The folder the code runs in, inside `scratch`.
    pub folder: &'a Path,
    /// The folders it may read besides the system's and `scratch`: the runtime's, and the
    /// browser's when a capture runs.
    pub readable: Vec<PathBuf>,
    /// The prefixes of the names of the services of macOS (Mach) the code may register and
    /// look up: empty for tests; for a capture, the one Chromium's processes meet through
    /// ([decision record 48]). Bubblewrap has no such services and ignores it.
    ///
    /// [decision record 48]: https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md
    pub services: Vec<String>,
    /// Folders the code may read at another place than their own: each folder outside, and
    /// where the code finds it. Bubblewrap binds it there, so that a folder in the person's
    /// home, such as a browser installed in a cache, does not make the home folder appear
    /// inside; Seatbelt cannot move a folder and lets the code read it where it is.
    pub moved: Vec<(PathBuf, PathBuf)>,
    /// The one port of `localhost` the code may listen on and reach, or `None` for any. A
    /// capture names the application's port, so that on macOS, where the loopback is the
    /// machine's, the page reaches no other service of the machine. Bubblewrap gives the
    /// code a loopback of its own and ignores it.
    pub port: Option<u16>,
}

/// Why no sandbox can be used here.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Unavailable(pub String);

impl std::fmt::Display for Unavailable {
    fn fmt(&self, f: &mut std::fmt::Formatter<'_>) -> std::fmt::Result {
        f.write_str(&self.0)
    }
}

impl std::error::Error for Unavailable {}

/// The folders of macOS that a program needs to start and that hold no person's files.
const MACOS_READABLE: &[&str] = &[
    "/usr",
    "/bin",
    "/System",
    "/private/etc",
    "/private/var/db/timezone",
    "/private/var/db/dyld",
    "/dev",
];

/// The folders of Linux bound read-only into the sandbox, when they exist.
const LINUX_READABLE: &[&str] = &[
    "/usr",
    "/bin",
    "/sbin",
    "/lib",
    "/lib64",
    "/lib32",
    "/etc/alternatives",
];

impl Sandbox {
    /// Find the sandbox of this operating system.
    ///
    /// # Errors
    ///
    /// [`Unavailable`] on a system other than macOS and Linux, or when its sandbox is not
    /// installed, with what to install.
    pub fn find() -> Result<Self, Unavailable> {
        if cfg!(target_os = "macos") {
            let program = PathBuf::from("/usr/bin/sandbox-exec");
            if program.is_file() {
                return Ok(Self {
                    kind: Kind::Seatbelt,
                    program,
                });
            }
            return Err(Unavailable(
                "`/usr/bin/sandbox-exec`, the sandbox of macOS, is missing".to_owned(),
            ));
        }
        if cfg!(target_os = "linux") {
            return match on_path("bwrap") {
                Some(program) => Ok(Self {
                    kind: Kind::Bubblewrap,
                    program,
                }),
                None => Err(Unavailable(
                    "bubblewrap is not installed: install the package `bubblewrap`".to_owned(),
                )),
            };
        }
        Err(Unavailable(
            "only macOS and Linux have a sandbox that lonely-chart drives".to_owned(),
        ))
    }

    /// Which sandbox it is.
    #[must_use]
    pub fn kind(&self) -> Kind {
        self.kind
    }

    /// The program that starts it.
    #[must_use]
    pub fn program(&self) -> &Path {
        &self.program
    }

    /// The command that runs `program` with `arguments` inside the sandbox, in `jail.folder`,
    /// with only the variables of [`environment`].
    #[must_use]
    pub fn command(&self, jail: &Jail, program: &Path, arguments: &[OsString]) -> Command {
        let bin = program.parent().unwrap_or(Path::new("/"));
        let variables = environment(jail, bin);
        let mut command = Command::new(&self.program);
        command.env_clear().current_dir(jail.folder);
        match self.kind {
            Kind::Seatbelt => {
                command.arg("-p").arg(profile(jail));
                command.envs(variables);
                command.arg(program);
            }
            Kind::Bubblewrap => {
                command.args(bubblewrap(jail, &variables));
                command.arg("--").arg(program);
            }
        }
        command.args(arguments);
        command
    }

    /// What [`Sandbox::command`] lets the code reach, written for a person: the profile of
    /// Seatbelt, or the arguments of bubblewrap one to a line.
    #[must_use]
    pub fn describe(&self, jail: &Jail) -> String {
        match self.kind {
            Kind::Seatbelt => profile(jail),
            Kind::Bubblewrap => {
                let bin = Path::new("/usr/bin");
                let mut text = String::new();
                let arguments = bubblewrap(jail, &environment(jail, bin));
                let mut iter = arguments.iter().peekable();
                while let Some(argument) = iter.next() {
                    let _ = write!(text, "{}", argument.to_string_lossy());
                    while let Some(next) = iter.peek() {
                        if next.to_string_lossy().starts_with("--") {
                            break;
                        }
                        let _ = write!(text, " {}", next.to_string_lossy());
                        iter.next();
                    }
                    text.push('\n');
                }
                text
            }
        }
    }
}

/// The variables the code inside the sandbox sees, and no other: `PATH` holds the runtime's
/// folder `bin` and the system's, `HOME` and `TMPDIR` are inside `scratch`, and the language,
/// the time zone and the colors are fixed. Every other variable of the person who runs it,
/// tokens and `NODE_OPTIONS` among them, stays outside.
#[must_use]
pub fn environment(jail: &Jail, bin: &Path) -> Vec<(String, String)> {
    vec![
        (
            "PATH".to_owned(),
            format!("{}:/usr/bin:/bin", bin.display()),
        ),
        (
            "HOME".to_owned(),
            jail.scratch.join("home").display().to_string(),
        ),
        (
            "TMPDIR".to_owned(),
            jail.scratch.join("tmp").display().to_string(),
        ),
        ("LANG".to_owned(), "C.UTF-8".to_owned()),
        ("TZ".to_owned(), "UTC".to_owned()),
        ("NO_COLOR".to_owned(), "1".to_owned()),
    ]
}

/// The profile of Seatbelt: everything denied, then the reads, the writes and the network
/// the code needs.
fn profile(jail: &Jail) -> String {
    let mut text = String::from(
        "(version 1)\n(deny default)\n(allow process-exec process-fork)\n\
         (allow signal (target same-sandbox))\n(allow process-info* (target same-sandbox))\n\
         (allow sysctl-read)\n(allow file-read-metadata)\n(allow file-read* (literal \"/\"))\n",
    );
    let mut readable: Vec<String> = MACOS_READABLE
        .iter()
        .map(|path| (*path).to_owned())
        .collect();
    readable.extend(jail.readable.iter().map(|path| path.display().to_string()));
    readable.extend(
        jail.moved
            .iter()
            .map(|(outside, _)| outside.display().to_string()),
    );
    readable.push(jail.scratch.display().to_string());
    for path in readable {
        let _ = writeln!(text, "(allow file-read* (subpath {}))", quoted(&path));
    }
    let _ = writeln!(
        text,
        "(allow file-write* (subpath {}) (literal \"/dev/null\"))",
        quoted(&jail.scratch.display().to_string())
    );
    let port = jail
        .port
        .map_or_else(|| "*".to_owned(), |port| port.to_string());
    let _ = write!(
        text,
        "(allow network-bind network-inbound (local ip \"localhost:{port}\"))\n\
         (allow network-outbound (remote ip \"localhost:{port}\"))\n"
    );
    for service in &jail.services {
        for operation in ["mach-register", "mach-lookup"] {
            let _ = writeln!(
                text,
                "(allow {operation} (global-name-prefix {}))",
                quoted(service)
            );
        }
    }
    text
}

/// A path as a string of Seatbelt's profile language.
fn quoted(path: &str) -> String {
    format!("\"{}\"", path.replace('\\', "\\\\").replace('"', "\\\""))
}

/// The arguments of bubblewrap: every namespace new, so the network is a private loopback;
/// the system and the runtime read-only; a new `/tmp`; and `scratch` the one folder written.
fn bubblewrap(jail: &Jail, variables: &[(String, String)]) -> Vec<OsString> {
    let mut arguments: Vec<OsString> = [
        "--unshare-all",
        "--die-with-parent",
        "--new-session",
        "--clearenv",
    ]
    .iter()
    .map(OsString::from)
    .collect();
    let mut bind = |flag: &str, path: &Path| {
        arguments.push(flag.into());
        arguments.push(path.into());
        arguments.push(path.into());
    };
    for path in LINUX_READABLE {
        bind("--ro-bind-try", Path::new(path));
    }
    for path in &jail.readable {
        bind("--ro-bind", path);
    }
    for (outside, inside) in &jail.moved {
        arguments.push("--ro-bind".into());
        arguments.push(outside.into());
        arguments.push(inside.into());
    }
    arguments.extend(["--proc", "/proc", "--dev", "/dev", "--tmpfs", "/tmp"].map(OsString::from));
    arguments.push("--bind".into());
    arguments.push(jail.scratch.into());
    arguments.push(jail.scratch.into());
    arguments.push("--chdir".into());
    arguments.push(jail.folder.into());
    for (name, value) in variables {
        arguments.push("--setenv".into());
        arguments.push(name.into());
        arguments.push(value.into());
    }
    arguments
}

/// The first file named `name` in a folder of the `PATH`.
#[must_use]
pub fn on_path(name: &str) -> Option<PathBuf> {
    std::env::split_paths(&std::env::var_os("PATH")?)
        .map(|folder| folder.join(name))
        .find(|path| path.is_file())
}

#[cfg(test)]
mod tests {
    use super::*;

    fn jail() -> Jail<'static> {
        Jail {
            scratch: Path::new("/tmp/x \"y\""),
            folder: Path::new("/tmp/x \"y\"/repository"),
            readable: vec![PathBuf::from("/opt/node")],
            services: Vec::new(),
            moved: Vec::new(),
            port: None,
        }
    }

    #[test]
    fn the_profile_denies_by_default_and_writes_only_the_scratch_folder() {
        let text = profile(&jail());
        assert!(text.starts_with("(version 1)\n(deny default)\n"));
        assert!(text.contains(
            "(allow file-write* (subpath \"/tmp/x \\\"y\\\"\") (literal \"/dev/null\"))"
        ));
        assert!(text.contains("(allow file-read* (subpath \"/opt/node\"))"));
        assert!(!text.contains("/Users"), "no person's folder is readable");
        assert!(text.contains("(remote ip \"localhost:*\")"));
        assert!(
            !text.contains("mach-"),
            "the tests reach no service of macOS"
        );
    }

    #[test]
    fn a_capture_reaches_one_port_and_the_service_of_chromium() {
        let mut jail = jail();
        jail.port = Some(41_234);
        jail.services = vec!["org.chromium.Chromium.MachPortRendezvousServer".to_owned()];
        let text = profile(&jail);
        assert!(text.contains("(local ip \"localhost:41234\")"));
        assert!(text.contains("(remote ip \"localhost:41234\")"));
        assert!(!text.contains("localhost:*"));
        assert!(text.contains(
            "(allow mach-register (global-name-prefix \"org.chromium.Chromium.MachPortRendezvousServer\"))\n(allow mach-lookup (global-name-prefix \"org.chromium.Chromium.MachPortRendezvousServer\"))"
        ));
    }

    /// A browser installed in the person's home is bound at a place of its own, so the home
    /// folder does not appear inside the sandbox; Seatbelt reads it where it is.
    #[test]
    fn a_moved_folder_is_bound_elsewhere_and_read_in_place() {
        let mut jail = jail();
        jail.moved = vec![(
            PathBuf::from("/home/ana/.cache/ms-playwright/shell"),
            PathBuf::from("/opt/lonely-chart/browser"),
        )];
        let arguments: Vec<String> = bubblewrap(&jail, &[])
            .iter()
            .map(|argument| argument.to_string_lossy().into_owned())
            .collect();
        let at = arguments
            .iter()
            .position(|a| a == "/home/ana/.cache/ms-playwright/shell")
            .unwrap();
        assert_eq!(arguments[at - 1], "--ro-bind");
        assert_eq!(arguments[at + 1], "/opt/lonely-chart/browser");
        assert!(!arguments[at + 1..].iter().any(|a| a.starts_with("/home")));
        assert!(
            profile(&jail)
                .contains("(allow file-read* (subpath \"/home/ana/.cache/ms-playwright/shell\"))")
        );
        let (outside, inside) = (Path::new("/a"), Path::new("/b"));
        assert_eq!(Kind::Seatbelt.place(outside, inside), outside);
        assert_eq!(Kind::Bubblewrap.place(outside, inside), inside);
    }

    #[test]
    fn bubblewrap_unshares_the_network_and_clears_the_environment() {
        let jail = jail();
        let arguments: Vec<String> =
            bubblewrap(&jail, &environment(&jail, Path::new("/opt/node/bin")))
                .iter()
                .map(|argument| argument.to_string_lossy().into_owned())
                .collect();
        assert_eq!(
            arguments[..4],
            [
                "--unshare-all",
                "--die-with-parent",
                "--new-session",
                "--clearenv"
            ]
        );
        let at = arguments.iter().position(|a| a == "--bind").unwrap();
        assert_eq!(arguments[at + 1], "/tmp/x \"y\"");
        let tmp = arguments.iter().position(|a| a == "--tmpfs").unwrap();
        assert!(
            tmp < at,
            "the scratch folder is bound after the new /tmp, so it is seen"
        );
        assert!(
            !arguments
                .iter()
                .any(|a| a.contains("HOME=") || a == "/home")
        );
    }
}
