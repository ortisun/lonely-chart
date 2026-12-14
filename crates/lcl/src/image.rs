//! The check of a raster image that a story shows: its kind, its size, its pixels, its
//! motion, its orientation and its metadata (design 30, decision 17).
//!
//! [`check`] reads the bytes of a PNG, a JPEG or a WebP file without decoding a pixel. It
//! walks the file's structure, chunk by chunk or segment by segment, and never searches for
//! a marker, which could find a thumbnail's header instead of the image's. It refuses a file
//! whose first bytes do not match its name, one too large to draw, an animated one, and a
//! JPEG that would be drawn turned. It gives back the size read from the header and the
//! bytes with their metadata removed, so a screenshot does not carry where and with what it
//! was taken, and names what it removed for a warning.
//!
//! ```
//! use lcl::image::{check, Kind};
//!
//! // A JPEG of segments: its start, a frame header of 640 by 480, its image data, its end.
//! let mut jpeg = vec![0xFF, 0xD8];
//! jpeg.extend([0xFF, 0xC0, 0x00, 0x0B, 8, 0x01, 0xE0, 0x02, 0x80, 1, 1, 0x11, 0]);
//! jpeg.extend([0xFF, 0xFE, 0x00, 0x05, b'h', b'i', b'!']); // a comment
//! jpeg.extend([0xFF, 0xDA, 0x00, 0x08, 1, 1, 0, 0, 0x3F, 0, 0x12, 0x34, 0xFF, 0xD9]);
//!
//! let image = check("shots/refund.JPG", &jpeg).unwrap();
//! assert_eq!((image.kind, image.width, image.height), (Kind::Jpeg, 640, 480));
//! assert_eq!(image.kind.mime(), "image/jpeg");
//! assert_eq!(image.removed, ["a comment"]);
//! assert_eq!(image.bytes.len(), jpeg.len() - 7);
//!
//! assert_eq!(
//!     check("shots/refund.png", &jpeg).unwrap_err(),
//!     "its name says PNG and its first bytes are not those of a PNG file",
//! );
//! assert_eq!(
//!     check("shots/refund.gif", &jpeg).unwrap_err(),
//!     "its name ends in `.gif`, and an image of a story is a PNG, a JPEG or a WebP file",
//! );
//! ```

/// The most bytes one image file may have: 2 MiB.
pub const MAX_IMAGE_BYTES: usize = 2 * 1024 * 1024;

/// The most bytes all the images of a plan may have together: 16 MiB. The caller, which sees
/// every image of a plan, applies it.
pub const MAX_IMAGES_BYTES: usize = 16 * 1024 * 1024;

/// The most pixels one side of an image may have.
pub const MAX_SIDE: u32 = 8192;

/// The most pixels one image may have in all, width times height: 4,096 by 4,096.
pub const MAX_PIXELS: u64 = 16_777_216;

/// The most pixels all the images of a plan may have together, so no plan decodes into
/// gigabytes in the browser. The caller, which sees every image of a plan, applies it.
pub const MAX_PLAN_PIXELS: u64 = 67_108_864;

/// The kind of a raster image a story may show.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Kind {
    /// A PNG file (`.png`).
    Png,
    /// A JPEG file (`.jpg` or `.jpeg`).
    Jpeg,
    /// A WebP file (`.webp`).
    Webp,
}

impl Kind {
    /// The media type of the kind, as the plan's `type` writes it.
    ///
    /// ```
    /// use lcl::image::Kind;
    ///
    /// assert_eq!(Kind::Png.mime(), "image/png");
    /// assert_eq!(Kind::Jpeg.mime(), "image/jpeg");
    /// assert_eq!(Kind::Webp.mime(), "image/webp");
    /// ```
    #[must_use]
    pub fn mime(self) -> &'static str {
        match self {
            Kind::Png => "image/png",
            Kind::Jpeg => "image/jpeg",
            Kind::Webp => "image/webp",
        }
    }

    /// The name of the kind in a sentence.
    ///
    /// ```
    /// use lcl::image::Kind;
    ///
    /// assert_eq!(Kind::Png.name(), "PNG");
    /// assert_eq!(Kind::Jpeg.name(), "JPEG");
    /// assert_eq!(Kind::Webp.name(), "WebP");
    /// ```
    #[must_use]
    pub fn name(self) -> &'static str {
        match self {
            Kind::Png => "PNG",
            Kind::Jpeg => "JPEG",
            Kind::Webp => "WebP",
        }
    }
}

/// An image that passed [`check`]: its kind, its size and its cleaned bytes.
#[derive(Clone, Debug, PartialEq, Eq)]
pub struct Image {
    /// The kind, from the name and confirmed by the first bytes.
    pub kind: Kind,
    /// The width in pixels, read from the header.
    pub width: u32,
    /// The height in pixels, read from the header.
    pub height: u32,
    /// The bytes with their metadata removed, chunk by chunk.
    pub bytes: Vec<u8>,
    /// What was removed, in words for a warning, in the order met, each once, e.g. "EXIF",
    /// "XMP", "a comment", "the text chunk `tEXt`", "Photoshop's data (APP13)".
    pub removed: Vec<String>,
}

/// Check an image of a story by its path (for its extension) and bytes.
///
/// The rules apply in this order: the extension, the number of bytes, the first bytes, the
/// structure and the size read by walking it, the limits of [`MAX_SIDE`] and [`MAX_PIXELS`],
/// the motion, and a JPEG's EXIF orientation. The image that passes comes back with its
/// metadata removed: a PNG keeps only `IHDR`, `PLTE`, `tRNS`, `sRGB`, `iCCP`, `IDAT` and
/// `IEND`; a JPEG drops APP1 (EXIF and XMP), APP13 and comments; a WebP drops `EXIF` and
/// `XMP `, and its flags and RIFF size are written again.
///
/// # Errors
///
/// The words that finish the sentence "The image `<path>` cannot be shown: ", starting in
/// lowercase and with no final period.
///
/// ```
/// use lcl::image::check;
///
/// assert_eq!(
///     check("logo.svg", b"<svg/>").unwrap_err(),
///     "it is an SVG drawing, and a drawing enters a story as an asset of a set, which is \
///      sanitized: export it as a PNG, or add it to a set",
/// );
/// assert_eq!(
///     check("photo.webp", b"RIFF").unwrap_err(),
///     "its name says WebP and its first bytes are not those of a WebP file",
/// );
/// ```
pub fn check(path: &str, bytes: &[u8]) -> Result<Image, String> {
    let kind = kind_of(path)?;
    if bytes.len() > MAX_IMAGE_BYTES {
        return Err(format!(
            "it has {} bytes, more than the {} an image may have",
            thousands(bytes.len()),
            thousands(MAX_IMAGE_BYTES),
        ));
    }
    if !magic_matches(kind, bytes) {
        let name = kind.name();
        return Err(format!(
            "its name says {name} and its first bytes are not those of a {name} file"
        ));
    }
    let parsed = match kind {
        Kind::Png => png(bytes)?,
        Kind::Jpeg => jpeg(bytes)?,
        Kind::Webp => webp(bytes)?,
    };
    let (width, height) = (parsed.width, parsed.height);
    if width == 0 || height == 0 {
        return Err(format!(
            "its header says it is {width} by {height} pixels, and an image has at least one \
             pixel a side"
        ));
    }
    if width > MAX_SIDE || height > MAX_SIDE || u64::from(width) * u64::from(height) > MAX_PIXELS {
        return Err(format!(
            "it is {} by {} pixels, more than the {} a side and {} in all an image may have",
            thousands(width),
            thousands(height),
            thousands(MAX_SIDE),
            thousands(MAX_PIXELS),
        ));
    }
    if parsed.animated {
        return Err(
            "it is animated, and a story's image stands still: its motion would play \
                    on the browser's clock, outside the story's, and past reduced motion. Save \
                    one frame"
                .to_owned(),
        );
    }
    if let Some(orientation) = parsed.orientation.filter(|&o| o != 1) {
        return Err(format!(
            "its EXIF orientation is {orientation}, so it would be drawn turned: save it \
             upright, with an orientation of 1"
        ));
    }
    Ok(Image {
        kind,
        width,
        height,
        bytes: parsed.bytes,
        removed: parsed.removed,
    })
}

