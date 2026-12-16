//! `lonely-chart serve`: a local server that plays the documents of a folder in the browser.
//!
//! The server answers only on `127.0.0.1`, only to a `Host` of `127.0.0.1` or `localhost`
//! with its port, and only under a secret token made for the session, so that a web page open
//! in the same browser can neither reach it by DNS rebinding nor guess its addresses. It
//! compiles a document when its page is asked for. It writes in one way only, the documents
//! of its folder saved by the studio, through the checks of [`crate::api`].
//!
//! The answer to a request is a function of the request and the folder, [`answer`], so that
//! the routing rules are tested without a socket.

use std::fmt::Write as _;
use std::io::Write as _;
use std::path::{Path, PathBuf};
use std::process::ExitCode;

use crate::report;

/// The port of `serve` when none is given.
pub const DEFAULT_PORT: u16 = 4747;

/// What the server sends back: a status, a kind of content, the body, and extra headers.
#[derive(Debug, PartialEq, Eq)]
pub struct Reply {
    /// The status code of HTTP.
    pub status: u16,
    /// The media type of the body.
    pub content_type: &'static str,
    /// The page, the text or the bytes of a file.
    pub body: Vec<u8>,
    /// Where a redirection leads.
    pub location: Option<String>,
    /// The content security policy of the reply, sent as a header.
    pub policy: &'static str,
}

/// The policy of the pages the server writes itself: no script, no request, styles in the page.
const PAGE_POLICY: &str = "default-src 'none'; style-src 'unsafe-inline'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'";

/// The policy sent with a document's page, added to the one the page carries: no other site
/// may frame it.
const PLAYER_POLICY: &str = "frame-ancestors 'none'";

/// The body of a request, read up to the limit of a document.
#[derive(Clone, Copy, Debug, PartialEq, Eq)]
pub enum Body<'a> {
    /// The bytes, at most 8 MiB.
    Bytes(&'a [u8]),
    /// More than 8 MiB were sent or announced, and the rest was not read.
    TooLarge,
}

/// What the server reads of a request.
#[derive(Clone, Copy, Debug)]
pub struct Request<'a> {
    pub method: &'a str,
    pub url: &'a str,
    pub host: Option<&'a str>,
    pub origin: Option<&'a str>,
    /// The header `X-Lonely-Chart`, which the studio sends.
    pub marker: Option<&'a str>,
    pub content_type: Option<&'a str>,
    pub if_match: Option<&'a str>,
    pub if_none_match: Option<&'a str>,
    pub body: Body<'a>,
}

/// What the server knows of its session.
pub struct Session {
    /// The folder or the file given to `serve`.
    pub path: PathBuf,
    /// The secret first part of every address.
    pub token: String,
    /// The port it listens on.
    pub port: u16,
    /// What the list of documents last found of each file, kept while its size and its time
    /// of change stay the same, so that a list compiles only what changed.
    pub(crate) listed: std::cell::RefCell<crate::api::Listed>,
}

impl Session {
    /// A session over `path`, with its token and its port, and nothing listed yet.
    pub fn new(path: PathBuf, token: String, port: u16) -> Self {
        Self {
            path,
            token,
            port,
            listed: std::cell::RefCell::default(),
        }
    }

    /// The address to open in a browser.
    pub fn address(&self) -> String {
        format!("http://127.0.0.1:{}/{}/", self.port, self.token)
    }
}

