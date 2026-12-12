//! The ZIP of a bundle: one strict form that this module writes and the only one it reads.
//!
//! A ZIP holds a local header and the data of each entry, then a central directory that
//! lists the entries again, then a record that says where the directory is. Readers that
//! disagree about these parts have let one archive show two contents to two programs, so
//! the reader accepts only the form the writer gives, and refuses everything else by name
//! (design 21, decision 2): entries back to back from the first byte, the directory right
//! after them, the end record as the last 22 bytes; stored or deflate; no encryption, no
//! data descriptor, no extra field, no comment, no ZIP64; a local header equal to its entry
//! of the directory; and the sizes and the CRC-32 checked while each entry is inflated.

use miniz_oxide::inflate::TINFLStatus;
use miniz_oxide::inflate::core::{DecompressorOxide, decompress, inflate_flags};

/// The signature of a local header.
const LOCAL: u32 = 0x0403_4b50;
/// The signature of an entry of the central directory.
const CENTRAL: u32 = 0x0201_4b50;
/// The signature of the end record.
const END: u32 = 0x0605_4b50;
/// The sizes of the three records without their names.
const LOCAL_SIZE: usize = 30;
const CENTRAL_SIZE: usize = 46;
const END_SIZE: usize = 22;
/// The one flag allowed: names in UTF-8.
const UTF8: u16 = 0x0800;
/// The methods allowed: stored, and deflate.
const STORED: u16 = 0;
const DEFLATE: u16 = 8;
/// The version a reader needs for deflate, and the version that made the archive: Unix
/// (3) in the high byte, 3.0 in the low byte.
const NEEDED: u16 = 20;
const MADE_BY: u16 = 0x031e;
/// The date of every entry, 1980-01-01, the earliest a ZIP can write, at 00:00.
const DATE: u16 = 0x0021;
/// The external attributes of every entry: a regular Unix file, `rw-r--r--`.
const REGULAR: u32 = 0o100_644 << 16;
/// The level of deflate: one fixed level gives the same bytes for the same files. Level 6,
/// the usual default, writes 8 MB of sources in less than half the time of level 9, for 2
/// percent more bytes (the note of 2026-12-12 on bundles).
const LEVEL: u8 = 6;

/// An entry read from an archive, before its content is checked.
#[derive(Debug)]
pub(crate) struct Raw<'a> {
    /// Its name, as written.
    pub name: &'a [u8],
    /// Stored or deflate.
    pub method: u16,
    /// The CRC-32 of its content.
    pub crc: u32,
    /// Its size in the archive.
    pub compressed: u32,
    /// Its size once inflated, as the archive declares it.
    pub size: u32,
    /// Its bytes in the archive.
    pub data: &'a [u8],
}

/// What is wrong with an archive: the code of the refusal and words for its message.
pub(crate) type Problem = (&'static str, String);

/// A problem of the form of the archive, `LCL-R020`.
fn form(text: impl Into<String>) -> Problem {
    ("LCL-R020", text.into())
}

fn u16_at(bytes: &[u8], at: usize) -> Option<u16> {
    Some(u16::from_le_bytes(bytes.get(at..at + 2)?.try_into().ok()?))
}

fn u32_at(bytes: &[u8], at: usize) -> Option<u32> {
    Some(u32::from_le_bytes(bytes.get(at..at + 4)?.try_into().ok()?))
}

fn usize_of(value: u32) -> usize {
    usize::try_from(value).unwrap_or(usize::MAX)
}

/// The entries of an archive in the strict form, in the order written, or what is wrong.
/// Nothing is inflated here: the caller checks names and sizes first.
pub(crate) fn entries(bytes: &[u8], most: usize) -> Result<Vec<Raw<'_>>, Problem> {
    let short = || form("it is too short to be a ZIP");
    if bytes.len() < END_SIZE {
        return Err(short());
    }
    let end = bytes.len() - END_SIZE;
    if u32_at(bytes, end) != Some(END) {
        return Err(form(
            "its end record is not its last 22 bytes: it has a comment, trailing data, or is not a ZIP",
        ));
    }
    let field = |at: usize| u16_at(bytes, end + at).ok_or_else(short);
    let (disk, directory_disk, here, total) = (field(4)?, field(6)?, field(8)?, field(10)?);
    let directory_size = u32_at(bytes, end + 12).ok_or_else(short)?;
    let directory_at = u32_at(bytes, end + 16).ok_or_else(short)?;
    if field(20)? != 0 {
        return Err(form("it has a comment"));
    }
    if [here, total].contains(&0xffff) || [directory_size, directory_at].contains(&0xffff_ffff) {
        return Err(form("it uses ZIP64"));
    }
    if disk != 0 || directory_disk != 0 || here != total {
        return Err(form("it spans several disks"));
    }
    let count = usize::from(total);
    if count > most {
        return Err((
            "LCL-R024",
            format!("it has {count} entries, more than the {most} a bundle may have"),
        ));
    }
    let (directory_at, directory_size) = (usize_of(directory_at), usize_of(directory_size));
    if directory_at.checked_add(directory_size) != Some(end) {
        return Err(form(
            "its central directory does not end where its end record starts",
        ));
    }
    if bytes[directory_at..end]
        .windows(4)
        .any(|window| window == END.to_le_bytes())
    {
        return Err(form("it holds a second end record"));
    }

    let mut read = Vec::with_capacity(count);
    let mut at = directory_at;
    let mut next_local = 0usize;
    for number in 0..count {
        let entry =
            central(bytes, at, end).map_err(|(code, problem)| numbered(code, problem, number))?;
        if entry.offset != next_local {
            return Err(form(format!(
                "entry {}: it does not start where the one before it ends: entries overlap, leave a gap, or data comes before the first",
                number + 1
            )));
        }
        let raw =
            local(bytes, &entry).map_err(|(code, problem)| numbered(code, problem, number))?;
        next_local = entry.offset + LOCAL_SIZE + raw.name.len() + raw.data.len();
        at = entry.next;
        read.push(raw);
    }
    if at != end {
        return Err(form("its central directory holds more than its entries"));
    }
    if next_local != directory_at {
        return Err(form(
            "data lies between the last entry and the central directory",
        ));
    }
    Ok(read)
}