/// What a walk of a file found, before the limits are applied.
struct Parsed {
    width: u32,
    height: u32,
    animated: bool,
    orientation: Option<u16>,
    bytes: Vec<u8>,
    removed: Vec<String>,
}

const MANY_KINDS: &str = "an image of a story is a PNG, a JPEG or a WebP file";
const PNG_SIGNATURE: [u8; 8] = [0x89, b'P', b'N', b'G', 0x0D, 0x0A, 0x1A, 0x0A];
const PNG_KEPT: [&[u8; 4]; 7] = [
    b"IHDR", b"PLTE", b"tRNS", b"sRGB", b"iCCP", b"IDAT", b"IEND",
];
const XMP_KEYWORD: &[u8] = b"XML:com.adobe.xmp";
const EXIF_HEADER: &[u8] = b"Exif\0\0";
const XMP_HEADER: &[u8] = b"http://ns.adobe.com/xap/1.0/\0";
const XMP_EXTENSION_HEADER: &[u8] = b"http://ns.adobe.com/xmp/extension/\0";
const AFTER_END: &str = "the bytes after its end";

/// The kind a path names by its extension, or the words of its refusal.
fn kind_of(path: &str) -> Result<Kind, String> {
    let name = path.rsplit(['/', '\\']).next().unwrap_or(path);
    let extension = match name.rsplit_once('.') {
        Some((_, extension)) if !extension.is_empty() => extension,
        _ => return Err(format!("it has no extension, and {MANY_KINDS}")),
    };
    match extension.to_ascii_lowercase().as_str() {
        "png" => Ok(Kind::Png),
        "jpg" | "jpeg" => Ok(Kind::Jpeg),
        "webp" => Ok(Kind::Webp),
        "svg" => Err(
            "it is an SVG drawing, and a drawing enters a story as an asset of a set, \
                      which is sanitized: export it as a PNG, or add it to a set"
                .to_owned(),
        ),
        _ => Err(format!("its name ends in `.{extension}`, and {MANY_KINDS}")),
    }
}

fn magic_matches(kind: Kind, bytes: &[u8]) -> bool {
    match kind {
        Kind::Png => bytes.starts_with(&PNG_SIGNATURE),
        Kind::Jpeg => bytes.starts_with(&[0xFF, 0xD8, 0xFF]),
        Kind::Webp => bytes.starts_with(b"RIFF") && bytes.get(8..12) == Some(b"WEBP".as_slice()),
    }
}

/// Walks a PNG's chunks from its signature to `IEND`, keeping only those that draw it.
fn png(bytes: &[u8]) -> Result<Parsed, String> {
    let mut out = PNG_SIGNATURE.to_vec();
    let mut removed = Vec::new();
    let mut size = None;
    let mut animated = false;
    let mut pos = PNG_SIGNATURE.len();
    loop {
        let (Some(length), Some(kind)) = (u32_be(bytes, pos), slice(bytes, pos + 4, 4)) else {
            return Err("it ends before its chunk `IEND`".to_owned());
        };
        let name = fourcc(kind);
        let end = usize::try_from(length)
            .ok()
            .and_then(|length| length.checked_add(pos + 12))
            .filter(|&end| end <= bytes.len())
            .ok_or_else(|| format!("its chunk `{name}` runs past the end of the file"))?;
        let chunk = bytes.get(pos..end).unwrap_or_default();
        let data = chunk
            .get(8..chunk.len().saturating_sub(4))
            .unwrap_or_default();
        if size.is_none() {
            if kind != b"IHDR" {
                return Err(format!(
                    "its first chunk is `{name}`, not the header `IHDR` that gives its size"
                ));
            }
            match (data.len(), u32_be(data, 0), u32_be(data, 4)) {
                (13, Some(width), Some(height)) => size = Some((width, height)),
                (other, ..) => {
                    return Err(format!(
                        "its chunk `IHDR` has {} bytes, not 13",
                        thousands(other)
                    ));
                }
            }
        }
        if kind == b"acTL" {
            animated = true;
        }
        if PNG_KEPT.iter().any(|kept| kept.as_slice() == kind) {
            out.extend_from_slice(chunk);
        } else {
            let words = match kind {
                b"eXIf" => "EXIF".to_owned(),
                b"tEXt" | b"zTXt" | b"iTXt"
                    if data.split(|&b| b == 0).next() == Some(XMP_KEYWORD) =>
                {
                    "XMP".to_owned()
                }
                b"tEXt" | b"zTXt" | b"iTXt" => format!("the text chunk `{name}`"),
                _ => format!("the chunk `{name}`"),
            };
            push_once(&mut removed, words);
        }
        pos = end;
        if kind == b"IEND" {
            break;
        }
    }
    if pos < bytes.len() {
        push_once(&mut removed, AFTER_END.to_owned());
    }
    let (width, height) = size.unwrap_or_default();
    Ok(Parsed {
        width,
        height,
        animated,
        orientation: None,
        bytes: out,
        removed,
    })
}