/// Serve the documents of `path` until the process is stopped.
pub fn serve(path: &Path, port: u16) -> ExitCode {
    // A folder is served even with no document yet: the studio's home page starts one there.
    if !path.is_dir()
        && let Err(status) = crate::documents_or_status(path)
    {
        return status;
    }
    let server = match tiny_http::Server::http(("127.0.0.1", port)) {
        Ok(server) => server,
        Err(error) => {
            eprintln!(
                "The server cannot listen on 127.0.0.1:{port}: {error}. Choose another port with `--port`."
            );
            return ExitCode::from(crate::UNUSABLE_INPUT);
        }
    };
    let Some(address) = server.server_addr().to_ip() else {
        eprintln!("The server has no address on the network.");
        return ExitCode::from(crate::UNUSABLE_INPUT);
    };
    let token = match token() {
        Ok(token) => token,
        Err(error) => {
            eprintln!("No secret could be made for the session: {error}.");
            return ExitCode::from(crate::UNUSABLE_INPUT);
        }
    };
    let session = Session::new(path.to_path_buf(), token, address.port());
    // Written without `println!`, which stops the process when its output is closed, as by
    // `lonely-chart serve | head -1`: the server goes on serving without being heard.
    let mut out = std::io::stdout().lock();
    let _ = writeln!(
        out,
        "Serving `{}` at {}\nOpen {}studio/ to start a story or edit one in the studio, or the first address to play the documents. Both work for this session only. Press Control-C to stop.",
        path.display(),
        session.address(),
        session.address()
    );
    let _ = out.flush();
    drop(out);
    for mut request in server.incoming_requests() {
        let header = |name: &'static str| {
            request
                .headers()
                .iter()
                .find(|header| header.field.equiv(name))
                .map(|header| header.value.as_str().to_owned())
        };
        let (host, origin, marker) = (
            header("Host"),
            header("Origin"),
            header(crate::api::STUDIO_HEADER),
        );
        let (content_type, if_match, if_none_match) = (
            header("Content-Type"),
            header("If-Match"),
            header("If-None-Match"),
        );
        let method = request.method().as_str().to_owned();
        let url = request.url().to_owned();
        let limit = lcl::syntax::MAX_FILE_BYTES;
        let mut bytes = Vec::new();
        // A body announced past the limit is not read; one that runs past it is cut.
        let announced = request.body_length().unwrap_or(0);
        let too_large = announced > limit || {
            use std::io::Read as _;
            let _ = request
                .as_reader()
                .take(limit as u64 + 1)
                .read_to_end(&mut bytes);
            bytes.len() > limit
        };
        let body = if too_large {
            Body::TooLarge
        } else {
            Body::Bytes(&bytes)
        };
        let reply = answer(
            &session,
            &Request {
                method: &method,
                url: &url,
                host: host.as_deref(),
                origin: origin.as_deref(),
                marker: marker.as_deref(),
                content_type: content_type.as_deref(),
                if_match: if_match.as_deref(),
                if_none_match: if_none_match.as_deref(),
                body,
            },
        );
        // A browser that went away is not an error of the server.
        let _ = request.respond(response(reply));
    }
    ExitCode::SUCCESS
}

fn response(reply: Reply) -> tiny_http::Response<std::io::Cursor<Vec<u8>>> {
    let header = |name: &str, value: &str| {
        tiny_http::Header::from_bytes(name.as_bytes(), value.as_bytes())
            .expect("the headers of the server are ASCII")
    };
    let mut response = tiny_http::Response::from_data(reply.body)
        .with_status_code(reply.status)
        .with_header(header("Content-Type", reply.content_type))
        .with_header(header("Content-Security-Policy", reply.policy))
        .with_header(header("Cache-Control", "no-store"))
        .with_header(header("Referrer-Policy", "no-referrer"))
        .with_header(header("X-Content-Type-Options", "nosniff"));
    if let Some(location) = reply.location {
        response = response.with_header(header("Location", &location));
    }
    response
}

/// A secret of 128 random bits, written in hexadecimal.
fn token() -> Result<String, getrandom::Error> {
    let mut bytes = [0u8; 16];
    getrandom::fill(&mut bytes)?;
    Ok(bytes.iter().fold(String::new(), |mut text, byte| {
        let _ = write!(text, "{byte:02x}");
        text
    }))
}

