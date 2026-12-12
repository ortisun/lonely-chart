"""Drive LemMinX, the language server of the Red Hat XML extension, headless over the
Language Server Protocol, and write what it gives for the documents of LCL in XML.

Usage: python3 -I lemminx.py <org.eclipse.lemminx-<version>-uber.jar> <repository root> <work folder>

It opens the golden OSI Model and broken copies of it in memory, beside the golden document so
that its relative `xsi:schemaLocation` resolves, asks for diagnostics, completion and hover,
then tries the address on GitHub that the templates name, the association of the files with
the XSD, and catalogs. Nothing is written in the repository: the server's cache, the catalogs
and `results.json` go to the work folder.
"""
import json
import os
import pathlib
import queue
import subprocess
import sys
import threading
import time

JAR, ROOT, SCRATCH = sys.argv[1], pathlib.Path(sys.argv[2]).resolve(), pathlib.Path(sys.argv[3]).resolve()
SCRATCH.mkdir(parents=True, exist_ok=True)
OUT = SCRATCH / "results.json"
WORK = SCRATCH / "workdir"
WORK.mkdir(exist_ok=True)
XSD = ROOT / "packages/contracts/lcl-1.0.xsd"
ADDRESS = "https://raw.githubusercontent.com/ortisun/lonely-chart/main/packages/contracts/lcl-1.0.xsd"
NAMESPACE = "https://github.com/ortisun/lonely-chart/lcl/1.0"


class Server:
    def __init__(self, settings):
        self.proc = subprocess.Popen(
            ["java", f"-Duser.home={WORK}", "-jar", JAR],
            stdin=subprocess.PIPE, stdout=subprocess.PIPE, stderr=open(SCRATCH / "lemminx.err", "ab"),
        )
        self.next_id = 0
        self.responses = {}
        self.diagnostics = {}
        self.log = []
        self.settings = settings
        self.lock = threading.Condition()
        threading.Thread(target=self.read, daemon=True).start()

    def send(self, message):
        body = json.dumps(message).encode()
        self.proc.stdin.write(b"Content-Length: %d\r\n\r\n" % len(body) + body)
        self.proc.stdin.flush()

    def read(self):
        out = self.proc.stdout
        while True:
            headers = {}
            while True:
                line = out.readline()
                if not line:
                    return
                line = line.decode().strip()
                if not line:
                    break
                key, value = line.split(":", 1)
                headers[key.lower()] = value.strip()
            body = json.loads(out.read(int(headers["content-length"])))
            self.handle(body)

    def handle(self, body):
        if "id" in body and "method" in body:
            # A request of the server: answer what it asks.
            method = body["method"]
            result = None
            if method == "workspace/configuration":
                result = [self.settings.get("xml") for _ in body["params"]["items"]]
            self.send({"jsonrpc": "2.0", "id": body["id"], "result": result})
            return
        with self.lock:
            if "id" in body:
                self.responses[body["id"]] = body
            elif body.get("method") == "textDocument/publishDiagnostics":
                self.diagnostics[body["params"]["uri"]] = body["params"]["diagnostics"]
            else:
                self.log.append(body)
            self.lock.notify_all()

    def request(self, method, params, timeout=60):
        self.next_id += 1
        ident = self.next_id
        self.send({"jsonrpc": "2.0", "id": ident, "method": method, "params": params})
        with self.lock:
            self.lock.wait_for(lambda: ident in self.responses, timeout)
            return self.responses.pop(ident, {"error": "timeout"})

    def notify(self, method, params):
        self.send({"jsonrpc": "2.0", "method": method, "params": params})

    def wait_diagnostics(self, uri, timeout=30, settle=3.0):
        """The last diagnostics published for `uri`, once nothing new came for `settle` seconds."""
        end = time.time() + timeout
        last = None
        stable_since = time.time()
        while time.time() < end:
            with self.lock:
                now = json.dumps(self.diagnostics.get(uri))
            if now != last:
                last = now
                stable_since = time.time()
            elif last != "null" and time.time() - stable_since >= settle:
                break
            time.sleep(0.2)
        return json.loads(last) if last else None

    def stop(self):
        self.request("shutdown", None, timeout=10)
        self.notify("exit", None)
        self.proc.wait(timeout=10)


def start(xml_settings):
    settings = {"xml": xml_settings}
    server = Server(settings)
    answer = server.request("initialize", {
        "processId": os.getpid(),
        "rootUri": ROOT.as_uri(),
        "workspaceFolders": [{"uri": ROOT.as_uri(), "name": "lonely-chart"}],
        "capabilities": {
            "workspace": {"configuration": True, "didChangeConfiguration": {"dynamicRegistration": True}},
            "textDocument": {
                "publishDiagnostics": {"relatedInformation": True},
                "completion": {"completionItem": {"snippetSupport": True, "documentationFormat": ["markdown", "plaintext"]}},
                "hover": {"contentFormat": ["markdown", "plaintext"]},
            },
        },
        "initializationOptions": {"settings": settings},
    }, timeout=120)
    server.notify("initialized", {})
    server.notify("workspace/didChangeConfiguration", {"settings": settings})
    return server, answer