/// Walks a JPEG's segments by their lengths to its image data (SOS), dropping APP1, APP13
/// and comments, and copying the image data to the end as it is.
fn jpeg(bytes: &[u8]) -> Result<Parsed, String> {
    const NO_DATA: &str = "it ends before its image data, the segment SOS";
    let mut out = vec![0xFF, 0xD8];
    let mut removed = Vec::new();
    let mut size = None;
    let mut orientation = None;
    let mut pos = 2;
    loop {
        match bytes.get(pos) {
            Some(0xFF) => {}
            Some(_) => return Err(broken_at(pos)),
            None => return Err(NO_DATA.to_owned()),
        }
        while bytes.get(pos) == Some(&0xFF) {
            pos += 1;
        }
        let Some(&marker) = bytes.get(pos) else {
            return Err(NO_DATA.to_owned());
        };
        pos += 1;
        match marker {
            0xD0..=0xD7 | 0x01 => {
                out.extend([0xFF, marker]);
                continue;
            }
            0xDA => {
                if size.is_none() {
                    return Err(
                        "its image data starts before a frame header (SOF) gives its \
                                size"
                            .to_owned(),
                    );
                }
                out.extend([0xFF, 0xDA]);
                out.extend_from_slice(bytes.get(pos..).unwrap_or_default());
                break;
            }
            0xD9 => return Err(NO_DATA.to_owned()),
            0x00 | 0xD8 => return Err(broken_at(pos.saturating_sub(2))),
            _ => {}
        }
        let length = usize::from(u16_be(bytes, pos).ok_or(NO_DATA)?);
        if length < 2 {
            return Err(format!(
                "its segment FF {marker:02X} has a length of {length}, less than the 2 bytes \
                 of the length itself"
            ));
        }
        let segment = slice(bytes, pos, length)
            .ok_or_else(|| format!("its segment FF {marker:02X} runs past the end of the file"))?;
        let data = segment.get(2..).unwrap_or_default();
        pos += length;
        let dropped = match marker {
            0xC0..=0xC3 | 0xC5..=0xC7 | 0xC9..=0xCB | 0xCD..=0xCF => {
                if size.is_none() {
                    let (Some(height), Some(width)) = (u16_be(segment, 3), u16_be(segment, 5))
                    else {
                        return Err(format!(
                            "its frame header FF {marker:02X} is too short to give its size"
                        ));
                    };
                    size = Some((u32::from(width), u32::from(height)));
                }
                None
            }
            0xE1 if data.starts_with(EXIF_HEADER) => {
                if orientation.is_none() {
                    orientation =
                        exif_orientation(data.get(EXIF_HEADER.len()..).unwrap_or_default());
                }
                Some("EXIF")
            }
            0xE1 if data.starts_with(XMP_HEADER) || data.starts_with(XMP_EXTENSION_HEADER) => {
                Some("XMP")
            }
            0xE1 => Some("the segment APP1"),
            0xED => Some("Photoshop's data (APP13)"),
            0xFE => Some("a comment"),
            _ => None,
        };
        if let Some(words) = dropped {
            push_once(&mut removed, words.to_owned());
        } else {
            out.extend([0xFF, marker]);
            out.extend_from_slice(segment);
        }
    }
    let (width, height) = size.unwrap_or_default();
    Ok(Parsed {
        width,
        height,
        animated: false,
        orientation,
        bytes: out,
        removed,
    })
}

fn broken_at(pos: usize) -> String {
    format!(
        "its segments break at byte {}, where a marker was expected",
        thousands(pos)
    )
}

/// The orientation (tag 0x0112) of the first directory of an EXIF block, which starts at
/// its TIFF header. A block that does not hold one where it should gives `None`.
fn exif_orientation(tiff: &[u8]) -> Option<u16> {
    let little = match tiff.get(..2)? {
        b"II" => true,
        b"MM" => false,
        _ => return None,
    };
    let u16_at = |at: usize| {
        let pair = [*tiff.get(at)?, *tiff.get(at.checked_add(1)?)?];
        Some(if little {
            u16::from_le_bytes(pair)
        } else {
            u16::from_be_bytes(pair)
        })
    };
    let u32_at = |at: usize| {
        let four: [u8; 4] = slice(tiff, at, 4)?.try_into().ok()?;
        Some(if little {
            u32::from_le_bytes(four)
        } else {
            u32::from_be_bytes(four)
        })
    };
    if u16_at(2)? != 42 {
        return None;
    }
    let directory = usize::try_from(u32_at(4)?).ok()?;
    let count = usize::from(u16_at(directory)?);
    for index in 0..count {
        let entry = directory
            .checked_add(2)?
            .checked_add(index.checked_mul(12)?)?;
        if u16_at(entry)? == 0x0112 {
            let is_short = u16_at(entry.checked_add(2)?)? == 3;
            let count = u32_at(entry.checked_add(4)?)?;
            return (is_short && count >= 1)
                .then(|| u16_at(entry.checked_add(8)?))
                .flatten();
        }
    }
    None
}

/// Walks a WebP's RIFF chunks, reading the size from its first chunk, dropping `EXIF` and
/// `XMP `, clearing their flags in `VP8X` and writing the RIFF size again.
fn webp(bytes: &[u8]) -> Result<Parsed, String> {
    let riff_size = u32_le(bytes, 4).unwrap_or_default();
    let riff_end = usize::try_from(riff_size)
        .ok()
        .and_then(|size| size.checked_add(8))
        .unwrap_or(usize::MAX);
    if riff_end < 12 {
        return Err(format!(
            "its RIFF header gives a size of {}, too small for a WebP file",
            thousands(riff_size)
        ));
    }
    let body = bytes.get(..riff_end).ok_or_else(|| {
        format!(
            "it is shorter than the {} bytes its RIFF header says",
            thousands(u64::from(riff_size) + 8)
        )
    })?;
    let mut out = b"RIFF\0\0\0\0WEBP".to_vec();
    let mut removed = Vec::new();
    let mut size = None;
    let mut animated = false;
    let mut pos = 12;
    while pos < riff_end {
        let (Some(kind), Some(length)) = (slice(body, pos, 4), u32_le(body, pos + 4)) else {
            return Err("it ends inside the header of a chunk".to_owned());
        };
        let name = fourcc(kind);
        let data = usize::try_from(length)
            .ok()
            .and_then(|length| slice(body, pos + 8, length))
            .ok_or_else(|| format!("its chunk `{name}` runs past the end of the file"))?;
        let padded = data.len() + data.len() % 2;
        pos = (pos + 8 + padded).min(riff_end);
        if size.is_none() {
            let (width, height, flags) = webp_size(kind, data)?;
            size = Some((width, height));
            animated |= flags & 0x02 != 0;
        }
        match kind {
            b"EXIF" => push_once(&mut removed, "EXIF".to_owned()),
            b"XMP " => push_once(&mut removed, "XMP".to_owned()),
            _ => {
                if kind == b"ANIM" || kind == b"ANMF" {
                    animated = true;
                }
                out.extend_from_slice(kind);
                out.extend(length.to_le_bytes());
                let start = out.len();
                out.extend_from_slice(data);
                if kind == b"VP8X"
                    && let Some(flags) = out.get_mut(start)
                {
                    *flags &= !(0x08 | 0x04);
                }
                if data.len() % 2 == 1 {
                    out.push(0);
                }
            }
        }
    }
    let Some((width, height)) = size else {
        return Err("it has no image chunk".to_owned());
    };
    if riff_end < bytes.len() {
        push_once(&mut removed, AFTER_END.to_owned());
    }
    let written = u32::try_from(out.len() - 8).unwrap_or(u32::MAX);
    if let Some(field) = out.get_mut(4..8) {
        field.copy_from_slice(&written.to_le_bytes());
    }
    Ok(Parsed {
        width,
        height,
        animated,
        orientation: None,
        bytes: out,
        removed,
    })
}