/// The answer to one request.
///
/// A `Host` other than `127.0.0.1:<port>` or `localhost:<port>` is refused with 421, and an
/// address outside the token with 404. Under the token, `/` lists the documents,
/// `/play/<path>` plays one and `/studio/` serves the studio, for `GET` and `HEAD` only, and
/// `/api/documents/<path>` reads and writes one by the rules of [`crate::api`], and
/// `/api/bundles/` imports a bundle into a new folder by [`crate::api::import`], and
/// `/api/proposals/<path>` lists and accepts the proposals of one by [`crate::review`]. A path is looked up among the documents the
/// folder holds, never joined to the folder, so no address reaches another file.
pub fn answer(session: &Session, request: &Request) -> Reply {
    let (method, url, host) = (request.method, request.url, request.host);
    let allowed = [
        format!("127.0.0.1:{}", session.port),
        format!("localhost:{}", session.port),
    ];
    if !host.is_some_and(|host| allowed.iter().any(|allowed| allowed == host)) {
        return text(
            421,
            "This server answers only at 127.0.0.1 or localhost, with its port.",
        );
    }
    let path = url.split(['?', '#']).next().unwrap_or("");
    let Some(rest) = path
        .strip_prefix('/')
        .and_then(|path| path.strip_prefix(session.token.as_str()))
    else {
        return not_found();
    };
    if rest == "/api/bundles/" {
        return crate::api::import(session, request);
    }
    if let Some(wanted) = rest.strip_prefix("/api/proposals/") {
        return match decode(wanted) {
            Some(wanted) => crate::review::answer(session, request, &wanted),
            None => not_found(),
        };
    }
    if let Some(wanted) = rest.strip_prefix("/api/documents/") {
        return match decode(wanted) {
            Some(wanted) => crate::api::answer(session, request, &wanted),
            None => not_found(),
        };
    }
    if method != "GET" && method != "HEAD" {
        return text(
            405,
            "These pages are only read; the studio writes a document through its own address.",
        );
    }
    if rest.is_empty() {
        return Reply {
            status: 308,
            location: Some(format!("/{}/", session.token)),
            ..text(308, "")
        };
    }
    if rest == "/" {
        return index(session);
    }
    if let Some(wanted) = rest.strip_prefix("/play/") {
        return match decode(wanted) {
            Some(wanted) => play(session, &wanted),
            None => not_found(),
        };
    }
    if rest == "/studio" {
        return Reply {
            status: 308,
            location: Some(format!("/{}/studio/{}", session.token, query(url))),
            ..text(308, "")
        };
    }
    if let Some(file) = rest.strip_prefix("/studio/") {
        return crate::studio::file(file).unwrap_or_else(not_found);
    }
    not_found()
}

/// The query of an address with its `?`, or nothing.
fn query(url: &str) -> &str {
    let url = url.split('#').next().unwrap_or("");
    url.find('?').map_or("", |at| &url[at..])
}

pub(crate) fn text(status: u16, body: &str) -> Reply {
    Reply {
        status,
        content_type: "text/plain; charset=utf-8",
        body: body.as_bytes().to_vec(),
        location: None,
        policy: PAGE_POLICY,
    }
}

pub(crate) fn not_found() -> Reply {
    text(404, "There is nothing at this address.")
}

fn page(status: u16, body: String) -> Reply {
    Reply {
        status,
        content_type: "text/html; charset=utf-8",
        body: body.into_bytes(),
        location: None,
        policy: PAGE_POLICY,
    }
}

/// The folder that relative paths start from: the folder given, or the folder of a file.
pub(crate) fn base(path: &Path) -> PathBuf {
    if path.is_dir() {
        path.to_path_buf()
    } else {
        path.parent()
            .filter(|parent| !parent.as_os_str().is_empty())
            .unwrap_or(Path::new("."))
            .to_path_buf()
    }
}

/// Each document of the session with its path from the base, written with `/`.
pub(crate) fn documents(session: &Session) -> Vec<(String, PathBuf)> {
    let base = base(&session.path);
    crate::documents(&session.path)
        .unwrap_or_default()
        .into_iter()
        .filter_map(|file| {
            let relative = file.strip_prefix(&base).ok()?;
            let parts: Option<Vec<&str>> = relative
                .components()
                .map(|part| part.as_os_str().to_str())
                .collect();
            Some((parts?.join("/"), file))
        })
        .collect()
}

/// What compiling a document gave: its plan, or the number of its errors.
pub(crate) enum Compiled {
    Plan(Box<lcl::lowering::Plan>),
    Errors(usize),
    Unreadable(String),
}

pub(crate) fn compile(file: &Path) -> Compiled {
    let (_, diagnostics, plan) = match crate::read(file) {
        Ok(crate::Read::Bytes(bytes)) => crate::compile_plan(file, &bytes),
        Ok(crate::Read::TooLarge(size)) => {
            (String::new(), vec![lcl::syntax::file_too_large(size)], None)
        }
        Err(error) => return Compiled::Unreadable(format!("It cannot be read: {error}.")),
    };
    if let Some(plan) = plan {
        return Compiled::Plan(Box::new(plan));
    }
    let errors = diagnostics
        .iter()
        .filter(|diagnostic| diagnostic.severity == lcl::Severity::Error)
        .count();
    Compiled::Errors(errors)
}

