// The inspector's panel (design 2, decision 4; design 10, decision 11): the title of what is
// selected, then each part with its basic fields, its shortcuts, and "Advanced" for the
// other keys. A field keeps what is typed until Enter or the focus leaving it commits it, and
// Escape puts back the value; a refused edit shows its reason under the field. With nothing
// selected, "In this scene" lists the actions of the scene, and choosing one shows the moment
// after it on the canvas (design 10, decision 21) and the action's own fields under the list.
// A key that holds parts is a list of its items: a row opens an item on its own fields, with
// the buttons that move it, copy it and remove it, and "Edit as text" shows the whole key as
// the document writes it, an element of XML or lines of YAML, to change in place.
import type { Described } from "@lonely-chart/contracts";
import { Button, ChoiceField, Field, IconButton } from "@lonely-chart/design-system";
import { ArrowDown, ArrowUp, ChevronDown, ChevronRight, Copy, Group, Trash2, Ungroup } from "lucide-react";
import { type KeyboardEvent, type ReactNode, useEffect, useId, useRef, useState } from "react";

import { type FieldInput, type Inspected, type InspectedPart, type InspectorField, type ItemAction, fieldsOf, itemLabel, startingText } from "./inspector.ts";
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
  /** Describe an item of a list of parts, to show its own fields when its row is opened. */
  readonly onDescribe?: ((path: string) => Promise<Described>) | undefined;
  /** Move, copy or remove an item of a list of parts, said by its label; gives the reason when the edit was refused, or null. */
  readonly onItem?: ((part: InspectedPart, field: InspectorField, index: number, action: ItemAction, label: string) => Promise<string | null>) | undefined;
  /** What the canvas calls an item, by its path, such as the words of an action of the scene. */
  readonly labels?: ReadonlyMap<string, string> | undefined;
  /** A list of parts shown open at first, as the showroom shows it: an item opened, or the list as text. */
  readonly initial?: InitialParts | undefined;
  /**
   * Delete what is selected on the canvas, as Delete does: the button stands in the head of
   * the inspector, as Excalidraw shows a bin with the properties of a shape, so that a person
   * who does not know the key finds it.
   */
  readonly onDelete?: (() => void) | undefined;
  /** Group the boxes selected, as Ctrl G does; offered when two or more are selected. */
  readonly onGroup?: (() => void) | undefined;
  /** Take the group selected apart, as Ctrl Shift G does; offered when one group is selected. */
  readonly onUngroup?: (() => void) | undefined;
}

/** A list of parts as it stands at first, for the showroom. */
export interface InitialParts {
  /** The key, by the path of its part and its name: `stories/main/scenes/one/actions`. */
  readonly field: string;
  /** The item opened, counted from 0. */
  readonly item?: number;
  /** Whether the list is shown as its text. */
  readonly asText?: boolean;
  /** The description of the item opened, which the studio asks for when the row is opened. */
  readonly described?: Described;
}

/** What the fields of a part may do beyond their own value. */
type FieldActions = Pick<InspectorProps, "onCommit" | "onShowInCode" | "onDescribe" | "onItem" | "labels" | "initial">;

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

/** The lines a field of several lines shows at first: as many as it holds, between 3 and 12. */
function linesOf(value: string): number {
  return Math.min(12, Math.max(3, value.split("\n").length + 1));
}

/**
 * A field of one value, committed by Enter or by leaving it. A field of several lines takes
 * Enter as a line break, and is committed by Ctrl or Cmd with Enter, or by leaving it.
 */
