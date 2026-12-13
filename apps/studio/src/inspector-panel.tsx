// The inspector's panel (design 2, decision 4; design 10, decision 11): the title of what is
// selected, then each part with its basic fields, its shortcuts, and "Advanced" for the
// other keys. A field keeps what is typed until Enter or the focus leaving it commits it, and
// Escape puts back the value; a refused edit shows its reason under the field. With nothing
// selected, "In this scene" lists the actions of the scene, and choosing one shows the moment
// after it on the canvas (design 10, decision 21) and the action's own fields under the list.
import type { Described } from "@lonely-chart/contracts";
import { Button, ChoiceField, Field } from "@lonely-chart/design-system";
import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";

import { type FieldInput, type Inspected, type InspectedPart, type InspectorField, fieldsOf } from "./inspector.ts";
import { type Moment, timingLabel } from "./moments.ts";

/** The actions of the scene on the canvas, the moment shown, and the choice of another. */
export interface SceneMoments {
  readonly moments: readonly Moment[];
  /** The source of the action after which the canvas stands; null at the end of the scene. */
  readonly current: string | null;
  readonly onChoose: (source: string | null) => void;
}

/** The actions "In this scene" offers to add, and where they go. */
export interface SceneAdding {
  /** Where a new action goes, said above the buttons: "New actions go after Reveal Transport." */
  readonly where: string;
  readonly offered: readonly { readonly label: string; readonly run: () => void }[];
}

/** The word a choice shows for a key the document does not write. */
export const NOT_SET = "(not set)";

/** A shortcut of a part, such as "Use the name everywhere". */
export interface InspectorShortcut {
  readonly label: string;
  readonly note: string;
  readonly run: () => void;
}

/** One part, with what `describe` gave for it and its shortcuts. */
export interface InspectorSection {
  readonly part: InspectedPart;
  readonly described: Described | null;
  readonly shortcuts: readonly InspectorShortcut[];
  /** What the part uses where it writes nothing, by key, said in the empty fields. */
  readonly inherited?: Readonly<Record<string, string>>;
}

/** What the panel shows and what its fields do. */
export interface InspectorProps {
  readonly inspected: Inspected | null;
  readonly sections: readonly InspectorSection[];
  /** Write what a field holds; gives the reason when the edit was refused, or null. */
  readonly onCommit: (part: InspectedPart, field: InspectorField, input: FieldInput) => Promise<string | null>;
  /** Show the text of a key in the code, for a list or a mapping. */
  readonly onShowInCode?: ((path: string) => void) | undefined;
  /** Whether "Advanced" is open at first; closed unless the showroom shows it open. */
  readonly advancedOpen?: boolean;
  /** The actions of the scene, shown under "In this scene" when nothing is selected. */
  readonly moments?: SceneMoments | null | undefined;
  /** The actions to add, under "In this scene": for the box selected, or for the scene. */
  readonly adding?: SceneAdding | null | undefined;
}

/** The buttons that add an action, with where it goes. */
function Adding({ where, offered }: SceneAdding) {
  return (
    <div className="studio-adding" role="group" aria-label="Add an action">
      <p className="studio-muted">{where}</p>
      <div className="studio-adding-buttons">
        {offered.map((each) => (
          <Button key={each.label} variant="secondary" onPress={each.run}>
            {each.label}
          </Button>
        ))}
      </div>
    </div>
  );
}

/** The value of the row "The end of the scene" in the list of moments. */
const END = "";

/**
 * The actions of the scene as a list box: a click or the arrows choose the moment the canvas
 * shows, Home the first action and End the end of the scene.
 */