fn index(session: &Session) -> Reply {
    let documents = documents(session);
    let name = session.path.display().to_string();
    let mut items = String::new();
    for (relative, file) in &documents {
        let href = format!("play/{}", encode(relative));
        let studio = format!("studio/?path={}", encode(relative));
        // A document with a plan is named by its title and shows its path; one without, by
        // its path, and says why it does not play.
        let (name, detail) = match compile(file) {
            Compiled::Plan(plan) => (plan.document.title, relative.clone()),
            Compiled::Errors(errors) => (
                relative.clone(),
                format!(
                    "{}: open it to see where",
                    report::plural(errors, "error", "errors")
                ),
            ),
            Compiled::Unreadable(_) => (relative.clone(), "cannot be read".to_owned()),
        };
        let _ = write!(
            items,
            "<li><a href=\"{}\">{}</a><span>{} &middot; <a href=\"{}\">Open in the studio</a></span></li>",
            escape(&href),
            escape(&name),
            escape(&detail),
            escape(&studio)
        );
    }
    let count = report::plural(documents.len(), "document", "documents");
    let body = if documents.is_empty() {
        format!(
            "<p>There is no document, <code>.lcl.xml</code> or <code>.lcl</code>, in <code>{}</code> now. Start a story in the studio, or add a file, then reload this page.</p>",
            escape(&name)
        )
    } else {
        format!(
            "<p>{count}. Choose one to play it, or open it in the studio. Each is compiled when you open it, so after you edit a document, reload its page; the studio follows the file by itself.</p><ul>{items}</ul>"
        )
    };
    page(
        200,
        shell(
            &name,
            &format!(
                "<h1>{}</h1><p><a href=\"studio/\">Open the studio</a> to start a story from a template or edit one.</p>{body}",
                escape(&name)
            ),
        ),
    )
}

fn play(session: &Session, wanted: &str) -> Reply {
    let Some((relative, file)) = documents(session)
        .into_iter()
        .find(|(relative, _)| relative == wanted)
    else {
        return not_found();
    };
    match compile(&file) {
        Compiled::Plan(plan) => Reply {
            policy: PLAYER_POLICY,
            ..page(
                200,
                crate::offline::page(
                    &plan.document.title,
                    &plan.to_json(),
                    &crate::api::images_of(&file),
                    &crate::offline::pictures(&plan, |path| {
                        crate::package::named_file(&file, path)
                    }),
                    crate::offline::Mode::Served,
                ),
            )
        },
        // A document with an error opens in the player with its editor, which shows the
        // errors where they are, so that it is corrected and saved from the same page.
        Compiled::Errors(_) => Reply {
            policy: PLAYER_POLICY,
            ..page(
                422,
                crate::offline::page(&relative, "null", "{}", "{}", crate::offline::Mode::Served),
            )
        },
        Compiled::Unreadable(reason) => page(
            500,
            shell(
                &relative,
                &format!(
                    "<p><a href=\"/{}/\">All documents</a></p><h1>This document cannot be played</h1><p><code>{}</code>: {}</p>",
                    session.token,
                    escape(&relative),
                    escape(&reason)
                ),
            ),
        ),
    }
}

/// A page of the server around its content, styled by the tokens of the light theme.
fn shell(title: &str, content: &str) -> String {
    format!(
        "<!doctype html>\n<html lang=\"en\">\n<head>\n<meta charset=\"utf-8\">\n<meta name=\"viewport\" content=\"width=device-width, initial-scale=1\">\n<title>{} · lonely-chart</title>\n<style>{}</style>\n</head>\n<body>\n<main>{content}</main>\n</body>\n</html>\n",
        escape(title),
        style()
    )
}