/// The width, height and `VP8X` flags (0 for the simple formats) of a WebP's first chunk.
fn webp_size(kind: &[u8], data: &[u8]) -> Result<(u32, u32, u8), String> {
    match kind {
        b"VP8 " => {
            let (Some(b"\x9D\x01\x2A"), Some(width), Some(height)) =
                (data.get(3..6), u16_le(data, 6), u16_le(data, 8))
            else {
                return Err("its chunk `VP8 ` does not hold the header of a key frame".to_owned());
            };
            Ok((u32::from(width & 0x3FFF), u32::from(height & 0x3FFF), 0))
        }
        b"VP8L" => {
            let (Some(0x2F), Some(bits)) = (data.first(), u32_le(data, 1)) else {
                return Err(
                    "its chunk `VP8L` does not start with the signature 0x2F and a size".to_owned(),
                );
            };
            Ok(((bits & 0x3FFF) + 1, ((bits >> 14) & 0x3FFF) + 1, 0))
        }
        b"VP8X" => {
            let (Some(&flags), Some(width), Some(height)) =
                (data.first(), u24_le(data, 4), u24_le(data, 7))
            else {
                return Err("its chunk `VP8X` is too short to give its size".to_owned());
            };
            Ok((width + 1, height + 1, flags))
        }
        _ => Err(format!(
            "its first chunk is `{}`, not `VP8 `, `VP8L` or `VP8X`",
            fourcc(kind)
        )),
    }
}

/// The bytes from `start`, `length` of them, when they are all there.
fn slice(bytes: &[u8], start: usize, length: usize) -> Option<&[u8]> {
    bytes.get(start..start.checked_add(length)?)
}

fn array<const N: usize>(bytes: &[u8], at: usize) -> Option<[u8; N]> {
    slice(bytes, at, N)?.try_into().ok()
}

fn u16_be(bytes: &[u8], at: usize) -> Option<u16> {
    array(bytes, at).map(u16::from_be_bytes)
}

fn u16_le(bytes: &[u8], at: usize) -> Option<u16> {
    array(bytes, at).map(u16::from_le_bytes)
}

fn u24_le(bytes: &[u8], at: usize) -> Option<u32> {
    let [a, b, c] = array(bytes, at)?;
    Some(u32::from_le_bytes([a, b, c, 0]))
}

fn u32_be(bytes: &[u8], at: usize) -> Option<u32> {
    array(bytes, at).map(u32::from_be_bytes)
}

fn u32_le(bytes: &[u8], at: usize) -> Option<u32> {
    array(bytes, at).map(u32::from_le_bytes)
}

/// A chunk's four letters for a sentence, each byte that is not a letter, a digit or a
/// space written as `?`, so no byte of a file reaches a message as it is.
fn fourcc(kind: &[u8]) -> String {
    kind.iter()
        .map(|&b| {
            if b.is_ascii_alphanumeric() || b == b' ' {
                char::from(b)
            } else {
                '?'
            }
        })
        .collect()
}

fn push_once(removed: &mut Vec<String>, words: String) {
    if !removed.contains(&words) {
        removed.push(words);
    }
}

/// A count with a comma between each group of three digits: `3,145,728`.
pub(crate) fn thousands(n: impl TryInto<u64>) -> String {
    let digits = n.try_into().unwrap_or(u64::MAX).to_string();
    let mut out = String::with_capacity(digits.len() + digits.len() / 3);
    for (index, digit) in digits.chars().enumerate() {
        if index > 0 && (digits.len() - index) % 3 == 0 {
            out.push(',');
        }
        out.push(digit);
    }
    out
}

#[cfg(test)]
mod tests {
    use super::*;

    // ---- PNG ----

    fn crc32(bytes: &[u8]) -> u32 {
        let mut crc = 0xFFFF_FFFFu32;
        for &byte in bytes {
            crc ^= u32::from(byte);
            for _ in 0..8 {
                crc = if crc & 1 == 1 {
                    (crc >> 1) ^ 0xEDB8_8320
                } else {
                    crc >> 1
                };
            }
        }
        !crc
    }

    fn chunk(kind: [u8; 4], data: &[u8]) -> Vec<u8> {
        let mut out = u32::try_from(data.len()).unwrap().to_be_bytes().to_vec();
        out.extend_from_slice(&kind);
        out.extend_from_slice(data);
        let crc = crc32(&out[4..]);
        out.extend(crc.to_be_bytes());
        out
    }

    fn ihdr(width: u32, height: u32) -> Vec<u8> {
        let mut data = width.to_be_bytes().to_vec();
        data.extend(height.to_be_bytes());
        data.extend([8, 6, 0, 0, 0]);
        chunk(*b"IHDR", &data)
    }

    fn png_of(chunks: &[Vec<u8>]) -> Vec<u8> {
        let mut out = PNG_SIGNATURE.to_vec();
        for c in chunks {
            out.extend_from_slice(c);
        }
        out
    }

    fn simple_png(width: u32, height: u32) -> Vec<u8> {
        png_of(&[
            ihdr(width, height),
            chunk(*b"IDAT", &[0x78, 0x9C, 0x63, 0x00, 0x00]),
            chunk(*b"IEND", &[]),
        ])
    }

    /// The chunks of a PNG, each with its CRC checked.
    fn png_chunks(bytes: &[u8]) -> Vec<String> {
        let mut pos = 8;
        let mut kinds = Vec::new();
        while pos < bytes.len() {
            let length = usize::try_from(u32_be(bytes, pos).unwrap()).unwrap();
            let body = &bytes[pos + 4..pos + 8 + length];
            let crc = u32_be(bytes, pos + 8 + length).unwrap();
            assert_eq!(crc, crc32(body), "the CRC of a kept chunk");
            kinds.push(fourcc(&body[..4]));
            pos += 12 + length;
        }
        kinds
    }

    #[test]
    fn a_png_gives_its_size_and_stays_whole() {
        let png = simple_png(640, 480);
        let image = check("shots/a.PNG", &png).unwrap();
        assert_eq!(image.kind, Kind::Png);
        assert_eq!((image.width, image.height), (640, 480));
        assert_eq!(image.bytes, png);
        assert!(image.removed.is_empty());
    }

    #[test]
    fn a_png_loses_its_metadata_and_keeps_its_crcs() {
        let png = png_of(&[
            ihdr(32, 16),
            chunk(*b"tEXt", b"Comment\0taken at home"),
            chunk(*b"iTXt", b"XML:com.adobe.xmp\0\0\0\0\0<x:xmpmeta/>"),
            chunk(*b"eXIf", b"MM\0\x2A\0\0\0\x08\0\0"),
            chunk(*b"sRGB", &[0]),
            chunk(*b"tIME", &[7, 234, 12, 13, 10, 0, 0]),
            chunk(*b"zTXt", b"Author\0\0x"),
            chunk(*b"tEXt", b"Software\0paint"),
            chunk(*b"pHYs", &[0, 0, 11, 19, 0, 0, 11, 19, 1]),
            chunk(*b"IDAT", &[1, 2, 3]),
            chunk(*b"tIME", &[7, 234, 12, 13, 10, 0, 1]),
            chunk(*b"IEND", &[]),
        ]);
        let image = check("a.png", &png).unwrap();
        assert_eq!(
            image.removed,
            [
                "the text chunk `tEXt`",
                "XMP",
                "EXIF",
                "the chunk `tIME`",
                "the text chunk `zTXt`",
                "the chunk `pHYs`",
            ]
        );
        assert_eq!(png_chunks(&image.bytes), ["IHDR", "sRGB", "IDAT", "IEND"]);
        let again = check("a.png", &image.bytes).unwrap();
        assert_eq!((again.width, again.height), (32, 16));
        assert!(again.removed.is_empty());
        assert_eq!(again.bytes, image.bytes);
    }