function InScene({ moments, current, onChoose, adding }: SceneMoments & { readonly adding: SceneAdding | null }) {
  const list = useRef<HTMLOListElement>(null);
  const rows = [...moments.map((moment) => ({ key: moment.source, label: moment.label, timing: timingLabel(moment) })), { key: END, label: "The end of the scene", timing: "" }];
  const chosen = current ?? END;
  useEffect(() => {
    const active = document.activeElement;
    if (!list.current || !active || !list.current.contains(active)) return;
    list.current.querySelector<HTMLElement>(`[data-moment="${CSS.escape(chosen)}"]`)?.focus();
  }, [chosen]);
  const onKeyDown = (event: KeyboardEvent<HTMLOListElement>) => {
    const at = rows.findIndex((row) => row.key === chosen);
    const to = event.key === "ArrowDown" ? at + 1 : event.key === "ArrowUp" ? at - 1 : event.key === "Home" ? 0 : event.key === "End" ? rows.length - 1 : null;
    if (to === null) return;
    event.preventDefault();
    const row = rows[Math.max(0, Math.min(rows.length - 1, to))];
    if (row) onChoose(row.key === END ? null : row.key);
  };
  return (
    <section className="studio-inspector-part" aria-label="In this scene">
      <h3 className="studio-inspector-heading">In this scene</h3>
      <ol ref={list} role="listbox" aria-label="The actions of this scene" className="studio-moments" onKeyDown={onKeyDown}>
        {rows.map((row) => (
          <li
            key={row.key}
            role="option"
            aria-selected={row.key === chosen}
            tabIndex={row.key === chosen ? 0 : -1}
            data-moment={row.key}
            className="studio-moment"
            onClick={() => onChoose(row.key === END ? null : row.key)}
          >
            <span className="studio-moment-label">{row.label}</span>
            {row.timing ? <span className="studio-moment-timing studio-muted">{row.timing}</span> : null}
          </li>
        ))}
      </ol>
      {adding ? <Adding {...adding} /> : null}
    </section>
  );
}

/**
 * Whether a key pressed in a field goes on to the page: F6 to move between regions, and Ctrl or
 * Cmd with S to save. Undo and the rest stay in the field, as in any field of text.
 */
function reachesPage(event: { readonly key: string; readonly ctrlKey: boolean; readonly metaKey: boolean }): boolean {
  return event.key === "F6" || ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "s");
}

/** A field of one value, committed by Enter or by leaving it. */
function OneValue({ field, mono, onCommit }: { readonly field: InspectorField; readonly mono: boolean; readonly onCommit: (input: FieldInput) => Promise<string | null> }) {
  const [draft, setDraft] = useState(field.value);
  const [error, setError] = useState<string | null>(null);
  const commit = () => {
    if (draft === field.value && error === null) return;
    void onCommit(draft).then((refused) => setError(refused));
  };
  return (
    <div className={mono ? "studio-inspector-mono" : undefined}>
      <Field
        label={field.label}
        value={draft}
        onChange={(value) => {
          setDraft(value);
          setError(null);
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter") commit();
          else if (event.key === "Escape") {
            setDraft(field.value);
            setError(null);
          } else if (reachesPage(event)) event.continuePropagation();
        }}
        isInvalid={error !== null}
        {...(error ? { errorMessage: error } : {})}
        {...(field.help && !error ? { description: field.help } : {})}
        {...(field.kind === "number" ? { inputMode: "decimal" as const } : {})}
        {...(field.placeholder ? { placeholder: field.placeholder } : {})}
      />
    </div>
  );
}

/** A field of two numbers, such as a place or a size, committed together. */
function TwoValues({ field, onCommit }: { readonly field: InspectorField; readonly onCommit: (input: FieldInput) => Promise<string | null> }) {
  const [draft, setDraft] = useState<readonly [string, string]>(field.pair ?? ["", ""]);
  const [error, setError] = useState<string | null>(null);
  const legend = useId();
  const labels = field.pairLabels ?? ["First", "Second"];
  const commit = () => {
    if (draft[0] === field.pair?.[0] && draft[1] === field.pair[1] && error === null) return;
    void onCommit(draft).then((refused) => setError(refused));
  };
  return (
    <fieldset className="studio-inspector-pair" aria-labelledby={legend}>
      <legend id={legend} className="ds-label">
        {field.label}
      </legend>
      {labels.map((label, at) => (
        <Field
          key={label}
          label={label}
          value={draft[at] ?? ""}
          inputMode="decimal"
          onChange={(value) => {
            setDraft(at === 0 ? [value, draft[1]] : [draft[0], value]);
            setError(null);
          }}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key === "Enter") commit();
            else if (event.key === "Escape") {
              setDraft(field.pair ?? ["", ""]);
              setError(null);
            } else if (reachesPage(event)) event.continuePropagation();
          }}
          isInvalid={error !== null}
          {...(at === 1 && error ? { errorMessage: error } : {})}
        />
      ))}
    </fieldset>
  );
}