/// The style of the server's pages, from `libraries/themes/light/tokens.json`.
fn style() -> String {
    let tokens: serde_json::Value =
        serde_json::from_str(include_str!("../../../libraries/themes/light/tokens.json"))
            .expect("the tokens of the light theme are JSON");
    let value = |path: &str| {
        let mut node = &tokens;
        for part in path.split('.') {
            node = &node[part];
        }
        match &node["$value"] {
            serde_json::Value::String(text) => text.clone(),
            serde_json::Value::Array(list) => list
                .iter()
                .filter_map(|item| item.as_str())
                .map(|item| {
                    if item.contains(' ') {
                        format!("\"{item}\"")
                    } else {
                        item.to_owned()
                    }
                })
                .collect::<Vec<_>>()
                .join(", "),
            other => other.to_string(),
        }
    };
    format!(
        "body{{margin:0;background:{canvas};color:{text};font:16px/1.5 {sans}}}\
         main{{max-width:60rem;margin:0 auto;padding:32px 24px}}\
         h1{{font-size:24px;margin:0 0 8px}}\
         p{{max-width:60ch}}\
         code,pre{{font-family:{mono}}}\
         pre{{background:{panel};border:1px solid {border};border-radius:8px;padding:16px;overflow:auto}}\
         ul{{list-style:none;padding:0}}\
         li{{display:flex;flex-wrap:wrap;gap:4px 16px;align-items:baseline;padding:12px 16px;margin-bottom:8px;background:{panel};border:1px solid {border};border-radius:8px}}\
         li span{{color:{muted};font-family:{mono};font-size:14px}}\
         a{{color:{accent};font-weight:600}}\
         a:focus-visible{{outline:3px solid {focus};outline-offset:2px}}",
        canvas = value("color.canvas"),
        panel = value("color.panel"),
        border = value("color.border"),
        text = value("color.text.default"),
        muted = value("color.text.muted"),
        accent = value("color.accent"),
        focus = value("color.focus"),
        sans = value("font.family.sans"),
        mono = value("font.family.mono"),
    )
}

/// Text written into HTML, as text.
fn escape(text: &str) -> String {
    let mut escaped = String::with_capacity(text.len());
    for character in text.chars() {
        match character {
            '&' => escaped.push_str("&amp;"),
            '<' => escaped.push_str("&lt;"),
            '>' => escaped.push_str("&gt;"),
            '"' => escaped.push_str("&quot;"),
            '\'' => escaped.push_str("&#39;"),
            other => escaped.push(other),
        }
    }
    escaped
}

/// A path written into an address: every byte but letters, digits, `-._~` and `/` is
/// percent-encoded.
fn encode(path: &str) -> String {
    let mut encoded = String::new();
    for byte in path.bytes() {
        if byte.is_ascii_alphanumeric() || b"-._~/".contains(&byte) {
            encoded.push(char::from(byte));
        } else {
            let _ = write!(encoded, "%{byte:02X}");
        }
    }
    encoded
}

/// A path read from an address, or `None` when its percent-encoding is broken or it is not
/// UTF-8.
pub(crate) fn decode(path: &str) -> Option<String> {
    let bytes = path.as_bytes();
    let mut decoded = Vec::with_capacity(bytes.len());
    let mut at = 0;
    while at < bytes.len() {
        if bytes[at] == b'%' {
            let hex = std::str::from_utf8(bytes.get(at + 1..at + 3)?).ok()?;
            decoded.push(u8::from_str_radix(hex, 16).ok()?);
            at += 3;
        } else {
            decoded.push(bytes[at]);
            at += 1;
        }
    }
    String::from_utf8(decoded).ok()
}

#[cfg(test)]
mod tests {
    use super::*;

