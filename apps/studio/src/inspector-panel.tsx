// The inspector's panel (design 2, decision 4; design 10, decision 11): the title of what is
// selected, then each part with its basic fields, its shortcuts, and "Advanced" for the
// other keys. A field keeps what is typed until Enter or the focus leaving it commits it, and
// Escape puts back the value; a refused edit shows its reason under the field.
import type { Described } from "@lonely-chart/contracts";
import { Button, ChoiceField, Field } from "@lonely-chart/design-system";
import { type ReactNode, useId, useState } from "react";

import { type FieldInput, type Inspected, type InspectedPart, type InspectorField, fieldsOf } from "./inspector.ts";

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
export function Inspector({ inspected, sections, onCommit, onShowInCode, advancedOpen = false }: InspectorProps) {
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
  return (
    <div className="studio-inspector-body">
      <header className="studio-inspector-head">
        <h2 className="studio-inspector-title">{inspected.title}</h2>
        <p className="studio-muted">{inspected.subtitle}</p>
      </header>
      {sections.map((section) => {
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
      })}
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
