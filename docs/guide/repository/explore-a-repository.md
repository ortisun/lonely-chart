---
title: "Explore a repository"
type: guide
area: repository
date: 2026-12-12
summary: "Run a repository's own tests inside the sandbox of the operating system with lonely-chart explore, and mark test-backed each claim whose test passed."
---

# Explore a repository

What discovery writes says where each claim comes from, but a claim about a test stays
`unverified`: discovery reads the test and never runs it. `lonely-chart explore` runs the
repository's own tests inside the sandbox of the operating system and rewrites the layer, so
that a record whose test passed reads `test-backed`. This page runs it on the sample payment
platform, shows what the sandbox lets the code reach, and lists what it refuses. Capturing
the screens of the application is the next part of the same command, not built yet.

## Before you start

You need a generated layer, written by `discover` as
[Correct a generated story](correct-a-generated-story.md) shows, Node.js on the `PATH`, and
the sandbox of your system:

| System | Sandbox | What to do |
|---|---|---|
| macOS | Seatbelt, `/usr/bin/sandbox-exec` | Nothing: it ships with macOS |
| Linux | bubblewrap, `bwrap` | Install the package `bubblewrap`. On Ubuntu 23.10 and later, also allow it to make user namespaces with the AppArmor profile below |
| Other systems | None | `explore` refuses to run |

The profile Ubuntu documents for a program that makes user namespaces, written as
`/etc/apparmor.d/bwrap` and loaded once:

```bash
printf 'abi <abi/4.0>,\ninclude <tunables/global>\nprofile bwrap /usr/bin/bwrap flags=(unconfined) {\n  userns,\n}\n' | sudo tee /etc/apparmor.d/bwrap
sudo apparmor_parser -r /etc/apparmor.d/bwrap
```

The repository must run its tests with `node --test`: `explore` reads `scripts.test` of
its `package.json` and accepts `node --test` followed only by paths of its own files.

## Look before it runs

Every command that starts an application has a dry run. Give `--dry-run` to see the
folder, the command, the variables and what the sandbox allows, with nothing run. Here the
layer of the sample was written at the commit `076d833`, so the same commit is given:

```bash
lonely-chart explore examples/repositories/payment-platform \
  --revision 076d833c88aebe2da6ed245dddd7b36daf2badcd \
  --out generated/payment-platform.lcl.xml --dry-run
```

```text
Would run the tests of `payment-platform` at 076d833 in Seatbelt and rewrite the claims of `generated/payment-platform.lcl.xml`. Nothing was run.
The folder is copied without `.git` into `/private/var/folders/60/bf6rmfzx6zq67nrbzb3m0p480000gn/T/lonely-chart-explore-84925-0`, removed after the run, and this runs there:
  /usr/bin/sandbox-exec -p <the profile below> /opt/homebrew/Cellar/node/26.13.1_3/bin/node --test --test-reporter=/private/var/folders/60/bf6rmfzx6zq67nrbzb3m0p480000gn/T/lonely-chart-explore-84925-0/reporter.mjs --test-reporter-destination=/private/var/folders/60/bf6rmfzx6zq67nrbzb3m0p480000gn/T/lonely-chart-explore-84925-0/results.jsonl
The code sees only these variables: PATH=/opt/homebrew/Cellar/node/26.13.1_3/bin:/usr/bin:/bin, HOME=/private/var/folders/60/bf6rmfzx6zq67nrbzb3m0p480000gn/T/lonely-chart-explore-84925-0/home, TMPDIR=/private/var/folders/60/bf6rmfzx6zq67nrbzb3m0p480000gn/T/lonely-chart-explore-84925-0/tmp, LANG=C.UTF-8, TZ=UTC, NO_COLOR=1.
What the sandbox lets it reach:
  (version 1)
  (deny default)
  (allow process-exec process-fork)
  ...
```

The profile goes on with the folders it may read and the one folder it may write. On Linux
the same place lists the arguments of bubblewrap, one to a line.

The folder is named by the process and a count of its runs,
`lonely-chart-explore-<process>-<run>`, and is always made new: a name that is already
taken is passed over and left as it is. Two explorations at once, in one process or in two,
never share a folder.

## Run the tests

Run the same command without `--dry-run`:

```bash
lonely-chart explore examples/repositories/payment-platform \
  --revision 076d833c88aebe2da6ed245dddd7b36daf2badcd \
  --out generated/payment-platform.lcl.xml
```

```text
Ran the tests of `payment-platform` at 076d833 in Seatbelt, with no network and nothing outside a copy of the folder: 19 passed and 0 failed.
Raised 13 records of evidence to `test-backed`, each by a test that passed. Rewrote `generated/payment-platform.lcl.xml`.
6 tests that ran are cited by no record of the layer, and change nothing.
```

The run takes under a second on the sample. Each record whose test passed now reads:

```yaml
  - id: test-payments-a-capture-takes-at-most-the-authorized-amount
    kind: test
    claim: test-backed
    repository: payment-platform
    path: test/payments.test.ts
    test:
      - a capture takes at most the authorized amount
```

