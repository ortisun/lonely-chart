// The storyboard's panel (design 10, decisions 11, 20 and 21): the cards of a story in a row,
// with the other ways of a choice in lanes under it, one list box. A click or the arrows choose the scene the canvas shows, Home and End
// the first and the last; Space picks the card up, the arrows move it and Space puts it down,
// as one move of the scene; Escape cancels. Each step is said in the status line.
import { Button, ChoiceField } from "@lonely-chart/design-system";
import { type KeyboardEvent, useEffect, useRef, useState } from "react";

import { type SceneCard, type Storyboard, cardDetails, cardLabel, reordered, spokenReorder } from "./storyboard.ts";

/** What the panel shows and what its cards do. */
export interface StoryboardProps {
  readonly board: Storyboard | null;
  /** The scene the canvas shows. */
  readonly current: string | null;
  readonly onChoose: (scene: string) => void;
  /** Move a scene to a place of its story, counted from 0 in the order after the move. */
  readonly onReorder: (scene: string, to: number) => void;
  readonly onChooseStory: (story: string) => void;
  /** Say a step of a move in the status line. */
  readonly onSay: (words: string) => void;
  /** Add a scene after the scene on screen. */
  readonly onAddScene?: (() => void) | undefined;
  /** The card held by the keyboard, at first; only the showroom gives one. */
  readonly initialPicked?: { readonly scene: string; readonly at: number } | null;
}

/** Where a card stands in the storyboard's grid, and what it says of its lane. */
interface Placed {
  readonly card: SceneCard;
  readonly row: number;
  readonly column: number;
  /** For a card of a lane: the choice, shown on its first card, and the scene it returns to, on its last. */
  readonly lane: { readonly label: string; readonly first: boolean; readonly then: string | null } | null;
  /** The scene whose choice leads to the card's lane; null on the main row. */
  readonly from: string | null;
}

/** One card: its number, its name, its details, a mark for its problems, and its lane's words. */
function Card({ placed, count, current, picked, focusable, onChoose }: { readonly placed: Placed; readonly count: number; readonly current: boolean; readonly picked: boolean; readonly focusable: boolean; readonly onChoose: () => void }) {
  const { card, lane } = placed;
  return (
    <li
      role="option"
      id={`studio-card-${card.id}`}
      className="studio-card"
      aria-selected={current}
      aria-label={cardLabel(card, count, lane)}
      tabIndex={focusable ? 0 : -1}
      data-card={card.id}
      data-picked={picked || undefined}
      data-lane={lane ? "" : undefined}
      style={{ gridRow: placed.row, gridColumn: placed.column }}
      onClick={onChoose}
    >
      {lane?.first ? (
        <span className="studio-card-choice" aria-hidden="true">
          {lane.label}
        </span>
      ) : null}
      <span className="studio-card-number" aria-hidden="true">
        {card.number}
      </span>
      <span className="studio-card-title">{card.title}</span>
      <span className="studio-card-details studio-muted">{cardDetails(card)}</span>
      {lane?.then ? (
        <span className="studio-card-then studio-muted" aria-hidden="true">
          then: {lane.then}
        </span>
      ) : null}
      {card.errors + card.warnings > 0 ? (
        <span className={`studio-card-problems ${card.errors > 0 ? "studio-card-errors" : "studio-card-warnings"}`} aria-hidden="true">
          {card.errors > 0 ? "!" : "▲"} {card.errors + card.warnings}
        </span>
      ) : null}
    </li>
  );
}

/**
 * The place, counted from 0 in the written order after the move, where a card of the main path
 * goes when the keyboard puts it at `to` of the main path: before the card of the main path it
 * lands on, or after the last.
 */
function writtenPlace(cards: readonly SceneCard[], main: readonly SceneCard[], moved: string, to: number): number {
  const rest = main.filter((card) => card.id !== moved);
  const written = cards.filter((card) => card.id !== moved);
  const before = rest[to];
  if (before) return written.findIndex((card) => card.id === before.id);
  const last = rest.at(-1);
  return last ? written.findIndex((card) => card.id === last.id) + 1 : 0;
}

/**
 * The storyboard: the story's name, a choice of story when there are several, its main path
 * as a row of cards, and each other way of a choice as a lane under the scene that offers it.
 *
 * @example
 * <StoryboardPanel board={storyboardOf(plan, null, diagnostics)} current="seven-layers" onChoose={show} onReorder={move} onChooseStory={pick} onSay={say} />
 */