    /// A request with a method, an address and a `Host`, and nothing else.
    const fn request<'a>(method: &'a str, url: &'a str, host: Option<&'a str>) -> Request<'a> {
        Request {
            method,
            url,
            host,
            origin: None,
            marker: None,
            content_type: None,
            if_match: None,
            if_none_match: None,
            body: Body::Bytes(&[]),
        }
    }

    fn session() -> Session {
        Session::new(
            Path::new(env!("CARGO_MANIFEST_DIR")).join("../../examples"),
            "0123456789abcdef0123456789abcdef".to_owned(),
            4747,
        )
    }

    const HOST: Option<&str> = Some("127.0.0.1:4747");
    const OSI: &str = "/0123456789abcdef0123456789abcdef/play/golden/osi-model/document.lcl.xml";

    #[test]
    fn the_list_names_each_document_by_its_title_and_path() {
        let reply = answer(
            &session(),
            &request("GET", "/0123456789abcdef0123456789abcdef/", HOST),
        );
        assert_eq!(reply.status, 200);
        let body = String::from_utf8_lossy(&reply.body);
        assert!(body.contains(
            "<a href=\"play/golden/osi-model/document.lcl.xml\">The OSI model, and what TCP/IP implements</a>"
        ));
        assert!(body.contains(
            "<a href=\"play/golden/kubernetes-internals/document.lcl.xml\">Kubernetes internals, from a Deployment to a running container</a>"
        ));
        assert!(body.contains(
            "<a href=\"play/golden/refund-journey/document.lcl.xml\">A refund, from the sketch to the process</a>"
        ));
        assert!(body.contains(
            "<a href=\"studio/?path=golden/osi-model/document.lcl.xml\">Open in the studio</a>"
        ));
        assert!(body.contains("3 documents. Choose one to play it, or open it in the studio."));
        assert!(body.contains("<a href=\"studio/\">Open the studio</a> to start a story"));
        assert!(reply.policy.contains("default-src 'none'"));
    }

    #[test]
    fn the_import_of_a_bundle_is_reached_only_under_the_secret_and_with_its_header() {
        let address = "/0123456789abcdef0123456789abcdef/api/bundles/?name=payments";
        let refused = answer(&session(), &request("POST", address, HOST));
        assert_eq!(refused.status, 403);
        assert!(String::from_utf8_lossy(&refused.body).contains("X-Lonely-Chart"));
        let elsewhere = "/ffffffffffffffffffffffffffffffff/api/bundles/";
        assert_eq!(
            answer(&session(), &request("POST", elsewhere, HOST)).status,
            404
        );
        let read = Request {
            marker: Some("1"),
            ..request("GET", address, HOST)
        };
        assert_eq!(answer(&session(), &read).status, 405);
    }

    #[test]
    fn the_list_of_the_studio_needs_its_header_and_gives_json() {
        let address = "/0123456789abcdef0123456789abcdef/api/documents/";
        assert_eq!(
            answer(&session(), &request("GET", address, HOST)).status,
            403
        );
        let reply = answer(
            &session(),
            &Request {
                marker: Some("1"),
                ..request("GET", address, HOST)
            },
        );
        assert_eq!(reply.status, 200);
        assert_eq!(reply.content_type, "application/json");
        let list: serde_json::Value = serde_json::from_slice(&reply.body).unwrap();
        assert_eq!(list["folder"], "examples");
        assert_eq!(list["creates"], true);
        let paths: Vec<&str> = list["documents"]
            .as_array()
            .unwrap()
            .iter()
            .filter_map(|document| document["path"].as_str())
            .collect();
        assert!(paths.contains(&"golden/osi-model/document.lcl.xml"));
    }

    #[test]
    fn a_document_plays_in_the_page_of_the_offline_file_with_its_editor() {
        let session = session();
        let reply = answer(&session, &request("GET", OSI, Some("localhost:4747")));
        assert_eq!(reply.status, 200);
        let body = String::from_utf8_lossy(&reply.body);
        assert!(body.contains("<title>The OSI model, and what TCP/IP implements</title>"));
        assert!(body.contains(r#"<script id="lc-plan" type="application/json">{"#));
        // The editor reads and saves through the server; the page carries neither the text,
        // the compiler, nor the secret, which is only in the address.
        assert!(body.contains(
            r#"<script id="lc-edit" type="application/json">{"mode":"served"}</script>"#
        ));
        assert!(body.contains(r#"<script id="lc-compiler" type="application/wasm"></script>"#));
        assert!(body.contains("'wasm-unsafe-eval'; connect-src 'self'"));
        assert!(!body.contains(&session.token));
        assert_eq!(reply.policy, "frame-ancestors 'none'");
    }

    #[test]
    fn another_host_is_refused_against_dns_rebinding() {
        for host in [
            None,
            Some("evil.example:4747"),
            Some("127.0.0.1:80"),
            Some("127.0.0.1"),
        ] {
            assert_eq!(
                answer(&session(), &request("GET", OSI, host)).status,
                421,
                "{host:?}"
            );
        }
    }

    #[test]
    fn only_reading_is_answered() {
        assert_eq!(answer(&session(), &request("POST", OSI, HOST)).status, 405);
        assert_eq!(answer(&session(), &request("HEAD", OSI, HOST)).status, 200);
    }

    #[test]
    fn an_address_outside_the_token_or_the_documents_is_not_found() {
        for url in [
            "/",
            "/play/golden/osi-model/document.lcl.xml",
            "/0123456789abcdef0123456789abcdee/",
            "/0123456789abcdef0123456789abcdef/play/../../Cargo.toml",
            "/0123456789abcdef0123456789abcdef/play/..%2f..%2fCargo.toml",
            "/0123456789abcdef0123456789abcdef/play/golden/osi-model/README.md",
            "/0123456789abcdef0123456789abcdef/play/golden/osi-model/document.plan.json",
            "/0123456789abcdef0123456789abcdef/play/%zz",
            "/0123456789abcdef0123456789abcdef/other",
        ] {
            assert_eq!(
                answer(&session(), &request("GET", url, HOST)).status,
                404,
                "{url}"
            );
        }
    }

    #[test]
    fn the_token_without_its_slash_leads_to_the_list() {
        let reply = answer(
            &session(),
            &request("GET", "/0123456789abcdef0123456789abcdef", HOST),
        );
        assert_eq!(reply.status, 308);
        assert_eq!(
            reply.location.as_deref(),
            Some("/0123456789abcdef0123456789abcdef/")
        );
    }

    #[test]
    fn the_studio_is_served_under_the_token_with_its_own_policy() {
        let token = "/0123456789abcdef0123456789abcdef";
        let page = answer(
            &session(),
            &request(
                "GET",
                &format!("{token}/studio/?path=golden/osi-model/document.lcl.xml"),
                HOST,
            ),
        );
        assert_eq!(
            (page.status, page.content_type),
            (200, "text/html; charset=utf-8")
        );
        assert_eq!(page.policy, crate::studio::POLICY);
        assert!(page.policy.contains("script-src 'self' 'wasm-unsafe-eval'"));
        let module = answer(
            &session(),
            &request("GET", &format!("{token}/studio/lcl_wasm.wasm"), HOST),
        );
        assert_eq!(
            (module.status, module.content_type),
            (200, "application/wasm")
        );
        let folded = answer(
            &session(),
            &request("GET", &format!("{token}/studio?path=a%20b.lcl"), HOST),
        );
        assert_eq!(folded.status, 308);
        assert_eq!(
            folded.location.as_deref(),
            Some(&*format!("{token}/studio/?path=a%20b.lcl"))
        );
        for (method, url, status) in [
            ("GET", format!("{token}/studio/missing.js"), 404),
            ("GET", "/studio/".to_owned(), 404),
            (
                "GET",
                "/ffffffffffffffffffffffffffffffff/studio/".to_owned(),
                404,
            ),
            ("POST", format!("{token}/studio/"), 405),
        ] {
            assert_eq!(
                answer(&session(), &request(method, &url, HOST)).status,
                status,
                "{method} {url}"
            );
        }
    }

    #[test]
    fn a_token_is_128_random_bits() {
        let (first, second) = (token().unwrap(), token().unwrap());
        assert_eq!(first.len(), 32);
        assert!(first.chars().all(|character| character.is_ascii_hexdigit()));
        assert_ne!(first, second);
    }

    #[test]
    fn paths_are_encoded_and_decoded_and_text_is_escaped() {
        assert_eq!(encode("a b/ç.lcl"), "a%20b/%C3%A7.lcl");
        assert_eq!(decode("a%20b/%C3%A7.lcl").as_deref(), Some("a b/ç.lcl"));
        assert_eq!(decode("%2"), None);
        assert_eq!(
            escape("<a href='x'>&\""),
            "&lt;a href=&#39;x&#39;&gt;&amp;&quot;"
        );
    }

    #[test]
    fn the_style_reads_the_tokens() {
        let style = style();
        assert!(style.contains("background:#f6f6f3"), "{style}");
        assert!(
            style.contains("system-ui, -apple-system, \"Segoe UI\""),
            "{style}"
        );
    }
}
