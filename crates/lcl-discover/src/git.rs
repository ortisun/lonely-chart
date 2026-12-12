//! The commit a repository's working tree is at, read from the files of Git without running
//! `git`. A repository is untrusted, and its own settings can make `git` run a command, so
//! discovery reads `HEAD` and the references itself.

use std::fs;
use std::path::{Path, PathBuf};

/// The folder of a Git repository that holds a folder, and the commit it is at.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Checkout {
    /// The top folder of the working tree.
    pub top: PathBuf,
    /// The full hash of the commit `HEAD` names, when it names one.
    pub revision: Option<String>,
}

/// The most bytes read from one file of Git: `HEAD`, a reference or `packed-refs`.
const MOST: u64 = 16 * 1024 * 1024;

/// Find the working tree that holds `folder`, looking in it and then in each folder above,
/// and read the commit its `HEAD` names. `None` when no folder above holds `.git`.
///
/// # Errors
///
/// None: a file of Git that cannot be read leaves the revision unknown.
#[must_use]
pub fn checkout(folder: &Path) -> Option<Checkout> {
    let mut at = Some(folder);
    while let Some(here) = at {
        let dot = here.join(".git");
        if let Ok(meta) = fs::symlink_metadata(&dot) {
            let git = if meta.is_dir() {
                Some(dot)
            } else if meta.is_file() {
                read(&dot).and_then(|text| {
                    let target = text.strip_prefix("gitdir:")?.trim();
                    Some(here.join(target))
                })
            } else {
                None
            };
            let revision = git.as_deref().and_then(head);
            return Some(Checkout {
                top: here.to_path_buf(),
                revision,
            });
        }
        at = here.parent();
    }
    None
}

/// The commit that `HEAD` names in a folder of Git, through a reference if it names one.
fn head(git: &Path) -> Option<String> {
    let common = read(&git.join("commondir"))
        .map_or_else(|| git.to_path_buf(), |text| git.join(text.trim()));
    let head = read(&git.join("HEAD"))?;
    let head = head.trim();
    let Some(name) = head.strip_prefix("ref:") else {
        return full(head);
    };
    let name = name.trim();
    if !name.starts_with("refs/") || name.split('/').any(|part| part.is_empty() || part == "..") {
        return None;
    }
    for folder in [git, common.as_path()] {
        if let Some(text) = read(&folder.join(name)) {
            return full(text.trim());
        }
    }
    let packed = read(&common.join("packed-refs"))?;
    packed.lines().find_map(|line| {
        let (hash, reference) = line.split_once(' ')?;
        (reference == name).then(|| full(hash)).flatten()
    })
}

fn full(hash: &str) -> Option<String> {
    lcl::evidence::revision_problem(hash)
        .is_none()
        .then(|| hash.to_owned())
}

fn read(path: &Path) -> Option<String> {
    let meta = fs::metadata(path).ok()?;
    if !meta.is_file() || meta.len() > MOST {
        return None;
    }
    fs::read_to_string(path).ok()
}
