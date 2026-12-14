---
title: "Explore a repository"
type: guide
area: repository
date: 2026-12-12
summary: "Run a repository's tests in the sandbox with lonely-chart explore to mark claims test-backed, and capture the running application's pages as observed evidence with a picture."
---

# Explore a repository

What discovery writes says where each claim comes from, but a claim about a test stays
`unverified`: discovery reads the test and never runs it. `lonely-chart explore` runs the
repository's own tests inside the sandbox of the operating system and rewrites the layer, so
that a record whose test passed reads `test-backed`. With `--capture` it also starts the
application and a headless browser in the same sandbox, clicks the page's named controls,
and writes what the browser saw as records of kind `capture`, class `observed`, each with a
picture. Since the code is someone else's, it says what it would run and asks you first.
This page runs both on the sample payment platform, shows what the sandbox lets the code
reach, and lists what it refuses.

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

Run the same command without `--dry-run`. It says again what it runs, opened by
`This runs` rather than `Would run`, and asks; type `y` or `yes`, then Enter:

```bash
lonely-chart explore examples/repositories/payment-platform \
  --revision 076d833c88aebe2da6ed245dddd7b36daf2badcd \
  --out generated/payment-platform.lcl.xml
```

```text
This runs the tests of `payment-platform` at 076d833 in Seatbelt and rewrites the claims of `generated/payment-platform.lcl.xml`.
...
Run the code of `payment-platform` at 076d833 in Seatbelt? [y/N] yes
Ran the tests of `payment-platform` at 076d833 in Seatbelt, with no network and nothing outside a copy of the folder: 19 passed and 0 failed.
Raised 13 records of evidence to `test-backed`, each by a test that passed. Rewrote `generated/payment-platform.lcl.xml`.
6 tests that ran are cited by no record of the layer, and change nothing.
```

Any other answer, `n`, an empty line or the end of the input, runs nothing:
``Nothing was run, and `generated/payment-platform.lcl.xml` is unchanged.``, with status
`1`. The answer is no by default because running a repository's code cannot be undone, even
in the sandbox.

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

## Capture the pages

Give `--capture` to see the application run. The command starts it with its own
`scripts.start`, beside the headless shell of Chrome for Testing, in the sandbox of the
tests; the browser loads each page, takes a picture of it, and clicks each button and link
that has a `data-test` name, one by one, on a fresh load. The operations of the interface
that a click sends to the application become a record of kind `capture`, which the entities
of those operations cite as `observed`, the strongest class.

1.  **Install the browser** once. A capture drives only the headless shell, never your own
    Chrome, where you are signed in:

    ```bash
    npx @puppeteer/browsers install chrome-headless-shell@stable
    ```

    `explore` finds the newest one Puppeteer or Playwright installed. Name another with
    `--browser <path>` or the variable `LONELY_CHART_BROWSER`.

2.  **Check that the application starts with `node <file>`.** The sample's `package.json`
    has `"start": "node src/main.ts"`, and its server listens on the port in `PORT`. A
    capture starts nothing else, so no package manager runs.

3.  **Look before it runs.** The dry run says the same as for the tests, then what the
    capture adds. Here the home folder is written `~`; the command prints it in full:

    ```bash
    lonely-chart explore examples/repositories/payment-platform \
      --revision 076d833c88aebe2da6ed245dddd7b36daf2badcd \
      --out generated/payment-platform.lcl.xml --capture --dry-run
    ```

    ```text
    Then a new copy is made, and in the same sandbox `node src/main.ts` starts with `PORT` set to one free port of localhost, beside `~/.cache/puppeteer/chrome-headless-shell/mac_arm-157.0.8103.50/chrome-headless-shell-mac-arm64/chrome-headless-shell` with the Chrome DevTools Protocol on a pipe and no port of its own.
    The sandbox lets them reach that port only and, on macOS, the service `org.chromium.Chromium.MachPortRendezvousServer` through which Chromium's processes meet, and read the browser's folder `~/.cache/puppeteer/chrome-headless-shell/mac_arm-157.0.8103.50/chrome-headless-shell-mac-arm64`.
    The browser loads `GET /` at 1280 by 800 pixels, and clicks each button and link with a `data-test` name, each on a fresh load: a click can change the copy's data.
    It would write a picture of each page into `generated/captures` and the records of kind `capture` of `generated/payment-platform.lcl.xml`.
    ```

