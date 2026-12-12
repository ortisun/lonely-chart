// The storyboard's panel (design 10, decisions 11, 20 and 21): the cards of a story in a row,
// a list box across. A click or the arrows choose the scene the canvas shows, Home and End
// the first and the last; Space picks the card up, the arrows move it and Space puts it down,
// as one move of the scene; Escape cancels. Each step is said in the status line.
import { ChoiceField } from "@lonely-chart/design-system";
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
  /** The card held by the keyboard, at first; only the showroom gives one. */
  readonly initialPicked?: { readonly scene: string; readonly at: number } | null;
}

/** One card: its number, its name, its details, and a mark for its problems. */
function Card({ card, count, current, picked, focusable, onChoose }: { readonly card: SceneCard; readonly count: number; readonly current: boolean; readonly picked: boolean; readonly focusable: boolean; readonly onChoose: () => void }) {
  return (
    <li
      role="option"
      id={`studio-card-${card.id}`}
      className="studio-card"
      aria-selected={current}
      aria-label={cardLabel(card, count)}
      tabIndex={focusable ? 0 : -1}
      data-card={card.id}
      data-picked={picked || undefined}
      onClick={onChoose}
    >
      <span className="studio-card-number" aria-hidden="true">
        {card.number}
      </span>
      <span className="studio-card-title">{card.title}</span>
      <span className="studio-card-details studio-muted">{cardDetails(card)}</span>
      {card.errors + card.warnings > 0 ? (
        <span className={`studio-card-problems ${card.errors > 0 ? "studio-card-errors" : "studio-card-warnings"}`} aria-hidden="true">
          {card.errors > 0 ? "!" : "▲"} {card.errors + card.warnings}
        </span>
      ) : null}
    </li>
  );
}

/**
 * The storyboard: the story's name, a choice of story when there are several, and its cards.
 *
 * @example
 * <StoryboardPanel board={storyboardOf(plan, null, diagnostics)} current="seven-layers" onChoose={show} onReorder={move} onChooseStory={pick} onSay={say} />
 */
export function StoryboardPanel({ board, current, onChoose, onReorder, onChooseStory, onSay, initialPicked = null }: StoryboardProps) {
  const [picked, setPicked] = useState<{ scene: string; at: number } | null>(initialPicked);
  const list = useRef<HTMLOListElement>(null);
  const cards = board?.cards ?? [];
  const pickedFrom = picked ? cards.findIndex((card) => card.id === picked.scene) : -1;
  const shown = picked && pickedFrom >= 0 ? reordered(cards, pickedFrom, picked.at) : cards;
  const focused = picked?.scene ?? current ?? cards[0]?.id ?? null;

  // The focus stays on the card held while it moves, and follows the scene chosen by a key.
  useEffect(() => {
    const active = document.activeElement;
    if (!list.current || !active || !list.current.contains(active) || !focused) return;
    list.current.querySelector<HTMLElement>(`[data-card="${CSS.escape(focused)}"]`)?.focus();
  }, [focused, shown]);

  if (!board) return <p className="studio-storyboard-empty studio-muted">This document has no story yet. Add one in the code to see its scenes here.</p>;

  const onKeyDown = (event: KeyboardEvent<HTMLOListElement>) => {
    // The card with the focus, which a click or a program may have put on any card.
    const on = (event.target as HTMLElement).closest<HTMLElement>("[data-card]")?.dataset.card ?? focused;
    const at = shown.findIndex((card) => card.id === on);
    const count = shown.length;
    if (picked) {
      const card = cards[pickedFrom];
      if (!card) return;
      if (event.key === "ArrowLeft" || event.key === "ArrowRight" || event.key === "Home" || event.key === "End") {
        event.preventDefault();
        const to = event.key === "Home" ? 0 : event.key === "End" ? count - 1 : Math.max(0, Math.min(count - 1, picked.at + (event.key === "ArrowLeft" ? -1 : 1)));
        if (to === picked.at) return;
        setPicked({ scene: picked.scene, at: to });
        onSay(spokenReorder.moved(card, to, count));
      } else if (event.key === " " || event.key === "Enter") {
        event.preventDefault();
        setPicked(null);
        if (picked.at === pickedFrom) onSay(spokenReorder.cancelled(card));
        else onReorder(card.id, picked.at);
      } else if (event.key === "Escape") {
        event.preventDefault();
        setPicked(null);
        onSay(spokenReorder.cancelled(card));
      }
      return;
    }
    const go = (to: number) => {
      const card = shown[Math.max(0, Math.min(count - 1, to))];
      if (!card) return;
      event.preventDefault();
      onChoose(card.id);
    };
    if (event.key === "ArrowLeft") go(at - 1);
    else if (event.key === "ArrowRight") go(at + 1);
    else if (event.key === "Home") go(0);
    else if (event.key === "End") go(count - 1);
    else if (event.key === " ") {
      const card = shown[at];
      if (!card) return;
      event.preventDefault();
      setPicked({ scene: card.id, at });
      onSay(spokenReorder.picked(card, count));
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
          The arrows choose a scene; Space picks it up to move it.
        </p>
      </header>
      <ol
        ref={list}
        role="listbox"
        aria-orientation="horizontal"
        aria-label={`Scenes of ${board.title}`}
        aria-describedby="studio-storyboard-hint"
        className="studio-filmstrip"
        onKeyDown={onKeyDown}
      >
        {shown.map((card, at) => (
          <Card
            key={card.id}
            card={{ ...card, number: at + 1 }}
            count={shown.length}
            current={card.id === current}
            picked={card.id === picked?.scene}
            focusable={card.id === focused}
            onChoose={() => {
              if (!picked) onChoose(card.id);
            }}
          />
        ))}
      </ol>
    </div>
  );
}
