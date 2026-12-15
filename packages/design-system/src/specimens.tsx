// Every control of the design system in each of its states, as the showroom shows them in
// both themes (the owner's rule: the showroom follows every change). They are rendered to
// static markup in Node when the showroom is built, so the showroom page carries no React. A
// state that only a pointer or the keyboard brings, such as hovered or focused, is shown by
// the data attribute React Aria Components would set, the one the style sheet reads.
import { Ellipsis, Hand, Menu as MenuIcon, Minus, MoreHorizontal, MousePointer2, MoveUpRight, Redo2, Shapes, Square, Type, Undo2 } from "lucide-react";
import type { ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";

import { Banner } from "./banner.tsx";
import { Button } from "./button.tsx";
import { DialogBody } from "./dialog.tsx";
import { PaletteBody } from "./palette.tsx";
import { ChoiceField } from "./choice-field.tsx";
import { ChoiceGroup, ColorChoice, QuickChoice } from "./choice-group.tsx";
import { PopoverButton } from "./popover-button.tsx";
import { Field } from "./field.tsx";
import { IconButton } from "./icon-button.tsx";
import { MenuButton, MenuList } from "./menu.tsx";
import { ProblemCount } from "./problem-count.tsx";
import { SaveState } from "./save-state.tsx";
import { ValueSlider } from "./slider.tsx";
import { Splitter } from "./splitter.tsx";
import { ToolButton, ToolDivider, ToolGroup } from "./tool-button.tsx";
import { TooltipBody } from "./tooltip.tsx";

/** Data attributes set on the nth element of a class, to show a state a person brings. */
interface Forced {
  readonly className: string;
  readonly index?: number;
  readonly attributes: readonly string[];
}

/** One state of a control. */
interface State {
  readonly name: string;
  readonly element: ReactElement;
  readonly forced?: readonly Forced[];
}

/** A control of the design system, by the name it is exported under, with its states. */
interface Specimen {
  readonly component: string;
  readonly title: string;
  readonly description: string;
  readonly states: readonly State[];
}

/** A state rendered: its name and its markup. */
export interface RenderedState {
  readonly name: string;
  readonly html: string;
}

/** A control rendered in each of its states. */
export interface RenderedSpecimen {
  readonly component: string;
  readonly title: string;
  readonly description: string;
  readonly states: readonly RenderedState[];
}

const hovered = (className: string, index = 0): Forced => ({ className, index, attributes: ["data-hovered"] });
const pressed = (className: string): Forced => ({ className, attributes: ["data-hovered", "data-pressed"] });
const focused = (className: string, index = 0): Forced => ({ className, index, attributes: ["data-focused", "data-focus-visible"] });
const noop = () => {};

const SHAPES = ["rectangle", "ellipse", "diamond", "text", "line"].map((id) => ({ id, label: id }));

const LINES = [
  { value: "solid", label: "Solid", icon: Minus },
  { value: "dashed", label: "Dashed", icon: Ellipsis },
];

const SIZES = ["S", "M", "L", "XL"].map((word) => ({ value: word.toLowerCase(), label: `Font size ${word}`, text: word }));

const SWATCHES = [
  { value: "foreground", label: "Foreground", swatch: "var(--lc-color-text-default)" },
  { value: "vermilion", label: "Vermilion", swatch: "var(--lc-color-category-vermilion)" },
  { value: "teal", label: "Bluish green", swatch: "var(--lc-color-category-teal)" },
  { value: "blue", label: "Blue", swatch: "var(--lc-color-category-blue)" },
];

/** The five shades of blue, lightest first, as a picker offers them under the grid. */
const BLUES = ["faint", "pale", "soft", "", "deep"].map((shade) => ({
  value: shade ? `${shade}-blue` : "blue",
  label: shade ? `${shade.charAt(0).toUpperCase()}${shade.slice(1)} blue` : "Blue",
  swatch: shade ? `var(--lc-color-${shade}-blue)` : "var(--lc-color-category-blue)",
}));

const MENU = [
  { id: "add", label: "Add scene", keys: ["Mod", "Enter"] },
  { id: "duplicate", label: "Duplicate scene", keys: ["Mod", "D"] },
  { id: "delete", label: "Delete scene", isDisabled: true },
];

const buttonStates = (variant: "primary" | "secondary" | "quiet", word: string): State[] => [
  { name: "rest", element: <Button variant={variant}>{word}</Button> },
  { name: "hovered", element: <Button variant={variant}>{word}</Button>, forced: [hovered("ds-button")] },
  { name: "pressed", element: <Button variant={variant}>{word}</Button>, forced: [pressed("ds-button")] },
  { name: "focused", element: <Button variant={variant}>{word}</Button>, forced: [focused("ds-button")] },
  { name: "disabled", element: <Button variant={variant} isDisabled>{word}</Button> },
];

/** Every control with its states, in the order the showroom shows them. */
export const SPECIMENS: readonly Specimen[] = [
  { component: "Button", title: "Main button", description: "The main action of a region, in the one accent.", states: buttonStates("primary", "Play") },
  { component: "Button", title: "Button", description: "Any other action: a word with a border.", states: buttonStates("secondary", "Add scene") },
  { component: "Button", title: "Quiet button", description: "An action that steps back until the pointer is over it.", states: buttonStates("quiet", "Retry") },
  {
    component: "IconButton",
    title: "Icon button",
    description: "One icon, named by its label and shown in its tooltip with its key.",
    states: [
      { name: "rest", element: <IconButton label="Undo" icon={Undo2} keys={["Mod", "Z"]} /> },
      { name: "hovered", element: <IconButton label="Undo" icon={Undo2} />, forced: [hovered("ds-icon-button")] },
      { name: "pressed", element: <IconButton label="Undo" icon={Undo2} />, forced: [pressed("ds-icon-button")] },
      { name: "focused", element: <IconButton label="Undo" icon={Undo2} />, forced: [focused("ds-icon-button")] },
      { name: "disabled", element: <IconButton label="Redo" icon={Redo2} isDisabled /> },
    ],
  },
  {
    component: "ToolButton",
    title: "Tool",
    description: "A tool of the rail: the chosen one has the current background, the accent and a bar at its side.",
    states: [
      { name: "rest", element: <ToolButton label="Hand" icon={Hand} keys={["H"]} /> },
      { name: "hovered", element: <ToolButton label="Hand" icon={Hand} />, forced: [hovered("ds-tool")] },
      { name: "selected", element: <ToolButton label="Select" icon={MousePointer2} isSelected /> },
      { name: "focused", element: <ToolButton label="Select" icon={MousePointer2} isSelected />, forced: [focused("ds-tool")] },
      { name: "disabled", element: <ToolButton label="Box" icon={Square} isDisabled /> },
    ],
  },
  {
    component: "ChoiceGroup",
    title: "Choice group",
    description: "A row of a style panel, one option chosen at a time, each a picture, a short word or a swatch with its name in a tooltip; nothing is pressed when the things selected differ.",
    states: [
      { name: "a picture chosen", element: <ChoiceGroup label="Stroke style" value="dashed" onChange={noop} options={LINES} /> },
      { name: "a word chosen", element: <ChoiceGroup label="Font size" value="m" onChange={noop} options={SIZES} /> },
      { name: "the selection differs", element: <ChoiceGroup label="Font size" value={null} onChange={noop} options={SIZES} /> },
      { name: "focused", element: <ChoiceGroup label="Stroke style" value="solid" onChange={noop} options={LINES} />, forced: [focused("ds-option")] },
    ],
  },
  {
    component: "QuickChoice",
    title: "Quick choice",
    description: "The options used most in a row, and More, which opens every option; More shows the option chosen when the row does not have it, as the arrowheads of Excalidraw.",
    states: [
      { name: "a quick option chosen", element: <QuickChoice label="Stroke style" value="solid" onChange={noop} options={LINES} more={[...LINES, { value: "dotted", label: "Dotted", icon: MoreHorizontal }]} moreLabel="More stroke styles" moreIcon={MoreHorizontal} /> },
      { name: "an option of More chosen", element: <QuickChoice label="Stroke style" value="dotted" onChange={noop} options={LINES} more={[...LINES, { value: "dotted", label: "Dotted", icon: MoreHorizontal }]} moreLabel="More stroke styles" moreIcon={MoreHorizontal} /> },
    ],
  },
  {
    component: "PopoverButton",
    title: "Popover button",
    description: "A button of one icon that opens a panel of controls beside it, such as the main menu of the studio; Escape and a press outside close it.",
    states: [{ name: "closed", element: <PopoverButton label="Main menu" icon={MenuIcon}>{() => <p>The panel.</p>}</PopoverButton> }],
  },
  {
    component: "ColorChoice",
    title: "Color choice",
    description: "Quick swatches and the color chosen, which opens the colors the document uses, a grid of every color with a key each, the five shades of the hue chosen with the keys 1 to 5, and a field for a hex code, as the color picker of Excalidraw.",
    states: [
      { name: "a color of the theme", element: <ColorChoice label="Stroke" value="blue" onChange={noop} options={SWATCHES} more={SWATCHES} /> },
      { name: "a shade of a hue", element: <ColorChoice label="Stroke" value="deep-blue" onChange={noop} options={SWATCHES} more={[...SWATCHES.slice(0, 3), { option: SWATCHES[3] as (typeof SWATCHES)[number], shades: BLUES }]} used={["#1f6feb"]} /> },
      { name: "a color of its own", element: <ColorChoice label="Stroke" value="#1f6feb" custom="#1f6feb" onChange={noop} options={SWATCHES} more={SWATCHES} /> },
      { name: "no color", element: <ColorChoice label="Background" value="none" onChange={noop} options={[{ value: "none", label: "No background", swatch: "none" }, ...SWATCHES.slice(1)]} more={SWATCHES} /> },
    ],
  },
  {
    component: "ValueSlider",
    title: "Slider",
    description: "A labeled slider whose value follows the thumb and is taken at its release or at a key, so a drag is one change, as the opacity of Excalidraw's style panel.",
    states: [
      { name: "a value", element: <ValueSlider label="Opacity" value={40} min={0} max={100} step={10} onChange={noop} /> },
      { name: "values that differ", element: <ValueSlider label="Opacity" value={null} min={0} max={100} step={10} onChange={noop} /> },
    ],
  },
  {
    component: "ToolGroup",
    title: "Tools",
    description: "A row of tools over a canvas, one stop of Tab with the arrows between tools: the one in use has a bar under it.",
    states: [
      {
        name: "Selection in use",
        element: (
          <ToolGroup label="Tools">
            <ToolButton label="Selection" icon={MousePointer2} keys={["V"]} isSelected />
            <ToolButton label="Box" icon={Square} keys={["R"]} />
            <ToolButton label="Arrow" icon={MoveUpRight} keys={["A"]} />
            <ToolButton label="Text" icon={Type} keys={["T"]} />
            <ToolDivider />
            <ToolButton label="Assets" icon={Shapes} />
          </ToolGroup>
        ),
      },
      {
        name: "Text in use",
        element: (
          <ToolGroup label="Tools">
            <ToolButton label="Selection" icon={MousePointer2} keys={["V"]} />
            <ToolButton label="Box" icon={Square} keys={["R"]} />
            <ToolButton label="Arrow" icon={MoveUpRight} keys={["A"]} />
            <ToolButton label="Text" icon={Type} keys={["T"]} isSelected />
          </ToolGroup>
        ),
      },
    ],
  },
  {
    component: "Tip",
    title: "Tooltip",
    description: "The label of a control and its key, after a pause under the pointer or at once on focus.",
    states: [
      { name: "with a key", element: <div className="ds-tooltip" role="tooltip"><TooltipBody label="Undo" keys={["Mod", "Z"]} /></div> },
      { name: "label only", element: <div className="ds-tooltip" role="tooltip"><TooltipBody label="Resize the inspector" /></div> },
    ],
  },
  {
    component: "MenuButton",
    title: "Menu",
    description: "Commands with their keys; one that cannot apply is disabled.",
    states: [
      { name: "closed", element: <MenuButton label="Scene" items={MENU} /> },
      { name: "open", element: <div className="ds-popover"><MenuList label="Scene" items={MENU} /></div>, forced: [focused("ds-menu-item", 1)] },
    ],
  },
  {
    component: "ContextMenu",
    title: "Context menu",
    description: "A menu that opens at the pointer, as the right button opens one in draw.io: groups of commands apart by a line, each with its key.",
    states: [
      {
        name: "open",
        element: (
          <div className="ds-popover">
            <MenuList
              label="Transport"
              items={[
                { id: "cut", label: "Cut", keys: ["Mod", "X"] },
                { id: "copy", label: "Copy", keys: ["Mod", "C"] },
                { id: "delete", label: "Delete", keys: ["Delete"] },
                { id: "front", label: "Bring to front", keys: ["Mod", "Shift", "]"], divider: true },
                { id: "ungroup", label: "Ungroup", keys: ["Mod", "Shift", "G"], isDisabled: true },
              ]}
            />
          </div>
        ),
        forced: [focused("ds-menu-item", 0)],
      },
    ],
  },
  {
    component: "ModalDialog",
    title: "Dialog",
    description: "One question, its answer and its actions, over a veiled page.",
    states: [
      {
        name: "open",
        element: (
          <DialogBody title="Delete the scene?" actions={<><Button variant="quiet">Cancel</Button><Button variant="primary">Delete</Button></>}>
            The scene and its steps leave the story. Undo brings them back.
          </DialogBody>
        ),
      },
    ],
  },
  {
    component: "CommandPalette",
    title: "Command palette",
    description: "A field over the commands it finds, each with its group and its keys; the arrows mark one and Enter runs it. A command that cannot apply shows why, and cannot be run.",
    states: [
      {
        name: "words typed",
        element: (
          <PaletteBody
            query="zoom"
            onQueryChange={noop}
            onRun={noop}
            onClose={noop}
            items={[
              { id: "zoom-in", label: "Zoom in", group: "View", keys: ["+"] },
              { id: "zoom-out", label: "Zoom out", group: "View", keys: ["-"] },
              { id: "whole", label: "Zoom to the whole scene", group: "View", keys: ["Shift", "1"] },
            ]}
          />
        ),
      },
      {
        name: "a command that cannot apply",
        element: <PaletteBody query="group" onQueryChange={noop} onRun={noop} onClose={noop} items={[{ id: "group", label: "Group", group: "Arrange", keys: ["Mod", "G"], reason: "Select two things or more to group them." }]} />,
      },
      { name: "nothing found", element: <PaletteBody query="teleport" onQueryChange={noop} onRun={noop} onClose={noop} items={[]} /> },
    ],
  },
  {
    component: "Field",
    title: "Field",
    description: "A line of text with its label and its help; an error replaces the help, with an icon.",
    states: [
      { name: "rest", element: <Field label="Title" description="What a viewer reads as the scene's name." defaultValue="The control plane" /> },
      { name: "focused", element: <Field label="Title" defaultValue="The control plane" />, forced: [{ className: "ds-input", attributes: ["data-focused", "data-focus-visible"] }] },
      { name: "invalid", element: <Field label="Identifier" defaultValue="control plane" isInvalid errorMessage="An identifier has no space: write control-plane." /> },
      { name: "disabled", element: <Field label="Title" defaultValue="The control plane" isDisabled /> },
      { name: "empty", element: <Field label="Text" placeholder="Transport, the name" /> },
      { name: "several lines", element: <Field label="Description" lines={3} defaultValue={"Carries the segments between two hosts.\nIt numbers them so they arrive in order."} /> },
    ],
  },
  {
    component: "ChoiceField",
    title: "Choice field",
    description: "One word from a short list, such as the shape of a box; the list opens under the button.",
    states: [
      { name: "rest", element: <ChoiceField label="Shape" items={SHAPES} value="rectangle" onChange={noop} description="How the box is drawn." /> },
      { name: "not set", element: <ChoiceField label="Connector" items={[{ id: "straight", label: "straight" }, { id: "elbow", label: "elbow" }]} value={null} onChange={noop} /> },
      { name: "focused", element: <ChoiceField label="Shape" items={SHAPES} value="ellipse" onChange={noop} />, forced: [{ className: "ds-input", attributes: ["data-focused", "data-focus-visible"] }] },
      { name: "disabled", element: <ChoiceField label="Shape" items={SHAPES} value="rectangle" onChange={noop} isDisabled /> },
    ],
  },
  {
    component: "SaveState",
    title: "Save state",
    description: "Where the document stands against the file, by an icon and a word.",
    states: [
      { name: "saved", element: <SaveState status="saved" /> },
      { name: "saving", element: <SaveState status="saving" /> },
      { name: "not saved", element: <SaveState status="not-saved" onRetry={noop} /> },
    ],
  },
  {
    component: "ProblemCount",
    title: "Problems",
    description: "The errors and the warnings of the document, each by its icon and its number.",
    states: [
      { name: "none", element: <ProblemCount errors={0} warnings={0} /> },
      { name: "warnings", element: <ProblemCount errors={0} warnings={3} /> },
      { name: "errors", element: <ProblemCount errors={2} warnings={1} /> },
      { name: "hovered", element: <ProblemCount errors={2} warnings={1} />, forced: [hovered("ds-problems")] },
    ],
  },
  {
    component: "Splitter",
    title: "Splitter",
    description: "The divider between two regions: the arrows resize, Enter folds, a drag resizes.",
    states: [
      { name: "rest", element: <SplitterFrame /> },
      { name: "hovered", element: <SplitterFrame />, forced: [hovered("ds-splitter")] },
      { name: "focused", element: <SplitterFrame />, forced: [{ className: "ds-splitter", attributes: ["data-focus-visible"] }] },
    ],
  },
  {
    component: "Banner",
    title: "Banner",
    description: "What holds a region back, by an icon and a color; a danger is read at once.",
    states: [
      { name: "info", element: <Banner tone="info">The canvas shows the story as the text is now.</Banner> },
      { name: "warning", element: <Banner tone="warning" action={<Button variant="quiet">Go to line 12</Button>}>The text does not parse at line 12, so the canvas shows the last plan that compiled.</Banner> },
      { name: "danger", element: <Banner tone="danger" action={<Button variant="quiet">Retry</Button>}>The document could not be saved: the file changed on disk.</Banner> },
    ],
  },
];

/** Two panes with a splitter between them, as the specimen of a splitter. */
function SplitterFrame() {
  return (
    <div className="ds-specimen-split">
      <div className="ds-specimen-pane">Canvas</div>
      <Splitter label="Resize the inspector" orientation="vertical" pane="end" value={288} min={240} max={400} onChange={noop} />
      <div className="ds-specimen-pane">Inspector</div>
    </div>
  );
}

/**
 * Markup with data attributes added to the nth opening tag whose class holds a name.
 *
 * @example
 * force('<b class="ds-button">Play</b>', [{ className: "ds-button", attributes: ["data-hovered"] }]);
 * // '<b class="ds-button" data-hovered="true">Play</b>'
 *
 * @throws Error when no such element is in the markup.
 */
export function force(html: string, forced: readonly Forced[]): string {
  let result = html;
  for (const { className, index = 0, attributes } of forced) {
    const tags = [...result.matchAll(/<[a-z][^>]*\bclass="([^"]*)"[^>]*>/g)].filter((match) => (match[1] as string).split(" ").includes(className));
    const tag = tags[index];
    if (!tag || tag.index === undefined) throw new Error(`No element of the class \`${className}\` at ${index} to show a state on.`);
    const end = tag.index + tag[0].length - (tag[0].endsWith("/>") ? 2 : 1);
    const added = attributes.filter((name) => !tag[0].includes(` ${name}=`)).map((name) => ` ${name}="true"`).join("");
    result = result.slice(0, end) + added + result.slice(end);
  }
  return result;
}

/** Every specimen rendered to static markup, each state with the attributes it shows. */
export function renderSpecimens(): RenderedSpecimen[] {
  return SPECIMENS.map((specimen) => ({
    component: specimen.component,
    title: specimen.title,
    description: specimen.description,
    states: specimen.states.map((state) => ({ name: state.name, html: force(renderToStaticMarkup(state.element), state.forced ?? []) })),
  }));
}