/// A problem of an entry, with its number when its words do not name it.
fn numbered(code: &'static str, problem: String, number: usize) -> Problem {
    if code == "LCL-R022" {
        (code, problem)
    } else {
        (code, format!("entry {}: {problem}", number + 1))
    }
}

/// An entry of the central directory.
struct Central<'a> {
    name: &'a [u8],
    flags: u16,
    method: u16,
    crc: u32,
    compressed: u32,
    size: u32,
    offset: usize,
    next: usize,
}

fn central(bytes: &[u8], at: usize, end: usize) -> Result<Central<'_>, Problem> {
    let short = || form("the central directory is cut short");
    if at + CENTRAL_SIZE > end || u32_at(bytes, at) != Some(CENTRAL) {
        return Err(short());
    }
    let h16 = |offset: usize| u16_at(bytes, at + offset).ok_or_else(short);
    let h32 = |offset: usize| u32_at(bytes, at + offset).ok_or_else(short);
    let made_by = h16(4)?;
    let flags = h16(8)?;
    let method = h16(10)?;
    let crc = h32(16)?;
    let compressed = h32(20)?;
    let size = h32(24)?;
    let name_length = usize::from(h16(28)?);
    let extra = h16(30)?;
    let comment = h16(32)?;
    let disk = h16(34)?;
    let external = h32(38)?;
    let offset = h32(42)?;
    let name = bytes
        .get(at + CENTRAL_SIZE..at + CENTRAL_SIZE + name_length)
        .filter(|_| at + CENTRAL_SIZE + name_length <= end)
        .ok_or_else(short)?;
    if [compressed, size, offset].contains(&0xffff_ffff) {
        return Err(form("it uses ZIP64"));
    }
    check_flags_and_method(flags, method, compressed, size)?;
    if extra != 0 {
        return Err(form(
            "it has an extra field, which a reader may take over its name",
        ));
    }
    if comment != 0 {
        return Err(form("it has a comment"));
    }
    if disk != 0 {
        return Err(form("it lies on another disk"));
    }
    match made_by >> 8 {
        // MS-DOS: the bit 0x10 marks a folder.
        0 if external & 0x10 != 0 => {
            return Err((
                "LCL-R022",
                format!(
                    "the entry `{}` is a folder, not a regular file",
                    String::from_utf8_lossy(name)
                ),
            ));
        }
        0 => {}
        // Unix: the high 16 bits are the mode, whose type must be a regular file or unset.
        3 => {
            let kind = (external >> 16) & 0o170_000;
            if kind != 0 && kind != 0o100_000 {
                let what = match kind {
                    0o120_000 => "a symbolic link",
                    0o040_000 => "a folder",
                    _ => "a special file",
                };
                return Err((
                    "LCL-R022",
                    format!(
                        "the entry `{}` is {what}, not a regular file",
                        String::from_utf8_lossy(name)
                    ),
                ));
            }
        }
        host => {
            return Err((
                "LCL-R022",
                format!(
                    "the entry `{}` was made by host {host}, whose file attributes a bundle does not read",
                    String::from_utf8_lossy(name)
                ),
            ));
        }
    }
    Ok(Central {
        name,
        flags,
        method,
        crc,
        compressed,
        size,
        offset: usize_of(offset),
        next: at + CENTRAL_SIZE + name_length,
    })
}