function OneValue({ field, mono, onCommit }: { readonly field: InspectorField; readonly mono: boolean; readonly onCommit: (input: FieldInput) => Promise<string | null> }) {
  const [draft, setDraft] = useState(field.value);
  const [error, setError] = useState<string | null>(null);
  const commit = () => {
    if (draft === field.value && error === null) return;
    void onCommit(draft).then((refused) => setError(refused));
  };
  const multiline = field.multiline === true;
  const help = multiline && !field.help ? "Enter starts a new line; Ctrl or Cmd with Enter writes it." : field.help;
  return (
    <div className={mono ? "studio-inspector-mono" : undefined}>
      <Field
        label={field.label}
        value={draft}
        {...(multiline ? { lines: linesOf(field.value) } : {})}
        onChange={(value) => {
          setDraft(value);
          setError(null);
        }}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (!multiline || event.ctrlKey || event.metaKey)) commit();
          else if (event.key === "Escape") {
            setDraft(field.value);
            setError(null);
          } else if (reachesPage(event)) event.continuePropagation();
        }}
        isInvalid={error !== null}
        {...(error ? { errorMessage: error } : {})}
        {...(help && !error ? { description: help } : {})}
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

/**
 * The text of a key that holds parts, as the document writes it, changed in place: Apply, or
 * Ctrl or Cmd with Enter, writes it; Cancel, or Escape, leaves it as it was. A refusal, such
 * as an element that does not close, is said under it, with its line and its column.
 */
function AsText({ part, field, onCommit, onDone }: { readonly part: InspectedPart; readonly field: InspectorField; readonly onCommit: (input: FieldInput) => Promise<string | null>; readonly onDone: () => void }) {
  const [draft, setDraft] = useState(field.written ? field.value : startingText(part.path, field));
  const [error, setError] = useState<string | null>(null);
  const own = useRef<HTMLDivElement>(null);
  // The text takes the focus when it opens, so the keyboard goes on from the button pressed.
  useEffect(() => {
    own.current?.querySelector("textarea")?.focus();
  }, []);
  const apply = () => {
    void onCommit(draft).then((refused) => {
      setError(refused);
      if (refused === null) onDone();
    });
  };
  const spelling = field.spelling === "xml" ? "its element of XML" : "its lines of YAML";
  return (
    <div ref={own} className="studio-inspector-mono studio-inspector-as-text">
      <Field
        label={`${field.label}, as text`}
        value={draft}
        lines={linesOf(draft)}
        onChange={(value) => {
          setDraft(value);
          setError(null);
        }}
        onKeyDown={(event) => {
          if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) apply();
          else if (event.key === "Escape") onDone();
          else if (reachesPage(event)) event.continuePropagation();
        }}
        isInvalid={error !== null}
        {...(error ? { errorMessage: error } : { description: `The whole of ${field.label.toLowerCase()} as the code writes it, ${spelling}. Ctrl or Cmd with Enter applies it; Escape cancels.` })}
      />
      <div className="studio-inspector-as-text-buttons">
        <Button variant="primary" onPress={apply}>
          Apply
        </Button>
        <Button variant="secondary" onPress={onDone}>
          Cancel
        </Button>
      </div>
    </div>
  );
}

/**
 * Whether a key is shown as its text, and the setter that, on leaving the text, gives the focus
 * back to the button "Edit as text" inside `group`, so the keyboard stays where it was.
 */
function useAsText(initial: boolean) {
  const group = useRef<HTMLDivElement>(null);
  const [asText, setAsText] = useState(initial);
  const left = useRef(false);
  useEffect(() => {
    if (asText || !left.current) return;
    left.current = false;
    group.current?.querySelector<HTMLElement>("[data-edit-as-text-wrap] button")?.focus();
  }, [asText]);
  const show = (shown: boolean) => {
    if (!shown) left.current = true;
    setAsText(shown);
  };
  return { group, asText, show };
}

/** The button that shows a key as its text. */
function EditAsText({ onPress }: { readonly onPress: () => void }) {
  return (
    <span data-edit-as-text-wrap="" className="studio-inspector-edit-as-text">
      <Button variant="secondary" onPress={onPress}>
        Edit as text
      </Button>
    </span>
  );
}