    #[test]
    fn a_png_keeps_its_palette_transparency_and_profile() {
        let png = png_of(&[
            ihdr(2, 2),
            chunk(*b"iCCP", b"icc\0\0\x78\x9C"),
            chunk(*b"PLTE", &[0, 0, 0, 255, 255, 255]),
            chunk(*b"tRNS", &[0, 255]),
            chunk(*b"IDAT", &[1]),
            chunk(*b"IEND", &[]),
        ]);
        let image = check("a.png", &png).unwrap();
        assert_eq!(image.bytes, png);
        assert!(image.removed.is_empty());
    }

    #[test]
    fn a_png_loses_the_bytes_after_its_end() {
        let mut png = simple_png(4, 4);
        let whole = png.clone();
        png.extend_from_slice(b"hidden");
        let image = check("a.png", &png).unwrap();
        assert_eq!(image.bytes, whole);
        assert_eq!(image.removed, ["the bytes after its end"]);
    }

    #[test]
    fn a_broken_png_is_refused() {
        let no_header = png_of(&[chunk(*b"IDAT", &[1]), chunk(*b"IEND", &[])]);
        assert_eq!(
            check("a.png", &no_header).unwrap_err(),
            "its first chunk is `IDAT`, not the header `IHDR` that gives its size"
        );
        let short_header = png_of(&[chunk(*b"IHDR", &[0; 12]), chunk(*b"IEND", &[])]);
        assert_eq!(
            check("a.png", &short_header).unwrap_err(),
            "its chunk `IHDR` has 12 bytes, not 13"
        );
        let no_end = png_of(&[ihdr(4, 4), chunk(*b"IDAT", &[1])]);
        assert_eq!(
            check("a.png", &no_end).unwrap_err(),
            "it ends before its chunk `IEND`"
        );
        let mut long = png_of(&[ihdr(4, 4)]);
        long.extend([0, 0, 1, 0]);
        long.extend_from_slice(b"IDAT");
        long.extend([1, 2, 3]);
        assert_eq!(
            check("a.png", &long).unwrap_err(),
            "its chunk `IDAT` runs past the end of the file"
        );
        let mut odd_name = png_of(&[ihdr(4, 4)]);
        odd_name.extend([0xFF, 0xFF, 0xFF, 0xFF, b'`', 0, b'a', b'b']);
        assert_eq!(
            check("a.png", &odd_name).unwrap_err(),
            "its chunk `??ab` runs past the end of the file"
        );
    }

    #[test]
    fn an_animated_png_is_refused() {
        let png = png_of(&[
            ihdr(4, 4),
            chunk(*b"acTL", &[0, 0, 0, 2, 0, 0, 0, 0]),
            chunk(*b"IDAT", &[1]),
            chunk(*b"IEND", &[]),
        ]);
        assert_eq!(
            check("a.png", &png).unwrap_err(),
            "it is animated, and a story's image stands still: its motion would play on the \
             browser's clock, outside the story's, and past reduced motion. Save one frame"
        );
    }

    // ---- JPEG ----

    fn segment(marker: u8, data: &[u8]) -> Vec<u8> {
        let mut out = vec![0xFF, marker];
        out.extend(u16::try_from(data.len() + 2).unwrap().to_be_bytes());
        out.extend_from_slice(data);
        out
    }

    fn sof0(width: u16, height: u16) -> Vec<u8> {
        let mut data = vec![8];
        data.extend(height.to_be_bytes());
        data.extend(width.to_be_bytes());
        data.extend([1, 1, 0x11, 0]);
        segment(0xC0, &data)
    }

    fn exif(orientation: u16, little: bool) -> Vec<u8> {
        let mut data = EXIF_HEADER.to_vec();
        let u16b = |v: u16| {
            if little {
                v.to_le_bytes()
            } else {
                v.to_be_bytes()
            }
        };
        let u32b = |v: u32| {
            if little {
                v.to_le_bytes()
            } else {
                v.to_be_bytes()
            }
        };
        data.extend_from_slice(if little { b"II" } else { b"MM" });
        data.extend(u16b(42));
        data.extend(u32b(8));
        data.extend(u16b(2));
        // 0x010F Make, ASCII, 4 bytes in the entry.
        data.extend(u16b(0x010F));
        data.extend(u16b(2));
        data.extend(u32b(4));
        data.extend_from_slice(b"Cam\0");
        // 0x0112 Orientation, SHORT, 1, left-justified.
        data.extend(u16b(0x0112));
        data.extend(u16b(3));
        data.extend(u32b(1));
        data.extend(u16b(orientation));
        data.extend([0, 0]);
        data.extend([0, 0, 0, 0]);
        segment(0xE1, &data)
    }

    fn scan() -> Vec<u8> {
        let mut out = segment(0xDA, &[1, 1, 0, 0, 0x3F, 0]);
        // Image data, with a stuffed byte and a restart marker, then the end.
        out.extend([0x12, 0xFF, 0x00, 0x34, 0xFF, 0xD0, 0x56, 0xFF, 0xD9]);
        out
    }

    fn jpeg_of(parts: &[Vec<u8>]) -> Vec<u8> {
        let mut out = vec![0xFF, 0xD8];
        for p in parts {
            out.extend_from_slice(p);
        }
        out
    }

    fn app0() -> Vec<u8> {
        segment(0xE0, b"JFIF\0\x01\x01\0\0\x01\0\x01\0\0")
    }

    fn simple_jpeg(width: u16, height: u16) -> Vec<u8> {
        jpeg_of(&[app0(), sof0(width, height), scan()])
    }

    #[test]
    fn a_jpeg_gives_its_size_and_stays_whole() {
        let jpeg = simple_jpeg(1024, 768);
        for path in ["a.jpg", "b.JPEG", "dir.x/c.Jpg"] {
            let image = check(path, &jpeg).unwrap();
            assert_eq!(image.kind, Kind::Jpeg);
            assert_eq!((image.width, image.height), (1024, 768));
            assert_eq!(image.bytes, jpeg);
            assert!(image.removed.is_empty());
        }
    }

