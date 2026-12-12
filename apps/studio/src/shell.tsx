// The shell of the studio (design 10, decision 11; design 2, contracts 3 and 4): the top bar
// and the canvas, the regions that are built. Each surface has its empty state, which names
// the next action, its loading state after 300 milliseconds, and its error state, which says
// what failed and what to do. The other regions arrive with their build steps, so no control
// here does nothing.
import type { Plan, Reported } from "@lonely-chart/contracts";
import { Banner, Button, ModalDialog, ProblemCount } from "@lonely-chart/design-system";
import { type ReactNode, useRef, useState } from "react";

import { Canvas } from "./canvas.tsx";
import { useRegionKeys } from "./regions.ts";

/** What the canvas region shows. */
export type Surface =
  | { readonly kind: "waiting" }
  | { readonly kind: "loading"; readonly path: string }
  | { readonly kind: "no-document" }
  | { readonly kind: "failed"; readonly message: string }
  | { readonly kind: "document"; readonly plan: Plan | null; readonly parses: boolean };

/** Everything the shell shows. */
export interface ShellProps {
  readonly path: string | null;
  readonly diagnostics: readonly Reported[];
  readonly surface: Surface;
  readonly tokens: unknown;
  readonly listHref: string;
  readonly playHref: string | null;
}

/** The first error of a list of diagnostics, as "line 12: …", ending with the message's period. */
function firstError(diagnostics: readonly Reported[]): string | null {
  const error = diagnostics.find((diagnostic) => diagnostic.severity === "error");
  return error ? `line ${error.start.line}: ${error.message}` : null;
}

/** The place the canvas shows: the first scene of the first story, named by the story's title and the scene's, or by the scene's alone when the story has none. */
export function placeOf(plan: Plan): { story: string; scene: string; label: string } | null {
  const story = plan.stories[0];
  const scene = story?.scenes[0];
  if (!story || !scene) return null;
  const sceneTitle = scene.title ?? scene.id;
  return { story: story.id, scene: scene.id, label: story.title ? `${story.title}, ${sceneTitle}` : sceneTitle };
}

/** A message in the middle of the canvas, with what to do. */
function Message({ role, title, children }: { readonly role: "status" | "alert"; readonly title: string; readonly children?: ReactNode }) {
  return (
    <div className="studio-message" role={role}>
      <p className="studio-message-title">{title}</p>
      {children}
    </div>
  );
}

/** The canvas region in each of its states. */
function CanvasSurface({ surface, diagnostics, tokens, listHref }: Pick<ShellProps, "surface" | "diagnostics" | "tokens" | "listHref">) {
  const back = (
    <a className="studio-link" href={listHref}>
      Choose a document
    </a>
  );
  switch (surface.kind) {
    case "waiting":
      return null;
    case "loading":
      return <Message role="status" title={`Opening ${surface.path}…`} />;
    case "no-document":
      return (
        <Message role="status" title="No document is open.">
          <p>Choose one in the list of documents of this folder.</p>
          {back}
        </Message>
      );
    case "failed":
      return (
        <Message role="alert" title="The document could not be opened.">
          <p>{surface.message}</p>
          {back}
        </Message>
      );
    case "document": {
      if (!surface.plan) {
        return (
          <Message role="alert" title="The document does not compile yet.">
            <p>{firstError(diagnostics) ?? "It has an error."} Correct it in your editor; the studio follows the file.</p>
          </Message>
        );
      }
      const place = placeOf(surface.plan);
      if (!place) {
        return (
          <Message role="status" title="This document has no scene to show yet.">
            <p>Add a story with a scene in your editor; the studio follows the file.</p>
          </Message>
        );
      }
      return <Canvas plan={surface.plan} story={place.story} scene={place.scene} tokens={tokens} label={`The canvas: ${place.label}, at the end of the scene`} />;
    }
  }
}

/**
 * The shell: the top bar with the place, the problems and Play, and the canvas. F6 and Shift
 * F6 move between them.
 */
export function Shell({ path, diagnostics, surface, tokens, listHref, playHref }: ShellProps) {
  const top = useRef<HTMLElement>(null);
  const canvas = useRef<HTMLElement>(null);
  const [regions] = useState(() => [top, canvas]);
  useRegionKeys(regions);
  const [problemsOpen, setProblemsOpen] = useState(false);
  const plan = surface.kind === "document" ? surface.plan : null;
  const place = plan ? placeOf(plan) : null;
  const errors = diagnostics.filter((diagnostic) => diagnostic.severity === "error").length;
  const warnings = diagnostics.filter((diagnostic) => diagnostic.severity === "warning").length;
  const showsDocument = surface.kind === "document";
  return (
    <div className="studio-shell">
      <header ref={top} className="studio-top" tabIndex={-1} aria-label="Top bar">
        <nav className="studio-place" aria-label="Where you are">
          <a className="studio-link" href={listHref}>
            All documents
          </a>
          {path ? <span className="studio-crumb">{plan?.document.title ?? path}</span> : null}
          {place ? <span className="studio-crumb studio-muted">{place.label}</span> : null}
        </nav>
        {showsDocument ? <ProblemCount errors={errors} warnings={warnings} onPress={() => setProblemsOpen(true)} /> : null}
        {/* Play opens the file as serve compiles it, so it is offered only when that compiles. */}
        {showsDocument && playHref && plan && errors === 0 ? (
          <Button variant="primary" onPress={() => window.location.assign(playHref)}>
            Play
          </Button>
        ) : null}
      </header>
      {surface.kind === "document" && !surface.parses && surface.plan ? (
        <Banner tone="warning">The text does not parse at {firstError(diagnostics) ?? "a line."} The canvas shows the last plan that compiled.</Banner>
      ) : null}
      <main ref={canvas} className="studio-canvas" tabIndex={-1} aria-label="Canvas">
        <CanvasSurface surface={surface} diagnostics={diagnostics} tokens={tokens} listHref={listHref} />
      </main>
      <ModalDialog
        isOpen={problemsOpen}
        onOpenChange={setProblemsOpen}
        title="Problems"
        actions={
          <Button variant="secondary" onPress={() => setProblemsOpen(false)}>
            Close
          </Button>
        }
      >
        {diagnostics.length === 0 ? (
          <p>No problems: the document compiles without a warning.</p>
        ) : (
          <ul className="studio-problems">
            {diagnostics.map((diagnostic, at) => (
              <li key={`${diagnostic.code}-${at}`}>
                <span className="studio-muted">
                  {diagnostic.severity} {diagnostic.code}, line {diagnostic.start.line}, column {diagnostic.start.column}
                </span>
                <span>{diagnostic.message}</span>
              </li>
            ))}
          </ul>
        )}
      </ModalDialog>
    </div>
  );
}
