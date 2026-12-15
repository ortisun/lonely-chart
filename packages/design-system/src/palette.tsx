// The command palette (design 10, decision 13): a combobox in a dialog. The field keeps the
// focus while the arrows move through the commands below it, Enter runs the one marked, and
// Escape closes it. The caller finds the commands for the words typed, so the palette shows
// them in the order given, each with its group and its keys; a command that cannot apply is
// shown with its reason, and cannot be run.
import type { Key } from "react-aria-components";
import { Autocomplete, Dialog, Header, Input, Menu, MenuItem, Modal, ModalOverlay, SearchField, Text } from "react-aria-components";

import { Keys } from "./keys.tsx";

/** A command of the palette, as it is shown. */
export interface PaletteItem {
  readonly id: string;
  readonly label: string;
  /** The group it belongs to, shown after it, such as "View". */
  readonly group: string;
  readonly keys?: readonly string[] | undefined;
  /** Why it cannot run now; null or absent when it can. */
  readonly reason?: string | null | undefined;
}

/** What the palette takes. */
export interface CommandPaletteProps {
  readonly isOpen: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** The words in its field. */
  readonly query: string;
  readonly onQueryChange: (query: string) => void;
  /** The commands found for the words, in the order to show them. */
  readonly items: readonly PaletteItem[];
  /** Runs a command; the palette closes first. */
  readonly onRun: (id: string) => void;
}

/** The box of the palette, apart from the overlay that holds it, for a page that shows it in place. */
export function PaletteBody({ query, onQueryChange, items, onRun, onClose }: Omit<CommandPaletteProps, "isOpen" | "onOpenChange"> & { readonly onClose: () => void }) {
  const disabled = items.filter((item) => item.reason).map((item) => item.id);
  return (
    <Dialog className="ds-palette" aria-label="Search or run a command">
      <Autocomplete inputValue={query} onInputChange={onQueryChange}>
        <SearchField className="ds-palette-search" aria-label="Search or run a command" autoFocus>
          <Input className="ds-palette-input" placeholder="Search or run a command" />
        </SearchField>
        <Header className="ds-palette-count">{items.length === 0 ? "No command holds these words." : items.length === 1 ? "1 command" : `${items.length} commands`}</Header>
        <Menu
          className="ds-palette-list"
          aria-label="Commands"
          items={items}
          disabledKeys={disabled}
          onAction={(key: Key) => {
            onClose();
            onRun(String(key));
          }}
          renderEmptyState={() => <p className="ds-palette-empty">No command holds these words. Try a verb, such as zoom, group or scene.</p>}
        >
          {(item) => (
            <MenuItem id={item.id} textValue={item.label} className="ds-palette-item">
              <Text slot="label" className="ds-palette-label">
                {item.label}
              </Text>
              {item.reason ? (
                <Text slot="description" className="ds-palette-reason">
                  {item.reason}
                </Text>
              ) : null}
              <span className="ds-palette-group">{item.group}</span>
              {item.keys && item.keys.length > 0 ? <Keys keys={item.keys} /> : null}
            </MenuItem>
          )}
        </Menu>
      </Autocomplete>
    </Dialog>
  );
}

/**
 * The command palette, open while `isOpen`, over a dimmed page; Escape and a press outside
 * close it through `onOpenChange`.
 *
 * @example
 * <CommandPalette isOpen={open} onOpenChange={setOpen} query={words} onQueryChange={setWords} items={found} onRun={run} />
 */
export function CommandPalette({ isOpen, onOpenChange, ...body }: CommandPaletteProps) {
  return (
    <ModalOverlay className="ds-overlay ds-palette-overlay" isOpen={isOpen} onOpenChange={onOpenChange} isDismissable>
      <Modal className="ds-modal ds-palette-modal">
        <PaletteBody {...body} onClose={() => onOpenChange(false)} />
      </Modal>
    </ModalOverlay>
  );
}
