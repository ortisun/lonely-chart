//! The exports of the WebAssembly module, which `@lonely-chart/compiler` calls.
//!
//! The module and JavaScript share one input buffer and one output buffer, both owned here.
//! JavaScript asks [`lcl_input`] for room, writes the source there in UTF-8 (then, for
//! [`lcl_compile`] and [`lcl_open`], the paths of the package, one a line, and the texts of
//! some of its files, a JSON object from a path to its text), calls a function with the lengths,
//! and reads the answer, JSON in UTF-8, at [`lcl_output`] for the length the function
//! returned. No pointer from JavaScript is ever read: the module reads only its own buffers.
//!
//! The only code of the repository that allows `unsafe_code` is here, for the attribute
//! `no_mangle` that keeps the names of the exports; no function has an `unsafe` block.
#![allow(unsafe_code)]

use std::cell::RefCell;

thread_local! {
    static INPUT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
    static OUTPUT: RefCell<Vec<u8>> = const { RefCell::new(Vec::new()) };
    /// The document open for editing, one a module: a studio runs one module a document.
    static EDITING: RefCell<Option<crate::Editing>> = const { RefCell::new(None) };
}

/// The input as text: the first `length` bytes.
fn input_text(length: usize) -> String {
    INPUT.with(|input| {
        let input = input.borrow();
        String::from_utf8_lossy(&input[..length.min(input.len())]).into_owned()
    })
}

/// The three parts of the input: the source, the paths one a line, and the texts as JSON.
fn parts(
    input: &[u8],
    source: usize,
    files: usize,
    texts: usize,
) -> (String, String, Vec<(String, String)>) {
    let source_end = source.min(input.len());
    let files_end = (source_end + files).min(input.len());
    let texts_end = (files_end + texts).min(input.len());
    let text = String::from_utf8_lossy(&input[..source_end]).into_owned();
    let paths = String::from_utf8_lossy(&input[source_end..files_end]).into_owned();
    let given = String::from_utf8_lossy(&input[files_end..texts_end]);
    (text, paths, crate::texts_of(&given))
}

/// Open the first `source` bytes of the input for editing, with the next `files` bytes as
/// the paths of its folder, one a line, and the next `texts` bytes as the texts of some of its
/// files, in place of any document open before. Gives the length of the answer, a
/// [`crate::Compiled`].
#[unsafe(no_mangle)]
pub extern "C" fn lcl_open(source: usize, files: usize, texts: usize) -> usize {
    let answer = INPUT.with(|input| {
        let (text, paths, given) = parts(&input.borrow(), source, files, texts);
        let paths: Vec<&str> = paths.lines().filter(|line| !line.is_empty()).collect();
        let given: Vec<(&str, &str)> = given
            .iter()
            .map(|(p, t)| (p.as_str(), t.as_str()))
            .collect();
        let (editing, answer) = crate::Editing::open_with(&text, &paths, &given);
        EDITING.with(|open| *open.borrow_mut() = Some(editing));
        answer
    });
    give(answer)
}

/// Apply the transaction in the first `length` bytes of the input, a
/// [`crate::TransactionInput`], to the open document. Gives the length of the answer, a
/// [`crate::ApplyAnswer`].
#[unsafe(no_mangle)]
pub extern "C" fn lcl_apply(length: usize) -> usize {
    let input = input_text(length);
    let answer = EDITING.with(|open| match open.borrow_mut().as_mut() {
        Some(editing) => editing.apply(&input),
        None => NOTHING_OPEN.to_owned(),
    });
    give(answer)
}

/// Where the path in the first `length` bytes of the input is written in the open document.
/// Gives the length of the answer, a [`crate::Located`].
#[unsafe(no_mangle)]
pub extern "C" fn lcl_locate(length: usize) -> usize {
    let path = input_text(length);
    let answer = EDITING.with(|open| match open.borrow().as_ref() {
        Some(editing) => editing.locate(&path),
        None => "{\"start\":null,\"end\":null}".to_owned(),
    });
    give(answer)
}

/// What the part at the path in the first `length` bytes of the input may hold in the open
/// document. Gives the length of the answer, a [`crate::Described`].
#[unsafe(no_mangle)]
pub extern "C" fn lcl_describe(length: usize) -> usize {
    let path = input_text(length);
    let answer = EDITING.with(|open| match open.borrow().as_ref() {
        Some(editing) => editing.describe(&path),
        None => "{\"description\":null}".to_owned(),
    });
    give(answer)
}