/** The fields of an item of a list, opened from its row: what `describe` gives for its path. */
function ItemFields({ path, label, version, actions, initial }: { readonly path: string; readonly label: string; readonly version: string; readonly actions: FieldActions; readonly initial?: Described | undefined }) {
  const [described, setDescribed] = useState<Described | null>(initial ?? null);
  useEffect(() => {
    let current = true;
    void actions.onDescribe?.(path).then((answer) => {
      if (current) setDescribed(answer);
    });
    return () => {
      current = false;
    };
  }, [path, version, actions.onDescribe]);
  if (!described) return null;
  if (!described.description) return <p className="studio-muted">This item is not in the document as it is now.</p>;
  const { basic, advanced } = fieldsOf(described);
  return <Fields part={{ path, heading: label, scope: "item" }} fields={[...basic, ...advanced]} {...actions} />;
}

/**
 * A key that holds parts, such as the choices of a scene or the appearances of a view: one row
 * an item, each opening its own fields under it with the buttons that move it up or down, copy
 * it after itself and remove it; "Edit as text" shows the whole key as the document writes it.
 */
function PartsField({ part, field, actions }: { readonly part: InspectedPart; readonly field: InspectorField; readonly actions: FieldActions }) {
  const initial = actions.initial?.field === `${part.path}/${field.key}` ? actions.initial : undefined;
  const [open, setOpen] = useState<number | null>(initial?.item ?? null);
  const { group, asText, show } = useAsText(initial?.asText ?? false);
  const [error, setError] = useState<string | null>(null);
  const title = useId();
  const items = field.items ?? [];
  const commit = (input: FieldInput) => actions.onCommit(part, field, input);
  const act = (index: number, action: ItemAction, label: string) => {
    void actions.onItem?.(part, field, index, action, label).then((refused) => {
      setError(refused);
      if (refused !== null) return;
      // The opened item stays open where it goes; a copy opens, a removed item closes.
      setOpen(action === "up" ? index - 1 : action === "down" || action === "copy" ? index + 1 : null);
    });
  };
  const count = items.length === 1 ? "1 item" : `${items.length} items`;
  return (
    <div ref={group} className="studio-inspector-parts" role="group" aria-labelledby={title}>
      <div className="studio-inspector-parts-head">
        <span id={title} className="ds-label">
          {field.label}
        </span>
        <span className="studio-muted">{field.written ? count : "None yet"}</span>
      </div>
      {asText ? (
        <AsText part={part} field={field} onCommit={commit} onDone={() => show(false)} />
      ) : (
        <>
          {items.length > 0 ? (
            <ol className="studio-inspector-items">
              {items.map((item, index) => {
                const label = itemLabel(item, actions.labels);
                const expanded = open === index;
                return (
                  <li key={item.path} className="studio-inspector-item" data-open={expanded ? "" : undefined}>
                    <button type="button" className="studio-inspector-item-row" aria-expanded={expanded} onClick={() => setOpen(expanded ? null : index)}>
                      {expanded ? <ChevronDown aria-hidden="true" className="ds-icon" /> : <ChevronRight aria-hidden="true" className="ds-icon" />}
                      <span className="studio-inspector-item-label">{label}</span>
                    </button>
                    {expanded ? (
                      <div className="studio-inspector-item-body" role="group" aria-label={label}>
                        <div className="studio-inspector-item-tools">
                          <IconButton label={`Move ${label} up`} icon={ArrowUp} isDisabled={index === 0} onPress={() => act(index, "up", label)} />
                          <IconButton label={`Move ${label} down`} icon={ArrowDown} isDisabled={index === items.length - 1} onPress={() => act(index, "down", label)} />
                          <IconButton label={`Copy ${label}`} icon={Copy} onPress={() => act(index, "copy", label)} />
                          <IconButton label={`Remove ${label}`} icon={Trash2} onPress={() => act(index, "remove", label)} />
                        </div>
                        <ItemFields path={item.fields} label={label} version={field.value} actions={actions} initial={initial?.item === index ? initial.described : undefined} />
                      </div>
                    ) : null}
                  </li>
                );
              })}
            </ol>
          ) : null}
          {error ? (
            <p className="ds-error" role="alert">
              {error}
            </p>
          ) : null}
          <div className="studio-inspector-parts-buttons">
            <EditAsText onPress={() => show(true)} />
            {field.written && actions.onShowInCode ? (
              <Button variant="quiet" onPress={() => actions.onShowInCode?.(`${part.path}/${field.key}`)}>
                Show in the code
              </Button>
            ) : null}
          </div>
        </>
      )}
    </div>
  );
}

