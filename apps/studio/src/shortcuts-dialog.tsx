// The dialog of the keys (design 10, decision 12; the brief of 2026-12-13, wave 5): `?` on
// the canvas, the main menu or the palette opens it, as `?` opens Excalidraw's help. It lists
// every key of {@link SHORTCUTS} by group, in the names of the person's system.
import { Button, Keys, ModalDialog } from "@lonely-chart/design-system";

import { SHORTCUTS } from "./shortcuts.ts";

/** What the dialog takes. */
export interface ShortcutsDialogProps {
  readonly isOpen: boolean;
  readonly onOpenChange: (open: boolean) => void;
}

/** The groups of keys, as the dialog shows them, for a page that shows them in place. */
export function ShortcutList() {
  return (
    <div className="studio-shortcuts">
      {SHORTCUTS.map((group) => (
        <section key={group.name} className="studio-shortcuts-group" aria-labelledby={`studio-keys-${group.name}`}>
          <h3 id={`studio-keys-${group.name}`} className="studio-shortcuts-name">
            {group.name}
          </h3>
          <dl className="studio-shortcuts-list">
            {group.shortcuts.map((shortcut) => (
              <div key={`${group.name}-${shortcut.does}`} className="studio-shortcuts-row">
                <dt>{shortcut.does}</dt>
                <dd>
                  {shortcut.keys.map((keys, at) => (
                    <span key={keys.join("+")}>
                      {at > 0 ? <span className="studio-muted"> or </span> : null}
                      <Keys keys={keys} />
                    </span>
                  ))}
                  {shortcut.gesture ? (
                    <span className="studio-shortcuts-gesture">
                      {shortcut.keys.length > 0 ? <span className="studio-muted"> or </span> : null}
                      {shortcut.gesture}
                    </span>
                  ) : null}
                </dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
    </div>
  );
}

/**
 * The dialog that lists every key of the studio.
 *
 * @example
 * <ShortcutsDialog isOpen={open} onOpenChange={setOpen} />
 */
export function ShortcutsDialog({ isOpen, onOpenChange }: ShortcutsDialogProps) {
  return (
    <ModalDialog
      isOpen={isOpen}
      onOpenChange={onOpenChange}
      title="Keys"
      actions={
        <Button variant="secondary" onPress={() => onOpenChange(false)}>
          Close
        </Button>
      }
    >
      <ShortcutList />
    </ModalDialog>
  );
}