`validate .` still prints `Checked 2 files: no problems.`, and in the player the evidence
of the box `Capture` lists its tests as "Cited as test-backed". The six tests of the
interface cite no exported function, so discovery wrote no record for them, and passing
changes nothing. Run `explore` again and it says the layer is unchanged.

## What the sandbox allows

| The code may | The code may not |
|---|---|
| Read the system's folders, Node.js, and the copy | Read your home folder or any other folder of yours |
| Write the copy and its own `HOME` and `TMPDIR` | Write anywhere else |
| Listen and connect on `localhost`, as the sample's tests of its interface do | Reach any other address, or look up a name |
| See `PATH`, `HOME`, `TMPDIR`, `LANG`, `TZ` and `NO_COLOR` | See any other variable of yours, tokens and `NODE_OPTIONS` among them |
| Start processes of its own, and see them | See the environment of any process it did not start |

Before the tests, a probe runs in the sandbox and must fail to read your home folder, to
write beside the copy and to reach `1.1.1.1`; if it succeeds at any, nothing of the
repository runs. The tests run in a process group of their own, stopped whole after five
minutes. The copy leaves out `.git` and every link, and is removed after the run.

## When a test fails

A record whose test failed, was skipped or did not run is `unverified`, and the command
says which. Here a copy of the sample, in a folder named `repo`, has one test broken on
purpose with `assert.fail`:

```text
Ran the tests of `repo` at 076d833 in Seatbelt, with no network and nothing outside a copy of the folder: 18 passed and 1 failed.
Raised 12 records of evidence to `test-backed`, each by a test that passed. Rewrote `generated/payment-platform.lcl.xml`.
note: `test-payments-a-declined-card-fails-the-payment` stays `unverified`: its test `a declined card fails the payment` in `test/payments.test.ts` failed.
6 tests that ran are cited by no record of the layer, and change nothing.
```

A record that was `test-backed` and whose test now fails gets a warning, since it goes
back to `unverified`. The command still ends with status `0`: the layer says what the
tests did.

## After a regeneration

A claim is `test-backed` at the commit the tests ran at. `discover --regenerate` at the
same commit keeps it; at another commit it writes `unverified` again, and `explore` runs
the tests anew. `explore` refuses a layer read at another commit than the folder is at.

## When it refuses

| What it prints | Why | What to do |
|---|---|---|
| `` error: `explore` rewrites the claims of a generated layer: name it with `--out`. `` | No layer was named | Give `--out generated/<repository>.lcl.xml` |
| `` error: The layer was read at `076d833`, and the folder is at `9eb480e`: ... `` | The layer and the folder are at different commits | Regenerate the layer with `discover --regenerate`, or give the folder's commit with `--revision` |
| `` error: The tests of this repository run with `jest --ci`, and `explore` runs only `node --test`, ... `` | Another test runner | Not supported yet |
| `` error: `explore` runs a repository's code only inside the sandbox of the operating system, and bubblewrap is not installed: ... `` | No sandbox here | Install bubblewrap, on macOS or Linux |
| `` error: ... bubblewrap cannot start here: ... `` | The sandbox cannot make its namespaces | Add the AppArmor profile above |
| `` error: The sandbox let a probe that runs before the tests do what it must not: ... `` | The sandbox is not confining | Nothing ran; check the sandbox of the system |
| `` error: The tests ran past the limit of 300 seconds and were stopped, ... `` | A test never ended | Nothing was written; find the test that hangs |

The refusals of the input and the machine end with status `2`; a failed probe or tests
that give no result end with `1`.

## Limits

*   **The repository reports its own results.** A test that lies passes. `test-backed`
    means the repository's own test reported passing in a sandboxed run at this commit.
*   **On macOS the code can reach the machine's own `localhost`.** A service you run on
    your machine is reachable from the tests; on Linux the sandbox has a loopback of its
    own ([the threat model](../../architecture/threat-model.md)).
*   **Only `node --test`.** Other runners and package managers are not run, so a repository
    whose tests need packages installed by a script is not explored yet.
*   **A changed working tree is not seen.** The commit is read from Git without running it;
    changes not committed run as they are.
*   **Screens are not captured yet.** The kind `capture` and the class `observed` come with
    the next part of [design 26](../../architecture/designs/26-from-a-repository-to-a-story.md),
    Build step 6.

## Related pages

*   [Discover a repository](discover-a-repository.md) writes the layer this command reads.
*   [Correct a generated story](correct-a-generated-story.md) keeps your corrections across
    regenerations.
*   [Cite evidence](../language/cite-evidence.md) lists the kinds of evidence and the
    classes of claim.
*   [The commands](../../reference/commands.md#explore) has the full entry of `explore`.
*   [Decision record 36](../../architecture/decisions/0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md)
    decides the sandbox.

## History

| Date | What changed |
|---|---|
| 2026-12-12 | Correction: the folder of a run is named by a count of the runs of the process, not by the clock, whose microseconds gave two runs started together the same folder ([the note](../../verification/2026-12-12-the-tests-that-failed-at-random.md)). |
| 2026-12-12 | First written, with `explore` running the tests ([decision record 36](../../architecture/decisions/0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md)). |
