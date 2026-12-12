---
title: "0036: A repository's code runs only inside the sandbox of the operating system"
type: decision
area: architecture
number: 36
status: accepted
date: 2026-12-12
---

# 0036: A repository's code runs only inside the sandbox of the operating system

Status: accepted on 2026-12-12 by an agent, under the owner's instruction to build the
whole roadmap and decide with experts
([the brief](../../project/briefs/2026-12-12-the-owner-asks-to-build-everything.md)), after
an independent review by a panel of experts in application security and sandboxing, test
infrastructure, browser automation and the project's architecture, who compared Seatbelt,
bubblewrap, Landlock with seccomp, containers and the permission model of Node.js. The
owner may reverse it.

**Context.** Build step 6 of [design 26](../designs/26-from-a-repository-to-a-story.md)
runs the application's own tests, so that a claim a test asserts can become `test-backed`
([decision record 32](0032-a-story-cites-its-evidence-in-the-document.md)). Running a test
runs the repository's code, and a repository is untrusted (rule 5 of
[the architecture](../architecture.md)): its code could send the person's keys to the
network, read their home folder, or write anywhere they can. The threat model already asks
that such code run "only in a sandbox with no credentials"
([the threat model](../threat-model.md)). Until now nothing of a repository ran:
`discover` only reads ([decision record 33](0033-discovery-reads-typescript-with-tree-sitter-in-a-crate-of-its-own.md)).

**Problem.** What confines the code, on the owner's machine (macOS) and in continuous
integration (Linux), what happens where no confinement is available, and what the code is
given.

**Decision.**

1.  **The sandbox of the operating system, and nothing weaker.** On macOS the code runs
    under Seatbelt (`/usr/bin/sandbox-exec`) with a profile that denies everything, then
    allows reading the system's folders, the runtime's folder and the run's own folder,
    writing only the run's own folder, and the network only to `localhost`. On Linux it runs
    under bubblewrap (`bwrap`) with every namespace new, so the network is a loopback of the
    sandbox's own, the system and the runtime bound read-only, a new `/tmp`, and the run's
    folder the one folder written.
2.  **No sandbox, no run, and no flag to skip it.** Where neither is found, or the sandbox
    cannot start, the command says why and what to install, and runs nothing. A flag to run
    without a sandbox is not offered: it could be added later, and once offered it would be
    used to get past an error.
3.  **The sandbox is checked before each run.** A probe runs in it first and must fail to
    read the home folder, to write beside the run's folder and to reach an address of the
    internet. If it succeeds at any, nothing of the repository runs.
4.  **A copy, without `.git`, and an environment from a list.** The repository is copied
    into a new folder that is removed after the run; `.git` stays out, since a checkout of
    continuous integration keeps its token there. The code sees only `PATH`, `HOME` and
    `TMPDIR` inside that folder, `LANG`, `TZ` and `NO_COLOR`, so `NODE_OPTIONS`, tokens and
    the person's own variables stay outside.
5.  **The tests run as `node --test`, with lonely-chart's reporter.** The command reads
    `scripts.test` of `package.json` and accepts only `node --test` followed by paths of the
    repository's files, so no package manager runs scripts or reads its settings. A
    reporter of lonely-chart writes each test that ends, with its file and names, and a
    record of kind `test` whose test passed becomes `test-backed`.
6.  **The tests run at the layer's commit, and a time limit stops them.** The layer must
    have been read at the commit the folder is at, or nothing runs. The whole group of
    processes is stopped at the limit, five minutes by default.

**Alternatives.**

*   *The permission model of Node.js* (`node --permission`). Without `--allow-net` it
    refuses even listening on `127.0.0.1`, which the sample's tests of its interface need,
    and `--allow-net` opens the whole network. Its documentation says it does not protect
    against malicious code. At most a second layer.
*   *Landlock and seccomp on Linux.* No namespace is needed, but Landlock filters TCP by port,
    not by address, and leaves UDP open, so it cannot tell `localhost` from the internet.
    Kept for later as a layer inside bubblewrap.
*   *Docker or Podman with `--network none`.* It works on the runners, but needs a daemon, an
    image pulled from the network and, on macOS, a virtual machine. A possible backend
    later, not the first.
*   *Running without a sandbox behind a flag or a prompt.* Rejected by item 2.

**Consequences.**

*   `lonely-chart explore` runs only on macOS and Linux. On Ubuntu 23.10 and later,
    AppArmor lets a program make user namespaces only when a profile allows it, so a person
    adds the profile for `bwrap` that Ubuntu documents; continuous integration does the same.
*   On macOS the code can reach a service that listens on the machine's own `localhost`;
    bubblewrap gives it a loopback of its own. The threat model states this limit, and a test
    checks each behavior on its system.
*   `test-backed` means "the repository's own test reported passing in a sandboxed run at
    this commit". The code controls what it reports, so the claim is as strong as the test.
*   A hostile repository, made by a test, proves each refusal on both systems: the network,
    a name lookup, the home folder, a planted file, a write outside, the person's variables,
    the parent's environment and, on Linux, a service of the machine. The capture of a
    screen (the kind `capture`, the class `observed`) runs in the same sandbox and is the
    next part of Build step 6.