4.  **Run it** without `--dry-run`, and answer `yes` to the question, which follows what
    the capture adds. The tests run first, then the capture:

    ```text
    Ran the tests of `payment-platform` at 076d833 in Seatbelt, with no network and nothing outside a copy of the folder: 19 passed and 0 failed.
    6 tests that ran are cited by no record of the layer, and change nothing.
    Captured `GET /` of `payment-platform` at 076d833 with HeadlessChrome/157.0.8103.50 in Seatbelt, reaching only the application: 1 element seen sending 3 operations.
    Raised 13 records to `test-backed`. Wrote 1 record of kind `capture`, `observed`, and `generated/captures/root.png`. Rewrote `generated/payment-platform.lcl.xml`.
    Look at each picture before you share the story: no scan reads what a picture shows, and a page can show a secret.
    ```

    The layer now holds the record, and `createPayment`, `authorizePayment` and
    `capturePayment` cite it:

    ```xml
    <capture id="capture-root-pay" claim="observed" repository="payment-platform" path="src/page.ts" image="generated/captures/root.png" route="GET /" selector="[data-test=&quot;pay&quot;]" region="864, 859, 832, 81">
      <requests>
        <operation>POST /payments</operation>
        <operation>POST /payments/{id}/authorize</operation>
        <operation>POST /payments/{id}/capture</operation>
      </requests>
      <note>Seen by HeadlessChrome/157.0.8103.50 in a sandbox, at 1280 by 800 pixels of the page, 2 pixels of the picture to one.</note>
    </capture>
    ```

