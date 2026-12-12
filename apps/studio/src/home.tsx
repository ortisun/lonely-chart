// The home page of the studio (design 10, build step 11; design 2, contract 1): the studio
// without a document. It starts a story from a template, the blank one first, and lists the
// documents of the folder, the most recently changed first. A template's card shows the end
// of one of its scenes, drawn by the studio's own renderer, so the picture follows the theme
// and is always the template's. Creating writes the template with the title its author typed,
// at a name no file has, then opens it in the studio.
import type { Plan } from "@lonely-chart/contracts";
import { Button, Field, ModalDialog } from "@lonely-chart/design-system";
import type { CompilerSession } from "@lonely-chart/editor";
import { createRenderer, themeFromTokens } from "@lonely-chart/renderer-svg";
import { PlanIndex, frameAt, pathTo } from "@lonely-chart/visual-runtime";
import { type FormEvent, useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";

import { playAddress } from "./address.ts";
import { type DocumentList, changedWords, createDocument, readList, studioAddressOf } from "./home.ts";
import { pictured } from "./picture.ts";
import { TEMPLATES, type Template, freeFileName, madeFrom, titleProblem } from "./templates.ts";

/** How long the home page waits before it says that it is reading the list. */
const LOADING_DELAY_MS = 300;

/** How often the words of the times are said again, in milliseconds. */
const CLOCK_MS = 60_000;

/** The state of the list of documents. */
export type ListState = { readonly kind: "waiting" } | { readonly kind: "loading" } | DocumentList;

/** The state of the dialog that makes a story from a template. */
export interface Starting {
  readonly template: Template;
  readonly title: string;
  /** Whether the author has typed, so that an empty title says why only once touched. */
  readonly touched: boolean;
  readonly busy: boolean;
  readonly failure: string | null;
}

/** The picture of a template: the end of one of its scenes. */
function Picture({ plan, scene, tokens, label }: { readonly plan: Plan | null; readonly scene: string; readonly tokens: unknown; readonly label: string }) {
  const frame = useRef<HTMLDivElement | null>(null);
  useLayoutEffect(() => {
    const host = frame.current;
    const story = plan?.stories.find((each) => each.scenes.some((one) => one.id === scene));
    const chosen = story?.scenes.find((one) => one.id === scene);
    if (!host || !plan || !story || !chosen) return undefined;
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("role", "img");
    svg.setAttribute("aria-label", label);
    host.replaceChildren(svg);
    const renderer = createRenderer(svg, themeFromTokens(tokens));
    const drawn = frameAt(new PlanIndex(plan), { story: story.id, path: pathTo(story, chosen.id) ?? [chosen.id], timeMs: chosen.durationMs });
    const paint = () => {
      renderer.setViewport(host.clientWidth || 240, host.clientHeight || 135);
      renderer.render({ ...drawn, camera: pictured(drawn) });
    };
    paint();
    const observer = typeof ResizeObserver === "undefined" ? null : new ResizeObserver(paint);
    observer?.observe(host);
    return () => observer?.disconnect();
  }, [plan, scene, tokens, label]);
  return <div ref={frame} className="studio-home-picture" aria-hidden={plan ? undefined : "true"} />;
}

/** What the home page shows, as a function of its state, so the showroom draws each state. */
export interface HomePageProps {
  readonly list: ListState;
  /** The plan of each template by its identifier, once compiled. */
  readonly plans: Readonly<Record<string, Plan | null>>;
  readonly tokens: unknown;
  readonly root: string;
  /** The time the times of the list are said from, in milliseconds since 1970. */
  readonly now: number;
  readonly starting: Starting | null;
  readonly onStart: (template: Template) => void;
  readonly onTitle: (title: string) => void;
  readonly onCancel: () => void;
  readonly onCreate: () => void;
  readonly onRetry: () => void;
}

/** The home page in one of its states. */
export function HomePage({ list, plans, tokens, root, now, starting, onStart, onTitle, onCancel, onCreate, onRetry }: HomePageProps) {
  const folder = list.kind === "list" ? list.folder : null;
  const creates = list.kind !== "list" || list.creates;
  const taken = list.kind === "list" ? list.documents.map((document) => document.path) : [];
  return (
    <div className="studio-home-page">
      <header className="studio-top" aria-label="Top bar">
        <nav className="studio-place" aria-label="Where you are">
          <span className="studio-home-product">lonely-chart studio</span>
          {folder ? <span className="studio-crumb">{folder}</span> : null}
        </nav>
      </header>
      <main className="studio-home">
        <section className="studio-home-section" aria-labelledby="studio-home-start">
          <h1 id="studio-home-start" className="studio-home-title">
            Start a story
          </h1>
          {creates ? (
            <>
              <p className="studio-home-lead">Start from a template, or from a blank canvas. Everything in it can be changed afterward.</p>
              <ul className="studio-home-templates">
                {TEMPLATES.map((template) => (
                  <li key={template.id}>
                    <button type="button" className="studio-template" onClick={() => onStart(template)} aria-describedby={`studio-template-${template.id}`}>
                      <Picture plan={plans[template.id] ?? null} scene={template.picture} tokens={tokens} label={`${template.title}: the end of one of its scenes`} />
                      <span className="studio-template-title">{template.title}</span>
                      <span className="studio-template-pattern">
                        {template.pattern} · {template.scenes} {template.scenes === 1 ? "scene" : "scenes"}
                      </span>
                      <span className="studio-template-description" id={`studio-template-${template.id}`}>
                        {template.description}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <p className="studio-home-lead" role="note">
              lonely-chart serve was given one file, so the studio makes no new document here. Serve a folder to start a story in it.
            </p>
          )}
        </section>
        <section className="studio-home-section" aria-labelledby="studio-home-documents">
          <h2 id="studio-home-documents" className="studio-home-heading">
            Your documents
          </h2>
          <Documents list={list} root={root} now={now} onRetry={onRetry} />
        </section>
      </main>
      <ModalDialog
        isOpen={starting !== null}
        onOpenChange={(open) => {
          if (!open && !starting?.busy) onCancel();
        }}
        title={starting ? `Start from ${starting.template.title}` : ""}
        actions={<StartActions starting={starting} onCancel={onCancel} />}
      >
        <StartForm starting={starting} folder={folder} taken={taken} onTitle={onTitle} onCreate={onCreate} />
      </ModalDialog>
    </div>
  );
}

/** The buttons of the dialog that starts a story: Cancel, and Create while the title is good. */
export function StartActions({ starting, onCancel }: { readonly starting: Starting | null; readonly onCancel: () => void }) {
  const problem = starting ? titleProblem(starting.title) : null;
  return (
    <>
      <Button onPress={onCancel} isDisabled={starting?.busy ?? false}>
        Cancel
      </Button>
      <Button variant="primary" type="submit" form="studio-start" isDisabled={problem !== null || (starting?.busy ?? false)}>
        {starting?.busy ? "Creating…" : "Create"}
      </Button>
    </>
  );
}

/** The field of the dialog that starts a story: the title, the file it names, and what failed. */
export function StartForm({
  starting,
  folder,
  taken,
  onTitle,
  onCreate,
}: {
  readonly starting: Starting | null;
  readonly folder: string | null;
  readonly taken: readonly string[];
  readonly onTitle: (title: string) => void;
  readonly onCreate: () => void;
}) {
  const problem = starting ? titleProblem(starting.title) : null;
  const file = starting && !problem ? freeFileName(starting.title, taken) : null;
  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!problem && !starting?.busy) onCreate();
  };
  return (
    <form id="studio-start" onSubmit={submit}>
      <Field
        label="Title"
        value={starting?.title ?? ""}
        onChange={onTitle}
        autoFocus
        isInvalid={(starting?.touched ?? false) && problem !== null}
        {...(problem ? { errorMessage: problem } : {})}
        description={file ? `Saved as ${file}${folder ? ` in ${folder}` : ""}.` : "The title of the story, which its file is named after."}
      />
      {starting?.failure ? (
        <p className="studio-home-failure" role="alert">
          {starting.failure}
        </p>
      ) : null}
    </form>
  );
}

/** The list of the documents in each of its states. */
function Documents({ list, root, now, onRetry }: { readonly list: ListState; readonly root: string; readonly now: number; readonly onRetry: () => void }) {
  if (list.kind === "waiting") return null;
  if (list.kind === "loading") {
    return (
      <p className="studio-home-note" role="status">
        Reading the documents of the folder…
      </p>
    );
  }
  if (list.kind === "failed") {
    return (
      <div className="studio-home-note" role="alert">
        <p>The documents could not be listed. {list.message}</p>
        <Button onPress={onRetry}>Try again</Button>
      </div>
    );
  }
  if (list.documents.length === 0) {
    return <p className="studio-home-note">No document in {list.folder} yet. Start from a template above.</p>;
  }
  return (
    <>
      {list.total > list.documents.length ? (
        <p className="studio-home-note">
          The {list.documents.length} most recently changed of {list.total} documents.
        </p>
      ) : null}
      <ul className="studio-home-documents">
        {list.documents.map((document) => (
          <li key={document.path} className="studio-home-document">
            <a className="studio-link studio-home-document-name" href={studioAddressOf(root, document.path)}>
              {document.title ?? document.path}
            </a>
            <span className="studio-home-document-detail">
              {document.title ? `${document.path} · ` : ""}
              {document.modified !== null ? <time dateTime={new Date(document.modified).toISOString()}>{changedWords(document.modified, now)}</time> : changedWords(null, now)}
              {!document.readable ? " · cannot be read" : document.errors > 0 ? ` · ${document.errors} ${document.errors === 1 ? "error" : "errors"}` : ""}
            </span>
            {document.readable && document.errors === 0 ? (
              <a className="studio-link studio-home-play" href={playAddress(root, document.path)} aria-label={`Play ${document.title ?? document.path}`}>
                Play
              </a>
            ) : null}
          </li>
        ))}
      </ul>
    </>
  );
}

/** What the home page needs from outside. */
export interface HomeProps {
  readonly root: string;
  readonly fetcher: typeof fetch;
  readonly session: () => CompilerSession;
  readonly tokens: unknown;
  /** Opens an address: the browser's by default, a record in tests. */
  readonly navigate?: (address: string) => void;
  /** The clock, in milliseconds since 1970. */
  readonly clock?: () => number;
}

/** The home page: reads the list, compiles the templates for their pictures, and makes a story. */
export function Home({ root, fetcher, session, tokens, navigate = (address) => window.location.assign(address), clock = Date.now }: HomeProps) {
  const [list, setList] = useState<ListState>({ kind: "waiting" });
  const [plans, setPlans] = useState<Record<string, Plan | null>>({});
  const [now, setNow] = useState(clock);
  const [starting, setStarting] = useState<Starting | null>(null);
  const compiler = useRef<CompilerSession | null>(null);
  // One request of the compiler at a time: the pictures and a creation share its session.
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const serially = useCallback(<T,>(task: (session: CompilerSession) => Promise<T>): Promise<T> => {
    compiler.current ??= session();
    const own = compiler.current;
    const next = queue.current.then(() => task(own));
    queue.current = next.catch(() => undefined);
    return next;
  }, [session]);

  const reload = useCallback(() => {
    setList((now) => (now.kind === "list" ? now : { kind: "waiting" }));
    const slow = setTimeout(() => setList((now) => (now.kind === "waiting" ? { kind: "loading" } : now)), LOADING_DELAY_MS);
    void readList(fetcher, root).then((read) => {
      clearTimeout(slow);
      setList(read);
    });
    return () => clearTimeout(slow);
  }, [fetcher, root]);

  useEffect(() => reload(), [reload]);

  // The list again when the page comes back into view, as after another program saved a file.
  useEffect(() => {
    const again = () => {
      if (document.visibilityState === "visible") reload();
    };
    document.addEventListener("visibilitychange", again);
    return () => document.removeEventListener("visibilitychange", again);
  }, [reload]);

  useEffect(() => {
    const tick = setInterval(() => setNow(clock()), CLOCK_MS);
    return () => clearInterval(tick);
  }, [clock]);

  useEffect(() => {
    let live = true;
    for (const template of TEMPLATES) {
      void serially(async (own) => (await own.open(template.text)).plan).then(
        (plan) => {
          if (live) setPlans((now) => ({ ...now, [template.id]: plan }));
        },
        () => undefined,
      );
    }
    return () => {
      live = false;
    };
  }, [serially]);

  const onCreate = useCallback(() => {
    if (!starting || starting.busy || titleProblem(starting.title)) return;
    const { template, title } = starting;
    const taken = list.kind === "list" ? list.documents.map((document) => document.path) : [];
    setStarting({ ...starting, busy: true, failure: null });
    void serially((own) => madeFrom(own, template, title)).then(async (made) => {
      if ("refused" in made) {
        setStarting((now) => (now ? { ...now, busy: false, failure: made.refused } : now));
        return;
      }
      const created = await createDocument(fetcher, root, freeFileName(title, taken), made.text);
      if (created.kind === "created") navigate(studioAddressOf(root, created.path));
      else setStarting((now) => (now ? { ...now, busy: false, failure: created.message } : now));
    });
  }, [starting, list, serially, fetcher, root, navigate]);

  return (
    <HomePage
      list={list}
      plans={plans}
      tokens={tokens}
      root={root}
      now={now}
      starting={starting}
      onStart={(template) => setStarting({ template, title: template.id === "blank" ? "" : template.title, touched: false, busy: false, failure: null })}
      onTitle={(title) => setStarting((now) => (now ? { ...now, title, touched: true, failure: null } : now))}
      onCancel={() => setStarting(null)}
      onCreate={onCreate}
      onRetry={reload}
    />
  );
}