fn check_flags_and_method(
    flags: u16,
    method: u16,
    compressed: u32,
    size: u32,
) -> Result<(), Problem> {
    if flags & 0x0001 != 0 || flags & 0x0040 != 0 || flags & 0x2000 != 0 || method == 99 {
        return Err(form("it is encrypted"));
    }
    if flags & 0x0008 != 0 {
        return Err(form(
            "it uses a data descriptor, which puts its sizes after its data",
        ));
    }
    if flags & !UTF8 != 0 {
        return Err(form(format!(
            "it sets the flags {flags:#06x}, and a bundle allows only names in UTF-8"
        )));
    }
    match method {
        STORED if compressed != size => Err(form("it is stored, yet its two sizes differ")),
        STORED | DEFLATE => Ok(()),
        other => Err(form(format!(
            "it is compressed with the method {other}, and a bundle allows stored and deflate"
        ))),
    }
}

fn local<'a>(bytes: &'a [u8], entry: &Central<'a>) -> Result<Raw<'a>, Problem> {
    let at = entry.offset;
    let short = || form("its local header is cut short");
    if u32_at(bytes, at) != Some(LOCAL) {
        return Err(form("no local header where the central directory says"));
    }
    let h16 = |offset: usize| u16_at(bytes, at + offset).ok_or_else(short);
    let h32 = |offset: usize| u32_at(bytes, at + offset).ok_or_else(short);
    let same = h16(6)? == entry.flags
        && h16(8)? == entry.method
        && h32(14)? == entry.crc
        && h32(18)? == entry.compressed
        && h32(22)? == entry.size;
    let name_length = usize::from(h16(26)?);
    let extra = h16(28)?;
    let name = bytes
        .get(at + LOCAL_SIZE..at + LOCAL_SIZE + name_length)
        .ok_or_else(short)?;
    if !same || name != entry.name {
        return Err(form("its local header and the central directory disagree"));
    }
    if extra != 0 {
        return Err(form("its local header has an extra field"));
    }
    let start = at + LOCAL_SIZE + name_length;
    let data = bytes
        .get(start..start + usize_of(entry.compressed))
        .ok_or_else(|| form("its data runs past the end of the archive"))?;
    Ok(Raw {
        name: entry.name,
        method: entry.method,
        crc: entry.crc,
        compressed: entry.compressed,
        size: entry.size,
        data,
    })
}

/// The content of an entry: inflated into exactly its declared size, with a stream that
/// ends exactly at the end of its data, and the CRC-32 it declares.
pub(crate) fn content(raw: &Raw<'_>) -> Result<Vec<u8>, String> {
    let size = usize_of(raw.size);
    let bytes = if raw.method == STORED {
        raw.data.to_vec()
    } else {
        let mut out = vec![0; size];
        let mut state = DecompressorOxide::new();
        let (status, read, written) = decompress(
            &mut state,
            raw.data,
            &mut out,
            0,
            inflate_flags::TINFL_FLAG_USING_NON_WRAPPING_OUTPUT_BUF,
        );
        match status {
            TINFLStatus::Done if written == size && read == raw.data.len() => out,
            TINFLStatus::Done if written != size => {
                return Err(format!(
                    "it inflates to {written} bytes, not the {size} it declares"
                ));
            }
            TINFLStatus::Done => {
                return Err("bytes follow the end of its compressed data".to_owned());
            }
            TINFLStatus::HasMoreOutput => {
                return Err(format!(
                    "it inflates to more than the {size} bytes it declares"
                ));
            }
            _ => return Err("its compressed data is broken".to_owned()),
        }
    };
    if crc32(&bytes) != raw.crc {
        return Err("its CRC-32 is wrong".to_owned());
    }
    Ok(bytes)
}

/// The table of the CRC-32 of ZIP (polynomial 0xEDB88320), one entry for each byte, built
/// when the crate is compiled.
const CRC_TABLE: [u32; 256] = {
    let mut table = [0u32; 256];
    let mut byte: u32 = 0;
    while byte < 256 {
        let mut crc = byte;
        let mut bit = 0;
        while bit < 8 {
            crc = (crc >> 1) ^ (0xedb8_8320 & (crc & 1).wrapping_neg());
            bit += 1;
        }
        table[byte as usize] = crc;
        byte += 1;
    }
    table
};