5.  **Look at the picture.** `generated/captures/root.png` is the checkout page, 2,560 by
    1,600 pixels; `region` is where the button Pay lies in it. Open the story in the player
    and explore one of the three entities: the panel shows the picture with the button
    outlined ([Play a story](../player/play-a-story.md#read-what-a-claim-rests-on)).

A second capture of the same commit writes the same layer and says
``Found the same 1 record of kind `capture`, `observed`, and `generated/captures/root.png` again.``
Each capture replaces every record of kind `capture` of the layer and removes the pictures
no record names, so a page that changed is seen as it is now.

Give `--page /checkout` once for each page to load other paths than `/`. A page is a path
from `/` with no query; the record's `route` is `GET` and that path, and an entity named by
that route cites a record of the page alone.

### What a capture records, and what it leaves out

| The browser saw | Written |
|---|---|
| A click that sent an operation of the layer's interface | A record with `selector`, `region` and `requests`, cited by each entity of those operations |
| A click that sent nothing, or only requests that match no operation | Nothing; the report counts the requests that matched no operation |
| An element whose `data-test` name is in no source file, or in more than one | Nothing; a `note:` line names it and says why |
| A request to another address than the application's | Refused before it leaves, and counted in the report |
| An element without a `data-test` name | Not clicked |

The name is looked for in the repository's files that are not tests, since tests often
name the same control: the record's `path` is the file that names it.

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

## Run it from a script

A script and continuous integration have no terminal to answer in, so `explore` refuses to
run there unless you give `--yes`. Read what would run with `--dry-run` first, then:

```bash
lonely-chart explore examples/repositories/payment-platform \
  --revision 076d833c88aebe2da6ed245dddd7b36daf2badcd \
  --out generated/payment-platform.lcl.xml --yes
```

`--yes` runs without the question and prints only the result. It cannot be given with
`--dry-run`.

## After a regeneration

A claim is `test-backed` at the commit the tests ran at. `discover --regenerate` at the
same commit keeps it; at another commit it writes `unverified` again, and `explore` runs
the tests anew. `explore` refuses a layer read at another commit than the folder is at.

## When it refuses

| What it prints | Why | What to do |
|---|---|---|
| `` error: `explore` rewrites the claims of a generated layer: name it with `--out`. `` | No layer was named | Give `--out generated/<repository>.lcl.xml` |
| `` error: `explore` runs the code of `payment-platform`, and asks you first, but the standard input is not a terminal. ... `` | Run from a script or a pipe, without `--yes` | Read the dry run, then give `--yes` |
| `` Nothing was run, and `generated/payment-platform.lcl.xml` is unchanged. `` | The answer to the question was not `y` or `yes` | Run it again and answer `yes`, if the dry run is what you expect |
| `` error: the argument '--dry-run' cannot be used with '--yes' `` | Both were given | Give one |
| `` error: The layer was read at `076d833`, and the folder is at `9eb480e`: ... `` | The layer and the folder are at different commits | Regenerate the layer with `discover --regenerate`, or give the folder's commit with `--revision` |
| `` error: The tests of this repository run with `jest --ci`, and `explore` runs only `node --test`, ... `` | Another test runner | Not supported yet |
| `` error: `explore` runs a repository's code only inside the sandbox of the operating system, and bubblewrap is not installed: ... `` | No sandbox here | Install bubblewrap, on macOS or Linux |
| `` error: ... bubblewrap cannot start here: ... `` | The sandbox cannot make its namespaces | Add the AppArmor profile above |
| `` error: The sandbox let a probe that runs before the tests do what it must not: ... `` | The sandbox is not confining | Nothing ran; check the sandbox of the system |
| `` error: The tests ran past the limit of 300 seconds and were stopped, ... `` | A test never ended | Nothing was written; find the test that hangs |
| `` error: A capture drives the headless shell of Chrome for Testing, and none was found: ... `` | No browser installed | Install it with `npx @puppeteer/browsers install chrome-headless-shell@stable`, or name it with `--browser` |
| `` error: The browser `...` cannot be read: ... `` | `--browser` or `LONELY_CHART_BROWSER` names no file | Give the path of the program `chrome-headless-shell` |
| `` error: The browser names itself `HeadlessChrome/110...`, and a capture drives the headless shell of Chrome for Testing 120 or newer. ... `` | Another browser, or one too old | Install the headless shell |
| `` error: The application of this repository starts with `npm run serve`, and a capture starts only `node <file>`, ... `` | `scripts.start` is not `node <file>` | Not supported yet |
| `` error: `--page` takes a path of the application from `/`, with no query, ... `` | A page with `?`, `#` or `..` | Give a path such as `/checkout` |
| `` error: the following required arguments were not provided: --capture `` | `--browser` or `--page` without `--capture` | Add `--capture` |

The refusals of the input and the machine end with status `2`; an answer other than yes, a
failed probe or tests that give no result end with `1`.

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
*   **The question is asked each time.** No answer is remembered, for a repository or a
    commit: a remembered permission is one more thing a planted file could try to forge.
*   **A capture clicks only what has a `data-test` name.** A page reached only through a
    form, a sign-in or several clicks is not captured, and the application must start with
    `node <file>`.
*   **No scan reads a picture.** A page can show a key or a person's data. Look at each
    picture before you share the story or its bundle.
*   **One browser.** The headless shell of Chrome for Testing, 120 or newer, inside the
    sandbox, with Chromium's own sandbox turned off since it cannot nest inside it
    ([decision record 48](../../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)).

## Related pages

*   [Discover a repository](discover-a-repository.md) writes the layer this command reads.
*   [Correct a generated story](correct-a-generated-story.md) keeps your corrections across
    regenerations.
*   [Cite evidence](../language/cite-evidence.md) lists the kinds of evidence and the
    classes of claim.
*   [The commands](../../reference/commands.md#explore) has the full entry of `explore`.
*   [Decision record 36](../../architecture/decisions/0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md)
    decides the sandbox, and
    [decision record 48](../../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)
    the capture.

## History

| Date | What changed |
|---|---|
| 2026-12-14 | `explore` asks before it runs the code, and `--yes` runs it from a script. |
| 2026-12-13 | `--capture`, `--browser` and `--page`: the application's pages captured with a headless Chromium in the sandbox, as `observed` records with a picture ([decision record 48](../../architecture/decisions/0048-explore-captures-the-running-application-with-a-headless-chromium-in-the-sandbox.md)). |
| 2026-12-12 | Correction: the folder of a run is named by a count of the runs of the process, not by the clock, whose microseconds gave two runs started together the same folder ([the note](../../verification/2026-12-12-the-tests-that-failed-at-random.md)). |
| 2026-12-12 | First written, with `explore` running the tests ([decision record 36](../../architecture/decisions/0036-a-repositorys-code-runs-only-inside-the-sandbox-of-the-operating-system.md)). |
