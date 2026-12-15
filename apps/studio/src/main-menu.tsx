// The main menu: the button at the top left of the canvas that opens what concerns the whole
// document and the studio, as the menu of Excalidraw does (the brief of 2026-12-13, wave 1).
// It holds only what works: the way home, Play, the keys of the studio, the theme of the
// studio, and the background of the view on screen, which is written into the document.
import { ChoiceGroup, type ChoiceOption, ColorChoice, Keys, PopoverButton } from "@lonely-chart/design-system";
import { FolderOpen, Keyboard, Menu, Monitor, Moon, Play, Sun } from "lucide-react";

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

/** The backgrounds of a canvas the menu offers: the theme's own, then the pale colors of the theme. */
export const BACKGROUNDS: readonly ChoiceOption[] = [
  { value: "default", label: "Default background", swatch: "var(--lc-color-canvas)" },
  { value: "pale-gray", label: "Pale gray", swatch: "var(--lc-color-pale-gray)" },
  { value: "pale-yellow", label: "Pale yellow", swatch: "var(--lc-color-pale-yellow)" },
  { value: "pale-blue", label: "Pale blue", swatch: "var(--lc-color-pale-blue)" },
  { value: "pale-teal", label: "Pale bluish green", swatch: "var(--lc-color-pale-teal)" },
  { value: "pale-orange", label: "Pale orange", swatch: "var(--lc-color-pale-orange)" },
  { value: "pale-vermilion", label: "Pale vermilion", swatch: "var(--lc-color-pale-vermilion)" },
  { value: "pale-purple", label: "Pale reddish purple", swatch: "var(--lc-color-pale-purple)" },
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
}

/**
 * The main menu of the studio.
 *
 * @example
 * <MainMenu listHref="/studio/" playHref="/play/osi.lcl.xml" theme={{ value: "system", onChange }} />
 */
export function MainMenu({ listHref, playHref, theme, background, onShowKeys }: MainMenuProps) {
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
          {theme ? <ChoiceGroup<StudioTheme> label="Theme" value={theme.value} options={THEMES} onChange={theme.onChange} /> : null}
          {background ? (
            <ColorChoice label="Canvas background" value={hex ? null : background.value} options={BACKGROUNDS.slice(0, 5)} more={BACKGROUNDS} custom={hex} onChange={background.onChange} />
          ) : null}
        </>
      )}
    </PopoverButton>
  );
}