/** A part, or the data of plugins: its text, changed in place with "Edit as text". */
function StructureField({ part, field, actions }: { readonly part: InspectedPart; readonly field: InspectorField; readonly actions: FieldActions }) {
  const { group, asText, show } = useAsText(false);
  const title = useId();
  return (
    <div ref={group} className="studio-inspector-parts" role="group" aria-labelledby={title}>
      <div className="studio-inspector-parts-head">
        <span id={title} className="ds-label">
          {field.label}
        </span>
        <span className="studio-muted">{field.written ? "Written" : "Not written"}</span>
      </div>
      {asText ? <AsText part={part} field={field} onCommit={(input) => actions.onCommit(part, field, input)} onDone={() => show(false)} /> : null}
      <div className="studio-inspector-parts-buttons" hidden={asText}>
        <EditAsText onPress={() => show(true)} />
        {field.written && actions.onShowInCode ? (
          <Button variant="quiet" onPress={() => actions.onShowInCode?.(`${part.path}/${field.key}`)}>
            Show in the code
          </Button>
        ) : null}
      </div>
    </div>
  );
}

/** One field of whatever kind its key takes. */
function FieldOf({ part, field, ...actions }: { readonly part: InspectedPart; readonly field: InspectorField } & FieldActions) {
  const { onCommit } = actions;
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
    case "parts":
      return <PartsField part={part} field={field} actions={actions} />;
    case "structure":
      return <StructureField part={part} field={field} actions={actions} />;
    default:
      return <OneValue field={field} mono={field.kind === "source" || field.kind === "identifier"} onCommit={commit} />;
  }
}

/**
 * The fields of a list, each remade when its value changes, so a draft never outlives an edit.
 * A list of parts keeps its place, so the item opened stays open through an edit of it.
 */
function Fields({ part, fields, ...actions }: { readonly part: InspectedPart; readonly fields: readonly InspectorField[] } & FieldActions): ReactNode {
  return fields.map((field) => <FieldOf key={field.kind === "parts" ? `${part.path}/${field.key}` : `${part.path}/${field.key}=${field.value}`} part={part} field={field} {...actions} />);
}

/**
 * The inspector: what is selected, its parts and their fields.
 *
 * @example
 * <Inspector inspected={inspectedParts(plan, selection, place)} sections={sections} onCommit={write} />
 */
export function Inspector({ inspected, sections, onCommit, onShowInCode, onDescribe, onItem, labels, initial, advancedOpen = false, moments = null, adding = null, onDelete, onGroup, onUngroup }: InspectorProps) {
  const actions: FieldActions = { onCommit, onShowInCode, onDescribe, onItem, labels, initial };
  if (!inspected) return null;
  // What can be done to what is selected: the buttons of the head, also over several boxes,
  // which show no properties but can be grouped or deleted together.
  const selectionActions =
    onDelete || onGroup || onUngroup ? (
      <div className="studio-inspector-actions">
        {onGroup ? (
          <Button variant="secondary" onPress={onGroup}>
            <Group aria-hidden="true" className="ds-icon" /> Group
          </Button>
        ) : null}
        {onUngroup ? (
          <Button variant="secondary" onPress={onUngroup}>
            <Ungroup aria-hidden="true" className="ds-icon" /> Ungroup
          </Button>
        ) : null}
        {onDelete ? (
          <Button variant="secondary" onPress={onDelete}>
            <Trash2 aria-hidden="true" className="ds-icon" /> Delete
          </Button>
        ) : null}
      </div>
    ) : null;
  if ("message" in inspected) {
    return (
      <div className="studio-inspector-body">
        <p className="studio-muted">{inspected.message}</p>
        {selectionActions}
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
        <Fields part={section.part} fields={fields} {...actions} />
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
        {selectionActions}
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
              <Fields part={section.part} fields={fields} {...actions} />
            </section>
          ))}
        </details>
      ) : null}
    </div>
  );
}
