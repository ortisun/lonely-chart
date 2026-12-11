//! The exports of the WebAssembly module, which `@lonely-chart/compiler` calls.
//!
//! The module and JavaScript share one input buffer and one output buffer, both owned here.
//! JavaScript asks [`lcl_input`] for room, writes the source there in UTF-8 (then, for
//! [`lcl_compile`], the paths of the package, one a line), calls a function with the lengths,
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
}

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
/// the package, one a line. Gives the length of the answer, a [`crate::Compiled`].
#[unsafe(no_mangle)]
pub extern "C" fn lcl_compile(source: usize, files: usize) -> usize {
    let answer = INPUT.with(|input| {
        let input = input.borrow();
        let text = String::from_utf8_lossy(&input[..source.min(input.len())]);
        let end = (source + files).min(input.len());
        let paths = String::from_utf8_lossy(&input[source.min(end)..end]);
        let paths: Vec<&str> = paths.lines().filter(|line| !line.is_empty()).collect();
        crate::compile(&text, &paths)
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