/// The path that holds the place at `index`, in units of UTF-16, in the open document.
/// Gives the length of the answer, a [`crate::PathAt`].
#[unsafe(no_mangle)]
pub extern "C" fn lcl_path_at(index: usize) -> usize {
    let answer = EDITING.with(|open| match open.borrow().as_ref() {
        Some(editing) => editing.path_at(index),
        None => "{\"path\":null}".to_owned(),
    });
    give(answer)
}

/// Every official asset set, with what the open document imports, or with nothing imported
/// when no document is open. Gives the length of the answer, a [`crate::AssetSets`].
#[unsafe(no_mangle)]
pub extern "C" fn lcl_asset_sets() -> usize {
    let answer = EDITING.with(|open| match open.borrow().as_ref() {
        Some(editing) => editing.asset_sets(),
        None => crate::asset_sets(""),
    });
    give(answer)
}

/// What the open document imports of each official set, or nothing imported when no document
/// is open. Gives the length of the answer, a [`crate::AssetImports`].
#[unsafe(no_mangle)]
pub extern "C" fn lcl_asset_imports() -> usize {
    let answer = EDITING.with(|open| match open.borrow().as_ref() {
        Some(editing) => editing.asset_imports(),
        None => crate::asset_imports(""),
    });
    give(answer)
}

/// Give the compiler the asset set in the first `length` bytes of the input, a bundle in JSON.
/// Gives the length of the answer, a [`crate::Provided`].
#[unsafe(no_mangle)]
pub extern "C" fn lcl_provide(length: usize) -> usize {
    let bundle = input_text(length);
    give(crate::provide_set(&bundle))
}

/// The asset sets the document in the first `length` bytes of the input imports whose
/// drawings the compiler does not have yet. Gives the length of the answer, a
/// [`crate::Missing`].
#[unsafe(no_mangle)]
pub extern "C" fn lcl_missing(length: usize) -> usize {
    let source = input_text(length);
    give(crate::missing_sets(&source))
}

/// Compile the open document again, for a set given since. Gives the length of the answer, a
/// [`crate::ApplyAnswer`].
#[unsafe(no_mangle)]
pub extern "C" fn lcl_refresh() -> usize {
    let answer = EDITING.with(|open| match open.borrow_mut().as_mut() {
        Some(editing) => editing.refresh(),
        None => NOTHING_OPEN.to_owned(),
    });
    give(answer)
}

/// The text of the open document. Gives its length in bytes of UTF-8.
#[unsafe(no_mangle)]
pub extern "C" fn lcl_source() -> usize {
    let text = EDITING.with(|open| {
        open.borrow()
            .as_ref()
            .map(|editing| editing.source().to_owned())
            .unwrap_or_default()
    });
    give(text)
}

const NOTHING_OPEN: &str = "{\"applied\":null,\"refused\":{\"operation\":0,\"message\":\"No document is open. Open one first.\",\"problems\":[]}}";

/// Make room for `length` bytes of input and give where JavaScript writes them.
#[unsafe(no_mangle)]
pub extern "C" fn lcl_input(length: usize) -> *mut u8 {
    INPUT.with(|input| {
        let mut input = input.borrow_mut();
        input.clear();
        input.resize(length, 0);
        input.as_mut_ptr()
    })
}

/// Where the answer of the last call starts.
#[unsafe(no_mangle)]
pub extern "C" fn lcl_output() -> *const u8 {
    OUTPUT.with(|output| output.borrow().as_ptr())
}

/// Compile the first `source` bytes of the input, with the next `files` bytes as the paths of
/// the package, one a line, and the next `texts` bytes as the texts of some of its files, a
/// JSON object from a path to its text. Gives the length of the answer, a [`crate::Compiled`].
#[unsafe(no_mangle)]
pub extern "C" fn lcl_compile(source: usize, files: usize, texts: usize) -> usize {
    let answer = INPUT.with(|input| {
        let (text, paths, given) = parts(&input.borrow(), source, files, texts);
        let paths: Vec<&str> = paths.lines().filter(|line| !line.is_empty()).collect();
        let given: Vec<(&str, &str)> = given
            .iter()
            .map(|(p, t)| (p.as_str(), t.as_str()))
            .collect();
        crate::compile_with(&text, &paths, &given)
    });
    give(answer)
}

/// Format the first `source` bytes of the input. Gives the length of the answer, a
/// [`crate::Formatted`].
#[unsafe(no_mangle)]
pub extern "C" fn lcl_format(source: usize) -> usize {
    let answer = INPUT.with(|input| {
        let input = input.borrow();
        crate::format(&String::from_utf8_lossy(&input[..source.min(input.len())]))
    });
    give(answer)
}

fn give(answer: String) -> usize {
    OUTPUT.with(|output| {
        let mut output = output.borrow_mut();
        *output = answer.into_bytes();
        output.len()
    })
}