    #[test]
    fn a_jpeg_loses_its_metadata_and_keeps_its_image_data() {
        let mut xmp = XMP_HEADER.to_vec();
        xmp.extend_from_slice(b"<x:xmpmeta/>");
        let jpeg = jpeg_of(&[
            app0(),
            exif(1, false),
            segment(0xE1, &xmp),
            segment(0xE1, b"Other\0stuff"),
            segment(0xED, b"Photoshop 3.0\0..."),
            segment(0xFE, b"made at home"),
            segment(0xE2, b"ICC_PROFILE\0\x01\x01"),
            segment(0xDB, &[0; 65]),
            segment(0xFE, b"again"),
            sof0(8, 8),
            scan(),
        ]);
        let image = check("a.jpg", &jpeg).unwrap();
        assert_eq!(
            image.removed,
            [
                "EXIF",
                "XMP",
                "the segment APP1",
                "Photoshop's data (APP13)",
                "a comment",
            ]
        );
        let expected = jpeg_of(&[
            app0(),
            segment(0xE2, b"ICC_PROFILE\0\x01\x01"),
            segment(0xDB, &[0; 65]),
            sof0(8, 8),
            scan(),
        ]);
        assert_eq!(image.bytes, expected);
        let again = check("a.jpg", &image.bytes).unwrap();
        assert_eq!((again.width, again.height), (8, 8));
        assert!(again.removed.is_empty());
    }

    #[test]
    fn a_jpeg_with_fill_bytes_and_standalone_markers_is_walked() {
        let mut jpeg = vec![0xFF, 0xD8, 0xFF, 0xFF];
        jpeg.extend(app0());
        jpeg.extend([0xFF, 0x01]);
        jpeg.extend(sof0(3, 5));
        jpeg.extend(scan());
        let image = check("a.jpg", &jpeg).unwrap();
        assert_eq!((image.width, image.height), (3, 5));
    }

    #[test]
    fn a_jpeg_thumbnail_does_not_give_the_size() {
        // An APP1 that holds a whole small JPEG of 160 by 120 before the real frame.
        let mut thumbnail = EXIF_HEADER.to_vec();
        thumbnail.extend_from_slice(b"II\x2A\0\x08\0\0\0\0\0");
        thumbnail.extend(simple_jpeg(160, 120));
        let jpeg = jpeg_of(&[segment(0xE1, &thumbnail), sof0(640, 480), scan()]);
        let image = check("a.jpg", &jpeg).unwrap();
        assert_eq!((image.width, image.height), (640, 480));
        assert_eq!(image.removed, ["EXIF"]);
    }

    #[test]
    fn a_turned_jpeg_is_refused() {
        for little in [true, false] {
            let jpeg = jpeg_of(&[exif(6, little), sof0(8, 8), scan()]);
            assert_eq!(
                check("a.jpg", &jpeg).unwrap_err(),
                "its EXIF orientation is 6, so it would be drawn turned: save it upright, with \
                 an orientation of 1"
            );
            let upright = jpeg_of(&[exif(1, little), sof0(8, 8), scan()]);
            assert_eq!(check("a.jpg", &upright).unwrap().removed, ["EXIF"]);
        }
    }

    #[test]
    fn a_malformed_exif_is_removed_without_an_orientation() {
        let mut bad = EXIF_HEADER.to_vec();
        bad.extend_from_slice(b"MM\0\x2A\xFF\xFF\xFF\xF0");
        let mut wrong_type = exif(6, true);
        // The type of the orientation entry: 4 (LONG) instead of 3 (SHORT).
        let at = 4 + EXIF_HEADER.len() + 8 + 2 + 12 + 2;
        wrong_type[at] = 4;
        for app1 in [segment(0xE1, &bad), segment(0xE1, EXIF_HEADER), wrong_type] {
            let jpeg = jpeg_of(&[app1, sof0(8, 8), scan()]);
            let image = check("a.jpg", &jpeg).unwrap();
            assert_eq!(image.removed, ["EXIF"]);
        }
    }

    #[test]
    fn a_broken_jpeg_is_refused() {
        let no_frame = jpeg_of(&[app0(), scan()]);
        assert_eq!(
            check("a.jpg", &no_frame).unwrap_err(),
            "its image data starts before a frame header (SOF) gives its size"
        );
        let mut long = jpeg_of(&[app0()]);
        long.extend([0xFF, 0xE1, 0x10, 0x00, 1, 2]);
        assert_eq!(
            check("a.jpg", &long).unwrap_err(),
            "its segment FF E1 runs past the end of the file"
        );
        let cut = jpeg_of(&[app0(), sof0(8, 8)]);
        assert_eq!(
            check("a.jpg", &cut).unwrap_err(),
            "it ends before its image data, the segment SOS"
        );
        let mut stray = jpeg_of(&[app0()]);
        stray.push(0x00);
        assert_eq!(
            check("a.jpg", &stray).unwrap_err(),
            "its segments break at byte 20, where a marker was expected"
        );
        let short_frame = jpeg_of(&[segment(0xC2, &[8, 0]), scan()]);
        assert_eq!(
            check("a.jpg", &short_frame).unwrap_err(),
            "its frame header FF C2 is too short to give its size"
        );
        let zero_length = jpeg_of(&[vec![0xFF, 0xE0, 0, 1], scan()]);
        assert_eq!(
            check("a.jpg", &zero_length).unwrap_err(),
            "its segment FF E0 has a length of 1, less than the 2 bytes of the length itself"
        );
    }

    #[test]
    fn every_frame_marker_gives_the_size() {
        for marker in [
            0xC0, 0xC1, 0xC2, 0xC3, 0xC5, 0xC6, 0xC7, 0xC9, 0xCA, 0xCB, 0xCD, 0xCE, 0xCF,
        ] {
            let mut frame = sof0(12, 34);
            frame[1] = marker;
            let jpeg = jpeg_of(&[frame, scan()]);
            let image = check("a.jpg", &jpeg).unwrap();
            assert_eq!((image.width, image.height), (12, 34), "marker {marker:02X}");
        }
        // C4 (a Huffman table) is not a frame.
        let mut table = sof0(12, 34);
        table[1] = 0xC4;
        assert!(check("a.jpg", &jpeg_of(&[table, scan()])).is_err());
    }

    // ---- WebP ----

    fn riff_chunk(kind: [u8; 4], data: &[u8]) -> Vec<u8> {
        let mut out = kind.to_vec();
        out.extend(u32::try_from(data.len()).unwrap().to_le_bytes());
        out.extend_from_slice(data);
        if data.len() % 2 == 1 {
            out.push(0);
        }
        out
    }

    fn webp_of(chunks: &[Vec<u8>]) -> Vec<u8> {
        let body: Vec<u8> = chunks.concat();
        let mut out = b"RIFF".to_vec();
        out.extend(u32::try_from(body.len() + 4).unwrap().to_le_bytes());
        out.extend_from_slice(b"WEBP");
        out.extend(body);
        out
    }

    fn vp8(width: u16, height: u16) -> Vec<u8> {
        let mut data = vec![0x50, 0x01, 0x00, 0x9D, 0x01, 0x2A];
        data.extend(width.to_le_bytes());
        data.extend(height.to_le_bytes());
        data.extend([0x11, 0x22, 0x33]);
        riff_chunk(*b"VP8 ", &data)
    }

