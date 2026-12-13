//! The commit a repository's working tree is at, and the files Git tracks in it, read from
//! the files of Git without running `git`. A repository is untrusted, and its own settings
//! can make `git` run a command, so discovery reads `HEAD`, the references and the index
//! itself.

use std::fs;
use std::path::{Path, PathBuf};

/// The folder of a Git repository that holds a folder, and the commit it is at.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Checkout {
    /// The top folder of the working tree.
    pub top: PathBuf,
    /// The full hash of the commit `HEAD` names, when it names one.
    pub revision: Option<String>,
    /// The folder of Git of the working tree, which holds its index.
    pub git: Option<PathBuf>,
}

/// A file the index of Git tracks.
#[derive(Debug, Clone, PartialEq, Eq)]
pub struct Tracked {
    /// The path from the top of the working tree, with `/`.
    pub path: String,
    /// What it is: a file, a link or a submodule.
    pub mode: Mode,
    /// The hash of its content as the index holds it, in hexadecimal.
    pub hash: String,
}

/// What an entry of the index is.
#[derive(Debug, Clone, Copy, PartialEq, Eq)]
pub enum Mode {
    /// A regular file, executable or not.
    File,
    /// A symbolic link, whose target the index holds.
    Link,
    /// A submodule: another repository at a commit.
    Submodule,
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
                git,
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

/// The most bytes of an index read: past it, the working tree is swept from the disk.
const MOST_INDEX: u64 = 256 * 1024 * 1024;

/// The files the index of Git tracks in a working tree, sorted by path, with no file that is
/// in conflict twice. `None` when the index cannot be read or is of a form discovery does not
/// read, such as an index of SHA-256 or a sparse index, and the working tree is then swept
/// from the disk.
///
/// The index holds what the next commit would hold. A file staged after the commit `HEAD`
/// names is the one case where the index and the revision differ; the hash of each file read
/// is compared with the hash of its content on disk, so a file changed since it was staged
/// is reported ([`blob_hash`]).
#[must_use]
pub fn tracked(checkout: &Checkout) -> Option<Vec<Tracked>> {
    let git = checkout.git.as_ref()?;
    let common =
        read(&git.join("commondir")).map_or_else(|| git.clone(), |text| git.join(text.trim()));
    if read(&common.join("config")).is_some_and(|config| {
        config.lines().any(|line| {
            line.trim()
                .replace(' ', "")
                .eq_ignore_ascii_case("objectformat=sha256")
        })
    }) {
        return None;
    }
    let path = git.join("index");
    let meta = fs::metadata(&path).ok()?;
    if !meta.is_file() || meta.len() > MOST_INDEX {
        return None;
    }
    parse_index(&fs::read(path).ok()?)
}

/// The entries of an index of version 2, 3 or 4.
///
/// ```
/// use lcl_discover::git::{parse_index, Mode};
/// // An index of version 2 with one file, `a.ts`, whose content is empty.
/// let mut bytes = b"DIRC".to_vec();
/// bytes.extend(2u32.to_be_bytes());
/// bytes.extend(1u32.to_be_bytes());
/// bytes.extend([0u8; 24]);
/// bytes.extend(0o100644u32.to_be_bytes());
/// bytes.extend([0u8; 12]);
/// bytes.extend([0xe6, 0x9d, 0xe2, 0x9b, 0xb2, 0xd1, 0xd6, 0x43, 0x4b, 0x8b, 0x29, 0xae, 0x77, 0x5a, 0xd8, 0xc2, 0xe4, 0x8c, 0x53, 0x91]);
/// bytes.extend(4u16.to_be_bytes());
/// bytes.extend(b"a.ts\0\0\0\0");
/// let entries = parse_index(&bytes).unwrap();
/// assert_eq!(entries[0].path, "a.ts");
/// assert_eq!(entries[0].mode, Mode::File);
/// assert_eq!(entries[0].hash, "e69de29bb2d1d6434b8b29ae775ad8c2e48c5391");
/// ```
#[must_use]
pub fn parse_index(bytes: &[u8]) -> Option<Vec<Tracked>> {
    let word = |at: usize| -> Option<u32> {
        Some(u32::from_be_bytes(bytes.get(at..at + 4)?.try_into().ok()?))
    };
    if bytes.get(..4)? != b"DIRC" {
        return None;
    }
    let version = word(4)?;
    if !(2..=4).contains(&version) {
        return None;
    }
    let count = usize::try_from(word(8)?).ok()?;
    let mut at = 12;
    let mut out: Vec<Tracked> = Vec::with_capacity(count.min(1 << 20));
    let mut previous: Vec<u8> = Vec::new();
    for _ in 0..count {
        let start = at;
        let mode = word(at + 24)?;
        let hash = bytes.get(at + 40..at + 60)?;
        let flags = u16::from_be_bytes(bytes.get(at + 60..at + 62)?.try_into().ok()?);
        at += 62;
        if version >= 3 && flags & 0x4000 != 0 {
            let extended = u16::from_be_bytes(bytes.get(at..at + 2)?.try_into().ok()?);
            // A sparse index holds folders as entries; it is not read.
            if extended & 0x4000 != 0 && mode == 0o040_000 {
                return None;
            }
            at += 2;
        }
        let name: Vec<u8> = if version == 4 {
            let (strip, used) = varint(bytes.get(at..)?)?;
            at += used;
            let end = at + bytes.get(at..)?.iter().position(|b| *b == 0)?;
            let keep = previous.len().checked_sub(strip)?;
            let mut name = previous[..keep].to_vec();
            name.extend_from_slice(&bytes[at..end]);
            at = end + 1;
            name
        } else {
            let end = at + bytes.get(at..)?.iter().position(|b| *b == 0)?;
            let name = bytes[at..end].to_vec();
            // Each entry is padded with 1 to 8 NUL bytes to a multiple of 8.
            let length = end - start;
            at = start + (length + 8) / 8 * 8;
            name
        };
        previous.clone_from(&name);
        let mode = match mode & 0o170_000 {
            0o100_000 => Mode::File,
            0o120_000 => Mode::Link,
            0o160_000 => Mode::Submodule,
            _ => return None,
        };
        let Ok(path) = String::from_utf8(name) else {
            continue;
        };
        if out.last().is_some_and(|last| last.path == path) {
            continue;
        }
        out.push(Tracked {
            path,
            mode,
            hash: hex(hash),
        });
    }
    out.sort_by(|a, b| a.path.cmp(&b.path));
    Some(out)
}

/// The number of version 4 of the index: 7 bits a byte, each byte after the first adding one.
fn varint(bytes: &[u8]) -> Option<(usize, usize)> {
    let mut used = 0;
    let mut byte = *bytes.first()?;
    used += 1;
    let mut value = usize::from(byte & 0x7f);
    while byte & 0x80 != 0 {
        byte = *bytes.get(used)?;
        used += 1;
        value = value.checked_add(1)?.checked_mul(128)? | usize::from(byte & 0x7f);
    }
    Some((value, used))
}

fn hex(bytes: &[u8]) -> String {
    use std::fmt::Write as _;
    bytes.iter().fold(String::new(), |mut out, byte| {
        let _ = write!(out, "{byte:02x}");
        out
    })
}

/// The hash Git gives a file's content: SHA-1 of `blob <length>`, a NUL, and the bytes.
///
/// ```
/// use lcl_discover::git::blob_hash;
/// assert_eq!(blob_hash(b""), "e69de29bb2d1d6434b8b29ae775ad8c2e48c5391");
/// assert_eq!(blob_hash(b"hello\n"), "ce013625030ba8dba906f756967f9e9ca394464a");
/// ```
#[must_use]
pub fn blob_hash(content: &[u8]) -> String {
    let mut message = format!("blob {}\0", content.len()).into_bytes();
    message.extend_from_slice(content);
    hex(&sha1(&message))
}

/// SHA-1, as FIPS 180-4 gives it. It names content as Git does; it guards nothing. The
/// names of its variables are those of the standard.
#[allow(clippy::many_single_char_names)]
fn sha1(message: &[u8]) -> [u8; 20] {
    let mut h: [u32; 5] = [
        0x6745_2301,
        0xEFCD_AB89,
        0x98BA_DCFE,
        0x1032_5476,
        0xC3D2_E1F0,
    ];
    let bits = (message.len() as u64).wrapping_mul(8);
    let mut padded = message.to_vec();
    padded.push(0x80);
    while padded.len() % 64 != 56 {
        padded.push(0);
    }
    padded.extend_from_slice(&bits.to_be_bytes());
    for block in padded.as_chunks::<64>().0 {
        let mut w = [0u32; 80];
        for (i, word) in block.as_chunks::<4>().0.iter().enumerate() {
            w[i] = u32::from_be_bytes(*word);
        }
        for i in 16..80 {
            w[i] = (w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]).rotate_left(1);
        }
        let [mut a, mut b, mut c, mut d, mut e] = h;
        for (i, word) in w.iter().enumerate() {
            let (f, k) = match i {
                0..=19 => ((b & c) | (!b & d), 0x5A82_7999),
                20..=39 => (b ^ c ^ d, 0x6ED9_EBA1),
                40..=59 => ((b & c) | (b & d) | (c & d), 0x8F1B_BCDC),
                _ => (b ^ c ^ d, 0xCA62_C1D6),
            };
            let next = a
                .rotate_left(5)
                .wrapping_add(f)
                .wrapping_add(e)
                .wrapping_add(k)
                .wrapping_add(*word);
            e = d;
            d = c;
            c = b.rotate_left(30);
            b = a;
            a = next;
        }
        for (slot, value) in h.iter_mut().zip([a, b, c, d, e]) {
            *slot = slot.wrapping_add(value);
        }
    }
    let mut out = [0u8; 20];
    for (i, word) in h.iter().enumerate() {
        out[i * 4..i * 4 + 4].copy_from_slice(&word.to_be_bytes());
    }
    out
}