/// The CRC-32 of ZIP, a byte at a time through [`CRC_TABLE`].
pub(crate) fn crc32(bytes: &[u8]) -> u32 {
    !bytes.iter().fold(!0u32, |crc, &byte| {
        CRC_TABLE[((crc ^ u32::from(byte)) & 0xff) as usize] ^ (crc >> 8)
    })
}

/// An archive of the files, in the order given, in the strict form: the same files give the
/// same bytes. Each file is deflated, or stored when deflate does not make it smaller.
///
/// # Panics
///
/// When a name, a size or the archive passes the limits of a ZIP without ZIP64; the caller
/// checks far lower limits first.
pub(crate) fn archive(files: &[(&str, &[u8])]) -> Vec<u8> {
    let mut out = Vec::new();
    let mut directory = Vec::new();
    for (name, content) in files {
        let deflated = miniz_oxide::deflate::compress_to_vec(content, LEVEL);
        let (method, data) = if deflated.len() < content.len() {
            (DEFLATE, deflated.as_slice())
        } else {
            (STORED, *content)
        };
        let small = |value: usize| u32::try_from(value).expect("a bundle stays far under 4 GiB");
        let name_length = u16::try_from(name.len()).expect("a name stays under 240 bytes");
        let (crc, compressed, size, offset) = (
            crc32(content),
            small(data.len()),
            small(content.len()),
            small(out.len()),
        );
        let common = |record: &mut Vec<u8>| {
            record.extend_from_slice(&NEEDED.to_le_bytes());
            record.extend_from_slice(&UTF8.to_le_bytes());
            record.extend_from_slice(&method.to_le_bytes());
            record.extend_from_slice(&0u16.to_le_bytes()); // the time, 00:00
            record.extend_from_slice(&DATE.to_le_bytes());
            record.extend_from_slice(&crc.to_le_bytes());
            record.extend_from_slice(&compressed.to_le_bytes());
            record.extend_from_slice(&size.to_le_bytes());
            record.extend_from_slice(&name_length.to_le_bytes());
            record.extend_from_slice(&0u16.to_le_bytes()); // no extra field
        };
        out.extend_from_slice(&LOCAL.to_le_bytes());
        common(&mut out);
        out.extend_from_slice(name.as_bytes());
        out.extend_from_slice(data);

        directory.extend_from_slice(&CENTRAL.to_le_bytes());
        directory.extend_from_slice(&MADE_BY.to_le_bytes());
        common(&mut directory);
        directory.extend_from_slice(&0u16.to_le_bytes()); // no comment
        directory.extend_from_slice(&0u16.to_le_bytes()); // disk 0
        directory.extend_from_slice(&0u16.to_le_bytes()); // no internal attributes
        directory.extend_from_slice(&REGULAR.to_le_bytes());
        directory.extend_from_slice(&offset.to_le_bytes());
        directory.extend_from_slice(name.as_bytes());
    }
    let count = u16::try_from(files.len()).expect("a bundle holds at most 1,024 entries");
    let directory_at = u32::try_from(out.len()).expect("a bundle stays far under 4 GiB");
    let directory_size = u32::try_from(directory.len()).expect("a bundle stays far under 4 GiB");
    out.extend_from_slice(&directory);
    out.extend_from_slice(&END.to_le_bytes());
    out.extend_from_slice(&0u16.to_le_bytes());
    out.extend_from_slice(&0u16.to_le_bytes());
    out.extend_from_slice(&count.to_le_bytes());
    out.extend_from_slice(&count.to_le_bytes());
    out.extend_from_slice(&directory_size.to_le_bytes());
    out.extend_from_slice(&directory_at.to_le_bytes());
    out.extend_from_slice(&0u16.to_le_bytes());
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_crc_of_zip_is_the_standard_one() {
        // The check value of CRC-32/ISO-HDLC.
        assert_eq!(crc32(b"123456789"), 0xcbf4_3926);
        assert_eq!(crc32(b""), 0);
    }

    #[test]
    fn what_the_writer_gives_the_reader_takes_back() {
        let long = "abc".repeat(1000);
        let files: [(&str, &[u8]); 3] =
            [("a.txt", b"one"), ("b/c.txt", long.as_bytes()), ("d", b"")];
        let bytes = archive(&files);
        let read = entries(&bytes, 10).expect("the strict form is read");
        let contents: Vec<Vec<u8>> = read
            .iter()
            .map(|raw| content(raw).expect("content"))
            .collect();
        assert_eq!(
            read[1].method, DEFLATE,
            "a long repetitive file is deflated"
        );
        assert_eq!(read[0].method, STORED, "a short file is stored");
        assert_eq!(
            contents,
            [b"one".to_vec(), long.as_bytes().to_vec(), Vec::new()]
        );
        assert_eq!(archive(&files), bytes, "the same files give the same bytes");
    }
}