    fn vp8l(width: u32, height: u32) -> Vec<u8> {
        let bits = (width - 1) | ((height - 1) << 14) | (1 << 28);
        let mut data = vec![0x2F];
        data.extend(bits.to_le_bytes());
        data.extend([0xAA, 0xBB]);
        riff_chunk(*b"VP8L", &data)
    }

    fn vp8x(flags: u8, width: u32, height: u32) -> Vec<u8> {
        let mut data = vec![flags, 0, 0, 0];
        data.extend(&(width - 1).to_le_bytes()[..3]);
        data.extend(&(height - 1).to_le_bytes()[..3]);
        riff_chunk(*b"VP8X", &data)
    }

    #[test]
    fn a_lossy_webp_gives_its_size() {
        let webp = webp_of(&[vp8(300, 200)]);
        let image = check("a.WebP", &webp).unwrap();
        assert_eq!(image.kind, Kind::Webp);
        assert_eq!((image.width, image.height), (300, 200));
        assert_eq!(image.bytes, webp);
        assert!(image.removed.is_empty());
        // The two high bits of each side are the scale, not the size.
        let scaled = webp_of(&[vp8(0x012C | 0xC000, 0x00C8 | 0x4000)]);
        let image = check("a.webp", &scaled).unwrap();
        assert_eq!((image.width, image.height), (300, 200));
    }

    #[test]
    fn a_lossless_webp_gives_its_size() {
        let webp = webp_of(&[vp8l(16_384, 3)]);
        assert_eq!(
            check("a.webp", &webp).unwrap_err(),
            "it is 16,384 by 3 pixels, more than the 8,192 a side and 16,777,216 in all an \
             image may have"
        );
        let webp = webp_of(&[vp8l(1000, 77)]);
        let image = check("a.webp", &webp).unwrap();
        assert_eq!((image.width, image.height), (1000, 77));
        assert_eq!(image.bytes, webp);
    }

    #[test]
    fn an_extended_webp_gives_its_canvas() {
        let webp = webp_of(&[vp8x(0x10, 5000, 3000), vp8(5000, 3000)]);
        let image = check("a.webp", &webp).unwrap();
        assert_eq!((image.width, image.height), (5000, 3000));
        assert_eq!(image.bytes, webp);
    }

    #[test]
    fn a_webp_loses_its_metadata_and_its_size_is_written_again() {
        let webp = webp_of(&[
            vp8x(0x20 | 0x10 | 0x08 | 0x04, 64, 48),
            riff_chunk(*b"ICCP", b"icc"),
            riff_chunk(*b"ALPH", &[0, 1]),
            vp8(64, 48),
            riff_chunk(*b"EXIF", b"MM\0\x2A\0\0\0\x08\0"),
            riff_chunk(*b"XMP ", b"<x:xmpmeta/>"),
            riff_chunk(*b"EXIF", b"II"),
        ]);
        let image = check("a.webp", &webp).unwrap();
        assert_eq!(image.removed, ["EXIF", "XMP"]);
        let expected = webp_of(&[
            vp8x(0x20 | 0x10, 64, 48),
            riff_chunk(*b"ICCP", b"icc"),
            riff_chunk(*b"ALPH", &[0, 1]),
            vp8(64, 48),
        ]);
        assert_eq!(image.bytes, expected);
        assert_eq!(
            usize::try_from(u32_le(&image.bytes, 4).unwrap()).unwrap(),
            image.bytes.len() - 8
        );
        let again = check("a.webp", &image.bytes).unwrap();
        assert_eq!((again.width, again.height), (64, 48));
        assert!(again.removed.is_empty());
    }

    #[test]
    fn a_webp_loses_the_bytes_after_its_riff() {
        let mut webp = webp_of(&[vp8(2, 2)]);
        let whole = webp.clone();
        webp.extend_from_slice(b"tail");
        let image = check("a.webp", &webp).unwrap();
        assert_eq!(image.bytes, whole);
        assert_eq!(image.removed, ["the bytes after its end"]);
    }

    #[test]
    fn an_animated_webp_is_refused() {
        let flagged = webp_of(&[vp8x(0x02, 4, 4), riff_chunk(*b"ANIM", &[0; 6])]);
        let unflagged = webp_of(&[vp8x(0, 4, 4), riff_chunk(*b"ANMF", &[0; 16])]);
        let only_flag = webp_of(&[vp8x(0x02, 4, 4), vp8(4, 4)]);
        for webp in [flagged, unflagged, only_flag] {
            assert!(
                check("a.webp", &webp)
                    .unwrap_err()
                    .starts_with("it is animated")
            );
        }
    }

    #[test]
    fn a_broken_webp_is_refused() {
        let mut short = webp_of(&[vp8(2, 2)]);
        short.truncate(short.len() - 1);
        assert_eq!(
            check("a.webp", &short).unwrap_err(),
            format!(
                "it is shorter than the {} bytes its RIFF header says",
                short.len() + 1
            )
        );
        let mut tiny = webp_of(&[]);
        tiny[4..8].copy_from_slice(&2u32.to_le_bytes());
        assert_eq!(
            check("a.webp", &tiny).unwrap_err(),
            "its RIFF header gives a size of 2, too small for a WebP file"
        );
        assert_eq!(
            check("a.webp", &webp_of(&[])).unwrap_err(),
            "it has no image chunk"
        );
        assert_eq!(
            check("a.webp", &webp_of(&[riff_chunk(*b"EXIF", b"x")])).unwrap_err(),
            "its first chunk is `EXIF`, not `VP8 `, `VP8L` or `VP8X`"
        );
        let mut long = vp8(2, 2);
        long[4] = 0x7F;
        assert_eq!(
            check("a.webp", &webp_of(&[long])).unwrap_err(),
            "its chunk `VP8 ` runs past the end of the file"
        );
        let mut not_key = vp8(2, 2);
        not_key[8 + 3] = 0;
        assert_eq!(
            check("a.webp", &webp_of(&[not_key])).unwrap_err(),
            "its chunk `VP8 ` does not hold the header of a key frame"
        );
        let mut no_signature = vp8l(2, 2);
        no_signature[8] = 0x2E;
        assert_eq!(
            check("a.webp", &webp_of(&[no_signature])).unwrap_err(),
            "its chunk `VP8L` does not start with the signature 0x2F and a size"
        );
        assert_eq!(
            check("a.webp", &webp_of(&[riff_chunk(*b"VP8X", &[0; 8])])).unwrap_err(),
            "its chunk `VP8X` is too short to give its size"
        );
        let mut cut_header = webp_of(&[vp8(2, 2)]);
        cut_header.extend_from_slice(b"EX");
        let riff = u32::try_from(cut_header.len() - 8).unwrap();
        cut_header[4..8].copy_from_slice(&riff.to_le_bytes());
        assert_eq!(
            check("a.webp", &cut_header).unwrap_err(),
            "it ends inside the header of a chunk"
        );
    }

    // ---- The rules common to every kind ----