BASE_SETTINGS = {
    "validation": {"enabled": True, "schema": {"enabled": "always"}, "noGrammar": "hint"},
    "downloadExternalResources": {"enabled": True},
    "server": {"workDir": str(WORK / ".lemminx")},
}

results = {}
golden_path = ROOT / "examples/golden/osi-model/document.lcl.xml"
golden = golden_path.read_text()
golden_dir = golden_path.parent
version = 0


def open_text(server, path, text):
    global version
    version += 1
    uri = path.as_uri()
    server.notify("textDocument/didOpen", {"textDocument": {"uri": uri, "languageId": "xml", "version": version, "text": text}})
    return uri


def brief(diagnostics):
    return [
        {"line": d["range"]["start"]["line"] + 1, "column": d["range"]["start"]["character"] + 1, "code": d.get("code"), "severity": d.get("severity"), "message": d["message"][:600]}
        for d in diagnostics or []
    ]


def replace_once(text, old, new):
    assert text.count(old) == 1, old
    return text.replace(old, new)


server, init = start(BASE_SETTINGS)
results["server"] = {"jar": pathlib.Path(JAR).name, "java": subprocess.run(["java", "-version"], capture_output=True, text=True).stderr.splitlines()[0]}

# 1. The golden document, as it is: the relative schemaLocation.
opened = time.time()
uri = open_text(server, golden_path, golden)
while uri not in server.diagnostics and time.time() - opened < 60:
    time.sleep(0.01)
results["golden/first-diagnostics-ms"] = round((time.time() - opened) * 1000)
results["golden"] = brief(server.wait_diagnostics(uri))
opened = time.time()
uri = open_text(server, golden_dir / "again.lcl.xml", golden.replace('shape="rectangle" at="760, 100"', 'shape="hexagon" at="760, 100"'))
while not server.diagnostics.get(uri) and time.time() - opened < 60:
    time.sleep(0.01)
results["golden/second-document-ms"] = round((time.time() - opened) * 1000)

# 2. Broken copies, opened beside the golden document so that the relative path resolves.
broken = {
    "wrong-enumeration": replace_once(golden, 'shape="rectangle" at="760, 100"', 'shape="hexagon" at="760, 100"'),
    "missing-required-attribute": replace_once(golden, '<entity id="application" title="Application">', '<entity title="Application">'),
    "unknown-element": replace_once(golden, '      <entity id="tcp-ip-application"', '      <frobnicate/>\n      <entity id="tcp-ip-application"'),
    "keyref-missing-state": replace_once(
        golden,
        '  <model>',
        '  <components>\n    <component id="lamp" initial="off">\n      <states>\n        <state name="off"/>\n        <state name="on"/>\n      </states>\n      <transitions>\n        <transition from="off" to="dim"/>\n      </transitions>\n    </component>\n  </components>\n\n  <model>',
    ),
    "initial-missing-state": replace_once(
        golden,
        '  <model>',
        '  <components>\n    <component id="lamp" initial="dim">\n      <states>\n        <state name="off"/>\n        <state name="on"/>\n      </states>\n    </component>\n  </components>\n\n  <model>',
    ),
    "duplicate-identifier": replace_once(golden, '<entity id="presentation" title="Presentation">', '<entity id="application" title="Presentation">'),
    "reference-to-missing-entity": replace_once(golden, '<appearance entity="application" shape="rectangle" at="760, 100"', '<appearance entity="nowhere" shape="rectangle" at="760, 100"'),
}
for name, text in broken.items():
    uri = open_text(server, golden_dir / f"broken-{name}.lcl.xml", text)
    results[f"broken/{name}"] = brief(server.wait_diagnostics(uri))

# 3. Completion inside <actions>, after "<" and on an empty line, and on attribute values.
def complete(text, marker, name):
    at = text.index(marker)
    before = text[:at]
    line = before.count("\n")
    character = len(before) - (before.rfind("\n") + 1)
    clean = text.replace(marker, "")
    uri = open_text(server, golden_dir / f"complete-{name}.lcl.xml", clean)
    answer = server.request("textDocument/completion", {"textDocument": {"uri": uri}, "position": {"line": line, "character": character}})
    result = answer.get("result")
    items = result["items"] if isinstance(result, dict) else (result or [])
    return {"position": {"line": line + 1, "character": character + 1}, "count": len(items), "labels": [i["label"] for i in items]}

