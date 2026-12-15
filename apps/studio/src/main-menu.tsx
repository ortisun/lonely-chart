// The main menu: the button at the top left of the canvas that opens what concerns the whole
// document and the studio, as the menu of Excalidraw does (the brief of 2026-12-13, wave 1).
// It holds only what works: the way home, Play, the keys of the studio, Export image and the
// two modes of design 13, the theme of the studio, and the background of the view on screen,
// which is written into the document.
import { ChoiceGroup, type ChoiceOption, ColorChoice, Keys, PopoverButton } from "@lonely-chart/design-system";
import { Eye, FolderOpen, ImageDown, Keyboard, Maximize, Menu, Monitor, Moon, Pencil, Play, Sun } from "lucide-react";

import { CANVAS_COLORS, QUICK_CANVAS } from "./colors.ts";
import { type Modes, OUTWARD_KEYS, type Outward } from "./modes.ts";

/** The theme of the studio: the one the system asks for, or one chosen. */
export type StudioTheme = "system" | "light" | "dark";

/** Where the page keeps the theme chosen. */
export const THEME_KEY = "lonely-chart.studio.theme";

/** The theme kept under {@link THEME_KEY}, or the system's when nothing valid is kept. */
export function keptTheme(storage: Pick<Storage, "getItem"> | null): StudioTheme {
  try {
    const kept = storage?.getItem(THEME_KEY);
    return kept === "light" || kept === "dark" ? kept : "system";
  } catch {
    return "system";
  }
}

/** The class of the root that holds a theme chosen against the system's, from the tokens' style sheet. */
export function themeClass(theme: StudioTheme): "lc-light" | "lc-dark" | null {
  return theme === "system" ? null : `lc-${theme}`;
}

const THEMES: readonly ChoiceOption<StudioTheme>[] = [
  { value: "system", label: "As the system", icon: Monitor },
  { value: "light", label: "Light", icon: Sun },
  { value: "dark", label: "Dark", icon: Moon },
];

/** What the main menu shows. */
export interface MainMenuProps {
  /** The address of the home page, with every document. */
  readonly listHref: string;
  /** The address that plays the document; null while it does not compile. */
  readonly playHref: string | null;
  /** The theme of the studio and what chooses another; absent where the page cannot change it. */
  readonly theme?: { readonly value: StudioTheme; readonly onChange: (theme: StudioTheme) => void } | undefined;
  /** The background of the view on screen and what writes another; absent with no canvas view on screen. */
  readonly background?: { readonly value: string; readonly onChange: (word: string) => void } | undefined;
  /** Show the dialog of the keys; absent where the page has none. */
  readonly onShowKeys?: (() => void) | undefined;
  /** The modes of design 13 and what asks for Export image or changes a mode; absent where the page has none. */
  readonly outward?: { readonly modes: Modes; readonly onOutward: (outward: Outward) => void } | undefined;
}

/**
 * The main menu of the studio.
 *
 * @example
 * <MainMenu listHref="/studio/" playHref="/play/osi.lcl.xml" theme={{ value: "system", onChange }} />
 */
export function MainMenu({ listHref, playHref, theme, background, onShowKeys, outward }: MainMenuProps) {
  const hex = background && background.value.startsWith("#") ? background.value : null;
  return (
    <PopoverButton label="Main menu" icon={Menu} panelClassName="studio-menu-panel">
      {(close) => (
        <>
          <nav className="studio-menu-links" aria-label="Go to">
            <a className="studio-menu-link" href={listHref}>
              <FolderOpen aria-hidden="true" className="ds-icon" />
              All documents
            </a>
            {playHref ? (
              <a className="studio-menu-link" href={playHref}>
                <Play aria-hidden="true" className="ds-icon" />
                Play
              </a>
            ) : null}
            {onShowKeys ? (
              <button
                type="button"
                className="studio-menu-link"
                onClick={() => {
                  close();
                  onShowKeys();
                }}
              >
                <Keyboard aria-hidden="true" className="ds-icon" />
                Keys
                <Keys keys={["?"]} />
              </button>
            ) : null}
          </nav>
          {outward ? (
            <div className="studio-menu-links" role="group" aria-label="Out of the studio">
              {(
                [
                  { id: "export", label: "Export image…", icon: ImageDown },
                  { id: "zen", label: outward.modes.zen ? "Show the panels" : "Hide the panels", icon: Maximize },
                  { id: "view", label: outward.modes.viewing ? "Edit again" : "View only", icon: outward.modes.viewing ? Pencil : Eye },
                ] as const
              ).map((each) => {
                const Icon = each.icon;
                return (
                  <button
                    key={each.id}
                    type="button"
                    className="studio-menu-link"
                    onClick={() => {
                      close();
                      outward.onOutward(each.id);
                    }}
                  >
                    <Icon aria-hidden="true" className="ds-icon" />
                    {each.label}
                    <Keys keys={OUTWARD_KEYS[each.id]} />
                  </button>
                );
              })}
            </div>
          ) : null}
          {theme ? <ChoiceGroup<StudioTheme> label="Theme" value={theme.value} options={THEMES} onChange={theme.onChange} /> : null}
          {background ? (
            <ColorChoice label="Canvas background" value={hex ? null : background.value} options={QUICK_CANVAS} more={CANVAS_COLORS} custom={hex} onChange={background.onChange} />
          ) : null}
        </>
      )}
    </PopoverButton>
  );
}