/** One field of whatever kind its key takes. */
function FieldOf({ part, field, onCommit, onShowInCode }: { readonly part: InspectedPart; readonly field: InspectorField } & Pick<InspectorProps, "onCommit" | "onShowInCode">) {
  const [error, setError] = useState<string | null>(null);
  const commit = (input: FieldInput) => onCommit(part, field, input);
  switch (field.kind) {
    case "pair":
      return <TwoValues field={field} onCommit={commit} />;
    case "choice": {
      const items = [...(field.required ? [] : [NOT_SET]), ...field.choices].map((id) => ({ id, label: id }));
      return (
        <div>
          <ChoiceField
            label={field.label}
            items={items}
            value={field.written ? field.value : null}
            placeholder={NOT_SET}
            onChange={(id) => void commit(id === NOT_SET ? "" : id).then(setError)}
            {...(field.help ? { description: field.help } : {})}
          />
          {error ? (
            <p className="ds-error" role="alert">
              {error}
            </p>
          ) : null}
        </div>
      );
    }
    case "structure":
      return (
        <div className="studio-inspector-structure">
          <span className="ds-label">{field.label}</span>
          <span className="studio-muted">{field.written ? "Written in the code" : "Not written"}</span>
          {field.written && onShowInCode ? (
            <Button variant="quiet" onPress={() => onShowInCode(`${part.path}/${field.key}`)}>
              Show in the code
            </Button>
          ) : null}
        </div>
      );
    default:
      return <OneValue field={field} mono={field.kind === "source" || field.kind === "identifier"} onCommit={commit} />;
  }
}

/** The fields of a list, each remade when its value changes, so a draft never outlives an edit. */
function Fields({ part, fields, onCommit, onShowInCode }: { readonly part: InspectedPart; readonly fields: readonly InspectorField[] } & Pick<InspectorProps, "onCommit" | "onShowInCode">): ReactNode {
  return fields.map((field) => <FieldOf key={`${part.path}/${field.key}=${field.value}`} part={part} field={field} onCommit={onCommit} onShowInCode={onShowInCode} />);
}

/**
 * The inspector: what is selected, its parts and their fields.
 *
 * @example
 * <Inspector inspected={inspectedParts(plan, selection, place)} sections={sections} onCommit={write} />
 */
export function Inspector({ inspected, sections, onCommit, onShowInCode, advancedOpen = false, moments = null, adding = null }: InspectorProps) {
  if (!inspected) return null;
  if ("message" in inspected) {
    return (
      <div className="studio-inspector-body">
        <p className="studio-muted">{inspected.message}</p>
      </div>
    );
  }
  const advanced = sections.flatMap((section) => {
    const fields = section.described ? fieldsOf(section.described, section.inherited).advanced : [];
    return fields.length > 0 ? [{ section, fields }] : [];
  });
  const part = (section: InspectorSection) => {
    const fields = section.described ? fieldsOf(section.described, section.inherited).basic : [];
    return (
      <section key={section.part.path} className="studio-inspector-part" aria-label={section.part.heading}>
        <h3 className="studio-inspector-heading">{section.part.heading}</h3>
        {section.described && !section.described.description ? <p className="studio-muted">This part is not in the document as it is now.</p> : null}
        {section.shortcuts.map((shortcut) => (
          <div key={shortcut.label} className="studio-inspector-shortcut">
            <p>{shortcut.note}</p>
            <Button variant="secondary" onPress={shortcut.run}>
              {shortcut.label}
            </Button>
          </div>
        ))}
        <Fields part={section.part} fields={fields} onCommit={onCommit} onShowInCode={onShowInCode} />
      </section>
    );
  };
  // The action chosen in "In this scene" shows its fields under the list, so that choosing a
  // row never moves the rows below it.
  const action = sections.filter((section) => section.part.scope === "action");
  return (
    <div className="studio-inspector-body">
      <header className="studio-inspector-head">
        <h2 className="studio-inspector-title">{inspected.title}</h2>
        <p className="studio-muted">{inspected.subtitle}</p>
      </header>
      {sections.filter((section) => section.part.scope !== "action").map(part)}
      {moments ? (
        <InScene {...moments} adding={adding ?? null} />
      ) : adding ? (
        <section className="studio-inspector-part" aria-label="In this scene">
          <h3 className="studio-inspector-heading">In this scene</h3>
          <Adding {...adding} />
        </section>
      ) : null}
      {action.map(part)}
      {advanced.length > 0 ? (
        <details className="studio-inspector-advanced" open={advancedOpen}>
          <summary>Advanced</summary>
          {advanced.map(({ section, fields }) => (
            <section key={section.part.path} className="studio-inspector-part" aria-label={`${section.part.heading}, advanced`}>
              {advanced.length > 1 ? <h3 className="studio-inspector-heading">{section.part.heading}</h3> : null}
              <Fields part={section.part} fields={fields} onCommit={onCommit} onShowInCode={onShowInCode} />
            </section>
          ))}
        </details>
      ) : null}
    </div>
  );
}
