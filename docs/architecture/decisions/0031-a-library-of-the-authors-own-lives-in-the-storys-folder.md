---
title: "0031: A library of the author's own lives in the story's folder"
type: decision
area: architecture
number: 31
status: accepted
date: 2026-12-12
---

# 0031: A library of the author's own lives in the story's folder

Status: accepted on 2026-12-12 by an agent, under the owner's delegation of the pending
decisions ([the brief](../../project/briefs/2026-12-11-the-owner-delegates-the-pending-decisions.md))
and the owner's instruction to build the whole roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)). It
amends [decision record 12](0012-an-import-resolves-to-an-official-library-compiled-into-the-compiler.md),
which left the packages of milestone 3 to say where a library of the author's own is found,
and answers question 1 of [design 21](../designs/21-bundles.md). The owner may reverse it.

**Context.** Milestone 3 of [the roadmap](../../project/roadmap.md#milestone-3-diagrams-come-in-packages-go-out)
asks that "a library exports and imports the same way" as a story. Until now an import
found only the official libraries compiled into the compiler, and a library of the author's
own could not be imported: its components were declared in each document. The compiler
reads no file itself. It asks its package for the text of a file, as it does for the
Mermaid file of a view ([design 23](../designs/23-mermaid-views.md)), and a bundle is such a
package ([decision record 27](0027-a-bundle-is-a-strict-zip-checked-whole-before-use.md)).

**Problem.** Authors write the name of a library in their documents, keep the library's
files where the rule says, and send bundles to other people. Where the compiler looks, what
a library may hold, and what a bundle of it holds are kept once written. The answer must be
the same on the command line, in `serve`, in the browser and inside a bundle, and a folder
from someone else must not lead the compiler to read outside the story.

**Decision.**

*   **A name with an owner.** A library of the author's own is named `<owner>/<name>`, each
    part a lowercase letter followed by lowercase letters, digits and hyphens, of at most
    64 bytes. The owner `lonely-chart` is kept for the official libraries: an import of
    that owner is looked for only among them.
*   **One place, inside the story's folder.** The library of `acme/billing` is the file
    `libraries/acme/billing/library.lcl` of the folder that holds the document. The
    compiler asks the package for that one path, at most 1 MiB, and for nothing else: no
    search path, no folder above the story, no shared cache. A story copied or bundled with
    its folder finds the same library everywhere.
*   **The form of an official library.** The file holds only `lcl`, `document` and
    `components`; its `document` has a `version`; its `document.id` is the part of the name
    after the `/`; and it compiles with no error. A library imports no library. An import,
    its alias, its caret version and the names of its components follow decision record 12
    unchanged.
*   **Four codes.** A folder that does not hold the file is `LCL-R005`, which names the
    path. A file that cannot be read, because it is not text, passes the limit, is a link,
    or is reached through a folder written in another case than the path, is `LCL-R043`. A
    compiler given the document without its folder, or the path without the text, is
    `LCL-R045`: the remedy is another host, not another file. Both are errors, because the
    story cannot be checked or lowered without the library. A file that is not a library is
    `LCL-R044`, at the import, with the first problem and its line; `validate` on the file
    shows each one, a key a library may not hold before anything else.
*   **A story's bundle carries its libraries.** `build --package` packs
    `libraries/<owner>/<name>/library.lcl` for every library of the author's own the
    document imports, read without following a link like any file it names, and locks it
    in the manifest with the version it holds and the SHA-256 of the file. The reader
    refuses a lock whose SHA-256 is not that of the file the bundle holds (`LCL-R026`).
*   **The bundle of a library.** `build --package` on a file at
    `libraries/<owner>/<name>/library.lcl`, wherever the command runs, writes
    `library.lcpkg`: the manifest, of kind `library`, with the key `library` naming it and
    `library.lcl` as its document, and the file alone. A library has no plan. The bundle
    format stays version 1: a reader of before this decision checks the names of the
    entries before it reads the manifest, and refuses `library.lcl` and
    `libraries/<owner>/<name>/library.lcl` as a kind it does not hold (`LCL-R027`), so
    nothing is used wrongly. The lock of a library of the author's own must give the
    SHA-256 and the version of the file the bundle holds (`LCL-R026`).
*   **Unpacking a library into a story.** `unpack <library>.lcpkg <story folder>` checks the
    library as `validate` does, writes nothing when it has an error, then writes the file at `libraries/<owner>/<name>/library.lcl` of a folder that exists. It makes
    `libraries` and the owner's folder when they are missing, refuses them when they are
    anything but folders, and refuses a library folder that exists: a new version replaces
    nothing until the author removes the old one. `build` refuses the bundle of a library,
    which holds no story.

**Alternatives.**

*   **A search path**: an option or a variable that names folders of libraries, or a
    folder found by climbing from the document. The same story would compile differently on
    two machines, a browser has no such folders, and a bundle would need a second rule to
    say what it carries. Not taken.
*   **A shared cache** in the user's home folder, filled by an install command. It is how a
    registry works, and Phase 4 may add one; before a registry it is a second place to keep
    in step with no benefit for one author, and a place outside the story the compiler
    would read. Not taken now.
*   **Nest libraries in the bundle under their own manifest**, a bundle inside a bundle.
    One manifest that lists every file and locks every library is checked in one pass, and
    the strict reader has no nesting to bound. Not taken.
*   **Let a library hold views, stories or imports.** A library that imports another needs
    a resolution order and a rule for cycles, and a library with stories is a story. Not
    taken: a library holds components only, as an official one does.
*   **Take the owner from the library's own file** by allowing `owner/name` in
    `document.id`. An identifier of LCL has no `/`, and the path already names the library
    once. Not taken.
*   **Write version 2 of the bundle format** when a bundle holds a library, so that an older
    reader says it needs a newer lonely-chart. An older reader refuses the entry by its
    name before it reads the version in the manifest, so it would still say `LCL-R027`.
    Not taken: the version changes when a reader of version 1 could misread a bundle, and
    none can.
*   **One shared `libraries/` folder for a project**, named by a file at the project's
    root, so that many stories of one repository share one copy. It is the way forward if
    the copies become a burden; it keeps the library inside the project and in the same
    place of a bundle. Not taken now: no golden presentation shares a library yet.
*   **Overwrite an older version on unpack.** A story's library would change under it with
    no undo. Not taken: the author removes the old folder, which a version control system
    records.

**Consequences.**

*   A story imports a library of its author's own, and its bundle carries the library: the
    roadmap's item "a library exports and imports the same way" is built.
*   Each story that uses a library holds its own copy. A correction of the library reaches
    a story when the new bundle is unpacked into it; nothing changes a story by surprise.
*   The compiler reads one more kind of file through its package, bounded at 1 MiB and
    refused when it is not text, and the threat model counts it with the Mermaid file.
*   `lcl::compile` without a package cannot read such a library and gives `LCL-R045`; the
    studio gets the library's text from `serve`, which records every text the compilation
    reads.
*   The folder of a story reads each part of a path as the folder writes it, for a Mermaid
    file as for a library, so a story that passes on macOS or Windows does not fail on
    Linux for a folder named in another case.
*   An independent review found six faults in the first build of this decision: the kind
    of a library read from the path as typed, the keys of a library checked after its
    compilation, a path in another case taken on macOS, a lock's version left unchecked, a
    library unpacked unchecked, and plans written for libraries. Each was corrected in the
    same branch, with a test.
*   A registry of Phase 4 may add a place to find a library. It would change where a
    library comes from, not how a story names, versions or bundles it.
