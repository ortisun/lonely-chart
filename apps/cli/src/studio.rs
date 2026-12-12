//! The studio, carried inside the binary
//! ([design 10](https://github.com/ortisun/lonely-chart/blob/develop/docs/architecture/designs/10-the-studio.md),
//! decision 8).
//!
//! `pnpm studio` builds it into `apps/cli/assets/studio/`, and `pnpm studio:check` in
//! `make check` refuses files that differ from the studio built from its sources. `serve`
//! gives each file at `/<token>/studio/<name>`, the page at `/<token>/studio/`, under a
//! policy that lets the page run its own scripts, its worker and the compiler's WebAssembly,
//! and reach nothing but the server it came from.

use crate::serve::Reply;

/// The policy of every file of the studio: its own scripts, worker, styles and requests, the
/// compilation of WebAssembly, and nothing from anywhere else.
pub const POLICY: &str = "default-src 'none'; script-src 'self' 'wasm-unsafe-eval'; worker-src 'self'; connect-src 'self'; style-src 'self'; img-src 'self' data:; frame-ancestors 'none'; base-uri 'none'; form-action 'none'";

/// The compiler's WebAssembly module, which the studio runs, the page of `serve` loads from
/// the studio's address, and an editable offline file carries in base 64.
pub const COMPILER: &[u8] = include_bytes!("../assets/studio/lcl_wasm.wasm");

/// The files of the studio: the name each is served at, its media type and its bytes.
const FILES: [(&str, &str, &[u8]); 5] = [
    (
        "index.html",
        "text/html; charset=utf-8",
        include_bytes!("../assets/studio/index.html"),
    ),
    (
        "studio.js",
        "text/javascript; charset=utf-8",
        include_bytes!("../assets/studio/studio.js"),
    ),
    (
        "studio.css",
        "text/css; charset=utf-8",
        include_bytes!("../assets/studio/studio.css"),
    ),
    (
        "worker.js",
        "text/javascript; charset=utf-8",
        include_bytes!("../assets/studio/worker.js"),
    ),
    ("lcl_wasm.wasm", "application/wasm", COMPILER),
];

/// The reply for the file `name` of the studio, the page for the empty name, or `None` for a
/// name the studio does not have.
#[must_use]
pub fn file(name: &str) -> Option<Reply> {
    let name = if name.is_empty() { "index.html" } else { name };
    FILES
        .iter()
        .find(|(file, _, _)| *file == name)
        .map(|(_, content_type, bytes)| Reply {
            status: 200,
            content_type,
            body: bytes.to_vec(),
            location: None,
            policy: POLICY,
        })
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn the_page_and_each_file_are_served_under_the_policy_of_the_studio() {
        let page = file("").expect("the page of the studio");
        assert_eq!(page.content_type, "text/html; charset=utf-8");
        assert!(String::from_utf8_lossy(&page.body).contains("<title>lonely-chart studio</title>"));
        for (name, content_type, _) in FILES {
            let reply = file(name).expect("a file of the studio");
            assert_eq!((reply.status, reply.content_type), (200, content_type));
            assert_eq!(reply.policy, POLICY);
            assert!(!reply.body.is_empty());
        }
        assert_eq!(
            &file("lcl_wasm.wasm").expect("the module").body[..4],
            b"\0asm"
        );
    }

    #[test]
    fn a_name_the_studio_does_not_have_is_none() {
        for name in [
            "missing.js",
            "../index.html",
            "index.html/",
            "INDEX.HTML",
            "assets/studio.js",
        ] {
            assert!(file(name).is_none(), "{name}");
        }
    }
}