export function StoryboardPanel({ board, current, onChoose, onReorder, onChooseStory, onSay, onAddScene, initialPicked = null }: StoryboardProps) {
  const [picked, setPicked] = useState<{ scene: string; at: number } | null>(initialPicked);
  const list = useRef<HTMLOListElement>(null);
  const cards = board?.cards ?? [];
  const main = board?.main ?? [];
  const pickedFrom = picked ? main.findIndex((card) => card.id === picked.scene) : -1;
  const row = picked && pickedFrom >= 0 ? reordered(main, pickedFrom, picked.at) : main;
  // While a card is held, every number says the place it would have once put down.
  const numbers = new Map((picked && pickedFrom >= 0 ? reordered(cards, cards.findIndex((card) => card.id === picked.scene), writtenPlace(cards, main, picked.scene, picked.at)) : cards).map((card, at) => [card.id, at + 1]));
  const numbered = (card: SceneCard): SceneCard => ({ ...card, number: numbers.get(card.id) ?? card.number });
  const placed: Placed[] = [
    ...row.map((card, at) => ({ card: numbered(card), row: 1, column: at + 1, lane: null, from: null })),
    ...(board?.lanes ?? []).flatMap((lane, index) => {
      // A lane starts under the card after the scene that offers it, so it reads as a way that leaves it.
      const from = row.findIndex((card) => card.id === lane.from);
      return lane.cards.map((card, at) => ({
        card: numbered(card),
        row: index + 2,
        column: from + 2 + at,
        lane: { label: lane.label, first: at === 0, then: at === lane.cards.length - 1 ? (lane.then?.title ?? null) : null },
        from: lane.from,
      }));
    }),
  ];
  const focused = picked?.scene ?? current ?? row[0]?.id ?? null;

  // The focus stays on the card held while it moves, and follows the scene chosen by a key.
  useEffect(() => {
    const active = document.activeElement;
    if (!list.current || !active || !list.current.contains(active) || !focused) return;
    list.current.querySelector<HTMLElement>(`[data-card="${CSS.escape(focused)}"]`)?.focus();
  }, [focused, row]);

  if (!board) return <p className="studio-storyboard-empty studio-muted">This document has no story yet. Add one in the code to see its scenes here.</p>;

  const onKeyDown = (event: KeyboardEvent<HTMLOListElement>) => {
    // The card with the focus, which a click or a program may have put on any card.
    const on = (event.target as HTMLElement).closest<HTMLElement>("[data-card]")?.dataset.card ?? focused;
    const here = placed.find((each) => each.card.id === on);
    const count = row.length;
    if (picked) {
      const card = main[pickedFrom];
      if (!card) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight" || event.key === "Home" || event.key === "End") {
        event.preventDefault();
        const to = event.key === "Home" ? 0 : event.key === "End" ? count - 1 : Math.max(0, Math.min(count - 1, picked.at + (event.key === "ArrowLeft" ? -1 : 1)));
        if (to === picked.at) return;
        setPicked({ scene: picked.scene, at: to });
        onSay(spokenReorder.moved(card, writtenPlace(cards, main, card.id, to), cards.length));
      } else if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        setPicked(null);
        if (picked.at === pickedFrom) onSay(spokenReorder.cancelled(card));
        else onReorder(card.id, writtenPlace(cards, main, card.id, picked.at));
      } else if (event.key === "Escape") {
        event.preventDefault();
        setPicked(null);
        onSay(spokenReorder.cancelled(card));
      }
      return;
    }
    if (!here) return;
    const inRow = placed.filter((each) => each.row === here.row);
    const at = inRow.indexOf(here);
    const go = (to: Placed | undefined) => {
      if (!to) return;
      event.preventDefault();
      onChoose(to.card.id);
    };
    // Down goes from a scene to the first lane of its choice, then to the next lane of the same
    // choice; Up goes back, to the lane before or to the scene that offers the choice.
    const offering = here.from ?? here.card.id;
    const firsts = placed.filter((each) => each.from === offering && each.lane?.first);
    const lane = firsts.findIndex((each) => each.row === here.row);
    const below = here.from === null ? firsts[0] : firsts[lane + 1];
    const above = here.from === null ? undefined : (firsts[lane - 1] ?? placed.find((each) => each.row === 1 && each.card.id === offering));
    if (event.key === "ArrowLeft") go(inRow[at - 1]);
    else if (event.key === "ArrowRight") go(inRow[at + 1]);
    else if (event.key === "Home") go(inRow[0]);
    else if (event.key === "End") go(inRow.at(-1));
    else if (event.key === "ArrowDown") go(below);
    else if (event.key === "ArrowUp") go(above);
    else if (event.key === " ") {
      event.preventDefault();
      if (here.lane) {
        onSay(spokenReorder.laneRefused(here.card));
        return;
      }
      setPicked({ scene: here.card.id, at });
      onSay(spokenReorder.picked(here.card, cards.length));
    }
  };

  return (
    <div className="studio-storyboard-body">
      <header className="studio-storyboard-head">
        {board.stories.length > 1 ? (
          <ChoiceField label="Story" items={board.stories.map((story) => ({ id: story.id, label: story.title }))} value={board.story} onChange={onChooseStory} />
        ) : (
          <h2 className="studio-storyboard-title">{board.title}</h2>
        )}
        <p className="studio-muted" id="studio-storyboard-hint">
          {board.lanes.length > 0 ? "The arrows choose a scene, down and up into the lanes of a choice; Space picks a scene of the main row up to move it." : "The arrows choose a scene; Space picks it up to move it."}
        </p>
        {onAddScene ? (
          <Button variant="secondary" onPress={onAddScene}>
            Add a scene
          </Button>
        ) : null}
      </header>
      <ol
        ref={list}
        role="listbox"
        aria-orientation="horizontal"
        aria-label={`Scenes of ${board.title}`}
        aria-describedby="studio-storyboard-hint"
        className="studio-filmstrip"
        data-lanes={board.lanes.length > 0 || undefined}
        onKeyDown={onKeyDown}
      >
        {placed.map((each) => (
          <Card
            key={each.card.id}
            placed={each}
            count={cards.length}
            current={each.card.id === current}
            picked={each.card.id === picked?.scene}
            focusable={each.card.id === focused}
            onChoose={() => {
              if (!picked) onChoose(each.card.id);
            }}
          />
        ))}
      </ol>
    </div>
  );
}