    #[test]
    fn the_extension_decides_the_kind() {
        assert_eq!(
            check("art/logo.SVG", b"<svg/>").unwrap_err(),
            "it is an SVG drawing, and a drawing enters a story as an asset of a set, which is \
             sanitized: export it as a PNG, or add it to a set"
        );
        assert_eq!(
            check("a/b.gif", b"GIF89a").unwrap_err(),
            "its name ends in `.gif`, and an image of a story is a PNG, a JPEG or a WebP file"
        );
        assert_eq!(
            check("a/b.TIFF", b"").unwrap_err(),
            "its name ends in `.TIFF`, and an image of a story is a PNG, a JPEG or a WebP file"
        );
        for path in ["picture", "dir.png/picture", "picture."] {
            assert_eq!(
                check(path, &simple_png(1, 1)).unwrap_err(),
                "it has no extension, and an image of a story is a PNG, a JPEG or a WebP file"
            );
        }
        assert_eq!(check("dir\\a.png", &simple_png(1, 1)).unwrap().width, 1);
    }

    #[test]
    fn too_many_bytes_are_refused_before_anything_else() {
        let big = vec![0; 3 * 1024 * 1024];
        assert_eq!(
            check("a.png", &big).unwrap_err(),
            "it has 3,145,728 bytes, more than the 2,097,152 an image may have"
        );
        let mut at_limit = simple_jpeg(2, 2);
        at_limit.resize(MAX_IMAGE_BYTES, 0);
        assert!(check("a.jpg", &at_limit).is_ok());
    }

    #[test]
    fn the_first_bytes_must_match_the_name() {
        assert_eq!(
            check("a.png", &simple_jpeg(1, 1)).unwrap_err(),
            "its name says PNG and its first bytes are not those of a PNG file"
        );
        assert_eq!(
            check("a.jpeg", &simple_png(1, 1)).unwrap_err(),
            "its name says JPEG and its first bytes are not those of a JPEG file"
        );
        let mut wrong = webp_of(&[vp8(1, 1)]);
        wrong[8..12].copy_from_slice(b"WAVE");
        assert_eq!(
            check("a.webp", &wrong).unwrap_err(),
            "its name says WebP and its first bytes are not those of a WebP file"
        );
        assert!(check("a.png", b"").is_err());
    }

    #[test]
    fn a_side_of_zero_is_refused() {
        let message = "its header says it is 0 by 5 pixels, and an image has at least one pixel \
                       a side";
        assert_eq!(check("a.png", &simple_png(0, 5)).unwrap_err(), message);
        assert_eq!(check("a.jpg", &simple_jpeg(0, 5)).unwrap_err(), message);
        assert_eq!(
            check("a.webp", &webp_of(&[vp8(0, 5)])).unwrap_err(),
            message
        );
    }

    #[test]
    fn the_limits_of_pixels_are_applied() {
        assert_eq!(
            check("a.png", &simple_png(30_000, 30_000)).unwrap_err(),
            "it is 30,000 by 30,000 pixels, more than the 8,192 a side and 16,777,216 in all an \
             image may have"
        );
        assert!(
            check("a.png", &simple_png(8193, 1)).is_err(),
            "one side too long"
        );
        assert!(
            check("a.png", &simple_png(1, 8193)).is_err(),
            "one side too long"
        );
        assert!(
            check("a.png", &simple_png(8192, 2049)).is_err(),
            "too many in all"
        );
        assert!(
            check("a.png", &simple_png(8192, 2048)).is_ok(),
            "exactly the most"
        );
        assert!(check("a.png", &simple_png(4096, 4096)).is_ok());
        let wide = webp_of(&[vp8x(0, 1 << 24, 1 << 24)]);
        assert!(
            check("a.webp", &wide)
                .unwrap_err()
                .starts_with("it is 16,777,216 by")
        );
    }

    #[test]
    fn the_limits_come_before_the_motion() {
        let png = png_of(&[
            ihdr(9000, 1),
            chunk(*b"acTL", &[0; 8]),
            chunk(*b"IEND", &[]),
        ]);
        assert!(
            check("a.png", &png)
                .unwrap_err()
                .starts_with("it is 9,000 by 1")
        );
    }

    #[test]
    fn counts_are_written_with_commas() {
        assert_eq!(thousands(0u32), "0");
        assert_eq!(thousands(999u32), "999");
        assert_eq!(thousands(1000u32), "1,000");
        assert_eq!(thousands(8192u32), "8,192");
        assert_eq!(thousands(123_456usize), "123,456");
        assert_eq!(thousands(16_777_216u64), "16,777,216");
        assert_eq!(thousands(u64::MAX), "18,446,744,073,709,551,615");
    }

    #[test]
    fn no_input_makes_it_panic() {
        let mut thumbnail = EXIF_HEADER.to_vec();
        thumbnail.extend_from_slice(b"II\x2A\0\x08\0\0\0\0\0");
        thumbnail.extend(simple_jpeg(160, 120));
        let samples: Vec<(&str, Vec<u8>)> = vec![
            (
                "a.png",
                png_of(&[
                    ihdr(32, 16),
                    chunk(*b"tEXt", b"Comment\0x"),
                    chunk(*b"iTXt", b"XML:com.adobe.xmp\0\0\0\0\0<x/>"),
                    chunk(*b"acTL", &[0; 8]),
                    chunk(*b"IDAT", &[1, 2, 3]),
                    chunk(*b"IEND", &[]),
                ]),
            ),
            (
                "a.jpg",
                jpeg_of(&[
                    app0(),
                    exif(6, true),
                    exif(3, false),
                    segment(0xE1, &thumbnail),
                    segment(0xED, b"8BIM"),
                    segment(0xFE, b"c"),
                    sof0(8, 8),
                    scan(),
                ]),
            ),
            (
                "a.webp",
                webp_of(&[
                    vp8x(0x3E, 64, 48),
                    riff_chunk(*b"ANIM", &[0; 6]),
                    vp8(64, 48),
                    riff_chunk(*b"EXIF", b"MM\0"),
                    riff_chunk(*b"XMP ", b"<x/>"),
                ]),
            ),
            ("a.webp", webp_of(&[vp8l(5, 7)])),
        ];
        for (path, bytes) in &samples {
            for end in 0..=bytes.len() {
                let _ = check(path, &bytes[..end]);
            }
            for at in 0..bytes.len() {
                for flip in [0xFF, 0x80, 0x01] {
                    let mut changed = bytes.clone();
                    changed[at] ^= flip;
                    let _ = check(path, &changed);
                    changed.truncate(at + 1);
                    let _ = check(path, &changed);
                }
            }
        }
        let mut state = 0x2545_F491_u32;
        for length in 0..300 {
            let mut noise = Vec::with_capacity(length);
            for _ in 0..length {
                state ^= state << 13;
                state ^= state >> 17;
                state ^= state << 5;
                noise.push(state.to_le_bytes()[0]);
            }
            for (path, prefix) in [
                ("a.png", PNG_SIGNATURE.as_slice()),
                ("a.jpg", [0xFF, 0xD8, 0xFF].as_slice()),
                ("a.webp", b"RIFF\x40\0\0\0WEBP".as_slice()),
            ] {
                let mut bytes = prefix.to_vec();
                bytes.extend_from_slice(&noise);
                let _ = check(path, &bytes);
            }
        }
    }
}
