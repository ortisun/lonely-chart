// The design system of the studio: its controls, in React with React Aria Components, each
// read from the tokens of `libraries/themes/` through the CSS variables of `tokens.css`.
// Import `@lonely-chart/design-system/styles.css` once with them. The player never imports
// this package (decision record 16).
export { Banner, type BannerProps, type BannerTone } from "./banner.tsx";
export { Button, type ButtonProps, type ButtonVariant } from "./button.tsx";
export { type ChoiceItem, ChoiceField, type ChoiceFieldProps } from "./choice-field.tsx";
export { ChoiceGroup, type ChoiceGroupProps, type ChoiceOption, COLOR_KEYS, ColorChoice, type ColorChoiceProps, type ColorFamily, familyHolding, isHexColor, QuickChoice, type QuickChoiceProps } from "./choice-group.tsx";
export { DialogBody, type DialogBodyProps, ModalDialog } from "./dialog.tsx";
export { Field, type FieldProps } from "./field.tsx";
export { IconButton, type IconButtonProps } from "./icon-button.tsx";
export { Keys, PlatformContext, type Platform, keyLabel } from "./keys.tsx";
export { ContextMenu, type ContextMenuProps, type MenuEntry, MenuButton, MenuList, type MenuListProps } from "./menu.tsx";
export { ProblemCount, type ProblemCountProps, problemsLabel } from "./problem-count.tsx";
export { SaveState, type SaveStateProps, type SaveStatus, saveWords } from "./save-state.tsx";
export { Splitter, type SplitterOrientation, type SplitterProps, sizeAfterKey } from "./splitter.tsx";
export { ToolButton, type ToolButtonProps, ToolDivider, ToolGroup, type ToolGroupProps } from "./tool-button.tsx";
export { Tip, type TipText, TooltipBody } from "./tooltip.tsx";
export { cssOfThemes, cssValue, declarations, variableOf } from "./tokens.ts";

/**
 * The id of the `<style>` element React Aria inserts for what can be pressed. A page whose
 * policy forbids inline styles names an element with this id in its head, such as
 * `<meta id="react-aria-pressable-style">`, and takes the rule from `styles.css`.
 */
export const PRESSABLE_STYLE_ID = "react-aria-pressable-style";
export { PopoverButton, type PopoverButtonProps } from "./popover-button.tsx";
export { CommandPalette, type CommandPaletteProps, PaletteBody, type PaletteItem } from "./palette.tsx";
export { ValueSlider, type ValueSliderProps } from "./slider.tsx";