actions_at = '          <actions>\n            <reveal target="stack-title"/>'
results["complete/actions-after-lt"] = complete(golden.replace(actions_at, '          <actions>\n            <§\n            <reveal target="stack-title"/>'), "§", "actions-lt")
results["complete/actions-empty-line"] = complete(golden.replace(actions_at, '          <actions>\n            §\n            <reveal target="stack-title"/>'), "§", "actions-empty")
results["complete/shape-value"] = complete(replace_once(golden, 'shape="rectangle" at="760, 100"', 'shape="§" at="760, 100"'), "§", "shape")
results["complete/connector-value"] = complete(golden.replace('connector="straight"', 'connector="§"', 1), "§", "connector")
results["complete/effect-value"] = complete(golden.replace('effect="morph"', 'effect="§"', 1), "§", "effect")
results["complete/reveal-attributes"] = complete(golden.replace('<reveal target="stack-title"/>', '<reveal §target="stack-title"/>', 1), "§", "reveal-attrs")

# Hover on an element, for the documentation of the XSD.
uri = golden_path.as_uri()
line = golden.split("\n").index(next(l for l in golden.split("\n") if "<entity id=\"application\"" in l))
hover = server.request("textDocument/hover", {"textDocument": {"uri": uri}, "position": {"line": line, "character": 8}})
results["hover/entity"] = hover.get("result")

# 4. The templates name the XSD by its address on GitHub.
template = ROOT / "libraries/templates/blank/document.lcl.xml"
uri = open_text(server, template, template.read_text())
results["template/address"] = brief(server.wait_diagnostics(uri, timeout=60, settle=5))
broken_template = replace_once(template.read_text(), '<document id="blank"', '<frobnicate/>\n  <document id="blank"')
uri = open_text(server, template.parent / "broken-template.lcl.xml", broken_template)
results["template/address-broken"] = brief(server.wait_diagnostics(uri, timeout=60, settle=5))
server.stop()

# 5. The guide's association of the files with the XSD, for a document that names no XSD.
no_location = golden.replace(f'\n     xsi:schemaLocation="{NAMESPACE} ../../../packages/contracts/lcl-1.0.xsd"', "")
assert no_location != golden
for label, system in [("relative", "packages/contracts/lcl-1.0.xsd"), ("workspaceFolder", "${workspaceFolder}/packages/contracts/lcl-1.0.xsd"), ("absolute", str(XSD))]:
    server, _ = start({**BASE_SETTINGS, "fileAssociations": [{"pattern": "**/*.lcl.xml", "systemId": system}]})
    bad = replace_once(no_location, 'shape="rectangle" at="760, 100"', 'shape="hexagon" at="760, 100"')
    uri = open_text(server, golden_dir / f"assoc-{label}.lcl.xml", bad)
    results[f"association/{label}"] = brief(server.wait_diagnostics(uri))
    server.stop()

# 6. A catalog that maps the address on GitHub to the file of the repository.
for label, entry in [
    ("uri", f'<uri name="{ADDRESS}" uri="{XSD.as_uri()}"/>'),
    ("system", f'<system systemId="{ADDRESS}" uri="{XSD.as_uri()}"/>'),
    ("namespace", f'<uri name="{NAMESPACE}" uri="{XSD.as_uri()}"/>'),
]:
    catalog = SCRATCH / f"catalog-{label}.xml"
    catalog.write_text(f'<?xml version="1.0"?>\n<catalog xmlns="urn:oasis:names:tc:entity:xmlns:xml:catalog">\n  {entry}\n</catalog>\n')
    server, _ = start({**BASE_SETTINGS, "catalogs": [str(catalog)]})
    uri = open_text(server, template.parent / f"catalog-{label}.lcl.xml", broken_template)
    results[f"catalog/{label}"] = brief(server.wait_diagnostics(uri, timeout=60, settle=5))
    server.stop()

# 7. The association over a document that names the address, downloads off, and a catalog named
# by a path relative to the workspace.
for label, settings in [
    ("association-over-address/relative", {**BASE_SETTINGS, "fileAssociations": [{"pattern": "**/*.lcl.xml", "systemId": "packages/contracts/lcl-1.0.xsd"}]}),
    ("no-download", {**BASE_SETTINGS, "downloadExternalResources": {"enabled": False}}),
    # The catalog of step 6, named by a path relative to the workspace, then with the variable.
    ("catalog-relative-path", {**BASE_SETTINGS, "catalogs": [os.path.relpath(SCRATCH / "catalog-system.xml", ROOT)]}),
    ("catalog-workspaceFolder", {**BASE_SETTINGS, "catalogs": ["${workspaceFolder}/" + os.path.relpath(SCRATCH / "catalog-system.xml", ROOT)]}),
]:
    server, _ = start(settings)
    uri = open_text(server, template.parent / "other.lcl.xml", broken_template)
    results[label] = brief(server.wait_diagnostics(uri, timeout=60, settle=5))
    uri = open_text(server, template.parent / "as-is.lcl.xml", template.read_text())
    results[label + "/template-as-is"] = brief(server.wait_diagnostics(uri, timeout=60, settle=5))
    server.stop()

pathlib.Path(OUT).write_text(json.dumps(results, indent=2))
print(json.dumps(results, indent=2))
