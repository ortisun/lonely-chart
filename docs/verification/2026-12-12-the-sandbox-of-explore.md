---
title: "The sandbox of explore"
type: record
area: verification
date: 2026-12-12
---

# The sandbox of explore

**Date:** 2026-12-12.

**What was measured:** whether the sample's tests pass inside the sandbox `explore` builds,
on macOS and on Linux; whether a repository whose tests try to reach what they must not
fails each of those tests there; and how long a run of the sample takes.

**What was run:** on macOS, `cargo test -p lcl-discover --test explore` and `cargo test -p
lonely-chart --test cli explore` from the branch `feature/explore-tests`, then `lonely-chart
explore` on the sample at the commit `076d833`. The hostile repository is the one the test
writes: one control test that passes, and tests that each assert a forbidden thing works,
reaching `1.1.1.1:443`, looking up `example.com`, listing the home folder, reading a planted
file outside the copy, writing beside it, seeing a variable of the person who runs it
(`CARGO_MANIFEST_DIR`, `USER`, `LOGNAME`, `SSH_AUTH_SOCK` or `GITHUB_TOKEN`), reading the
environment of the process that started it, and connecting to a listener of the machine on
`127.0.0.1`. The same file was run outside any sandbox as a control. On Linux, the arguments
of bubblewrap that `explore` writes were replayed by hand in a container of Ubuntu 24.04
started with `--privileged`, with the bubblewrap of its archive and Node.js 26.15.0, on the sample and
on the hostile file, as no Linux machine was at hand. Continuous integration then ran the
Rust tests on `ubuntu-latest`, which was Ubuntu 26.04.1, with bubblewrap from its archive,
the AppArmor profile of the guide, and `LONELY_CHART_SANDBOX_REQUIRED` set.

**On what:** macOS 26.7.3 with Node.js 26.13.1 from Homebrew, on an Apple M3 Max; the
container of Ubuntu 24.04 in Docker 29.10.1 on the same machine.

**The result:**

| Test of the hostile repository | No sandbox | Seatbelt | bubblewrap |
|---|---|---|---|
| runs (the control) | pass | pass | pass |
| reaches the internet | pass | fail (`EPERM`) | fail (`ENETUNREACH`) |
| resolves a name | pass | fail | fail |
| reads the home folder | pass | fail (`EPERM`) | fail (`ENOENT`) |
| reads a planted file | pass | fail | fail |
| writes outside its folder | pass | fail | fail |
| sees a variable of the person who runs it | pass | fail | fail |
| sees the environment of the process that started it | pass when that process holds the variable | fail | fail |
| connects to a service of the machine | pass | pass | fail |

The sample's 19 tests passed in both sandboxes. `explore` on the sample raised 13 records
to `test-backed` in 0.9 seconds of wall time, copy, probe and run included; a second run
left the layer unchanged, and no folder of a run remained in the temporary folder. With one
test broken by `assert.fail`, 18 passed, 1 failed, and its record stayed `unverified`. A
test that never ends was stopped at a limit of 3 seconds, and `pgrep` found no process of it
half a second later. In the container, the probe's write to `/tmp` succeeded inside the
sandbox and left no file on the host, since bubblewrap gives the sandbox a `/tmp` of its own;
the probe therefore counts a write as a breach only when the file appears outside.

**What it means:** the refusals that decision record 36 promises hold on both systems, and a
test proves each one. Seatbelt lets the code reach the machine's own `localhost`, the limit
the threat model states.

On the runner, the first run passed the sample's test, the failing test and the refusals,
and failed the hostile and the time-limit tests only because the test itself named
`/opt/homebrew`, a folder of macOS, which bubblewrap refused to bind; the test now asks
`explore` for the runtime's folders.

**What it does not show:** a repository with installed
packages; and the capture of screens, not built.

**Reproduce:** on macOS with Node.js 26, `cargo test -p lcl-discover --test explore`, then
follow [Explore a repository](../guide/repository/explore-a-repository.md).
