// Export image (design 13, decision 1): a dialog that shows the picture it makes, what it
// shows, its background and the scale of a PNG, and saves it as PNG or SVG or copies the PNG,
// as the export of Excalidraw and of draw.io offer. The picture is drawn by the renderer's own
// export, the one the player uses for a frame, so the studio and the player make the same file.
import { Button, ChoiceGroup, type ChoiceOption, DialogBody, ModalDialog } from "@lonely-chart/design-system";
import { type Theme, exportSvg, pngOf, svgFile } from "@lonely-chart/renderer-svg";
import type { Frame } from "@lonely-chart/visual-runtime";
import { type Ref, useLayoutEffect, useRef, useState } from "react";

import { EXPORT_SCALES, type ExportScale, type ExportScope, pictureDescription, pictureFrame, pictureName, pixelsOf } from "./exporting.ts";

/** The title of the dialog, and the name of its commands. */
export const EXPORT_TITLE = "Export image";

/** What a picture's background is: the canvas's, or none, for a picture laid over another. */
export type ExportBackground = "canvas" | "none";

const SCOPES: readonly ChoiceOption<ExportScope>[] = [
  { value: "selection", label: "What is selected", text: "Selection" },
  { value: "scene", label: "The whole scene", text: "Scene" },
];

const BACKGROUNDS: readonly ChoiceOption<ExportBackground>[] = [
  { value: "canvas", label: "The background of the canvas", text: "Canvas" },
  { value: "none", label: "Transparent", text: "None" },
];

const SCALES: readonly ChoiceOption<`${ExportScale}`>[] = EXPORT_SCALES.map((scale) => ({ value: `${scale}` as const, label: `${scale} pixels a unit`, text: `${scale}×` }));

/** What the body of the dialog shows: the choices, the size of the PNG, and the status line. */
export interface ExportBodyProps {
  /** What the picture shows; null when nothing is selected, so only the whole scene can be. */
  readonly scope: ExportScope | null;
  readonly onScope: (scope: ExportScope) => void;
  readonly background: ExportBackground;
  readonly onBackground: (background: ExportBackground) => void;
  readonly scale: ExportScale;
  readonly onScale: (scale: ExportScale) => void;
  /** The size of the PNG at the scale chosen, in pixels; null when the picture shows nothing. */
  readonly pixels: { readonly width: number; readonly height: number } | null;
  /** What the last press made, or why it made nothing; "" before the first. */
  readonly said: string;
  /** Where the picture is drawn: the dialog puts the SVG there, the showroom its scene. */
  readonly preview: Ref<HTMLDivElement> | null;
}

/**
 * The body of Export image, apart from its dialog, so the showroom draws it open.
 *
 * @example
 * <ExportBody scope="selection" onScope={setScope} background="canvas" onBackground={setBackground} scale={2} onScale={setScale} pixels={{ width: 960, height: 400 }} said="" preview={ref} />
 */
export function ExportBody({ scope, onScope, background, onBackground, scale, onScale, pixels, said, preview }: ExportBodyProps) {
  return (
    <div className="studio-export">
      <div ref={preview ?? undefined} className={background === "none" ? "studio-export-preview studio-export-clear" : "studio-export-preview"} role="img" aria-label={pixels ? "The picture" : "Nothing to draw"} />
      <div className="studio-export-choices">
        {scope ? <ChoiceGroup<ExportScope> label="Shows" value={scope} options={SCOPES} onChange={onScope} /> : <p className="studio-muted">Shows the whole scene: nothing is selected.</p>}
        <ChoiceGroup<ExportBackground> label="Background" value={background} options={BACKGROUNDS} onChange={onBackground} />
        <ChoiceGroup<`${ExportScale}`> label="Scale of the PNG" value={`${scale}`} options={SCALES} onChange={(value) => onScale(Number(value) as ExportScale)} />
        <p className="studio-muted">{pixels ? `PNG of ${pixels.width.toLocaleString("en-US")} by ${pixels.height.toLocaleString("en-US")} pixels.` : "Nothing of the scene is shown at this moment."}</p>
      </div>
      <p className="studio-export-said" role="status">
        {said}
      </p>
    </div>
  );
}

/** What the dialog needs from the studio. */
export interface ExportDialogProps {
  readonly isOpen: boolean;
  readonly onOpenChange: (open: boolean) => void;
  /** The frame the canvas draws, every node of the moment; null while no scene is on screen. */
  readonly frame: Frame | null;
  /** The keys a picture of the selection shows ({@link pictureKeys}); null when nothing is selected. */
  readonly keys: ReadonlySet<string> | null;
  /** What the panel of the layers hides, which a picture leaves out as the canvas does. */
  readonly hidden: ReadonlySet<string>;
  /** The theme the canvas draws in, which the picture takes. */
  readonly theme: Theme | null;
  /** The document's title and the scene's, for the file's name and the picture's title. */
  readonly title: string;
  readonly scene: string;
  /** Whether the browser lets the page write a picture to the clipboard; Copy PNG is offered only then. */
  readonly canCopy: boolean;
  /** Save a file the browser downloads. */
  readonly onSave: (file: Blob, name: string) => void;
  /** Write a PNG to the clipboard; rejects when the browser refuses. */
  readonly onCopy: (png: Promise<Blob>) => Promise<void>;
}

/**
 * Export image: the picture of what is selected or of the whole scene, saved as PNG or SVG or
 * copied as PNG.
 *
 * @example
 * <ExportDialog isOpen frame={frame} keys={new Set(["transport"])} hidden={new Set()} theme={theme} title="OSI Model" scene="Transport" canCopy onSave={save} onCopy={copy} onOpenChange={setOpen} />
 */
export function ExportDialog({ isOpen, onOpenChange, frame, keys, hidden, theme, title, scene, canCopy, onSave, onCopy }: ExportDialogProps) {
  const [chosen, setChosen] = useState<ExportScope>("selection");
  const [background, setBackground] = useState<ExportBackground>("canvas");
  const [scale, setScale] = useState<ExportScale>(2);
  const [said, setSaid] = useState("");
  const preview = useRef<HTMLDivElement>(null);
  const scope: ExportScope = keys && keys.size > 0 ? chosen : "scene";
  const picture = frame ? pictureFrame(frame, scope === "selection" ? keys : null, hidden) : null;
  const words = { title: `${title}: ${scene}`, description: picture ? pictureDescription(picture) : "" };
  // A fresh SVG each time, as the player makes one for each export: the preview's is in the page.
  const drawn = (): SVGSVGElement | null => {
    if (!picture || !theme) return null;
    const svg = exportSvg(picture, theme, words);
    if (background === "none") svg.querySelector(":scope > rect")?.remove();
    return svg;
  };
  useLayoutEffect(() => {
    if (!isOpen) return;
    const host = preview.current;
    if (!host) return;
    const svg = drawn();
    host.replaceChildren(...(svg ? [svg] : []));
  });
  const name = (format: "png" | "svg") => pictureName({ title, scene, scope, format, scale });
  const png = async () => {
    const svg = drawn();
    if (!svg) throw new Error("Nothing of the scene is shown at this moment.");
    return pngOf(svg, scale);
  };
  // What was said is about the picture before the choice, so a choice takes it away.
  const choose =
    <Value,>(set: (value: Value) => void) =>
    (value: Value) => {
      setSaid("");
      set(value);
    };
  const fail = (made: string, error: unknown) => setSaid(`${made} was not made. ${error instanceof Error ? error.message : String(error)}`);
  const savePng = async () => {
    const file = name("png");
    try {
      onSave(await png(), file);
      setSaid(`Made ${file}. Your browser saves it.`);
    } catch (error) {
      fail(file, error);
    }
  };
  const saveSvg = () => {
    const svg = drawn();
    const file = name("svg");
    if (!svg) return setSaid("Nothing of the scene is shown at this moment.");
    onSave(new Blob([svgFile(svg)], { type: "image/svg+xml" }), file);
    setSaid(`Made ${file}. Your browser saves it.`);
  };
  const copy = async () => {
    try {
      await onCopy(png());
      setSaid("Copied the PNG. Paste it where you want it.");
    } catch (error) {
      fail("The PNG", error);
    }
  };
  return (
    <ModalDialog
      isOpen={isOpen}
      onOpenChange={(open) => {
        if (!open) setSaid("");
        onOpenChange(open);
      }}
      title={EXPORT_TITLE}
      actions={<ExportActions canCopy={canCopy} disabled={picture === null} onCopy={() => void copy()} onSvg={saveSvg} onPng={() => void savePng()} onClose={() => onOpenChange(false)} />}
    >
      <ExportBody scope={keys && keys.size > 0 ? chosen : null} onScope={choose(setChosen)} background={background} onBackground={choose(setBackground)} scale={scale} onScale={choose(setScale)} pixels={picture ? pixelsOf(picture, scale) : null} said={said} preview={preview} />
    </ModalDialog>
  );
}

const NOTHING = () => {};

/** The buttons of the dialog: Close, Copy PNG where the browser allows it, SVG and PNG. */
export function ExportActions({ canCopy, disabled, onCopy = NOTHING, onSvg = NOTHING, onPng = NOTHING, onClose = NOTHING }: { readonly canCopy: boolean; readonly disabled: boolean; readonly onCopy?: () => void; readonly onSvg?: () => void; readonly onPng?: () => void; readonly onClose?: () => void }) {
  return (
    <>
      <Button variant="secondary" onPress={onClose}>
        Close
      </Button>
      {canCopy ? (
        <Button variant="secondary" isDisabled={disabled} onPress={onCopy}>
          Copy PNG
        </Button>
      ) : null}
      <Button variant="secondary" isDisabled={disabled} onPress={onSvg}>
        Save SVG
      </Button>
      <Button variant="primary" isDisabled={disabled} onPress={onPng}>
        Save PNG
      </Button>
    </>
  );
}

/**
 * Save `blob` as the file `name`, by a link the browser follows to download it, as the
 * player's exports are saved.
 *
 * @example
 * saveFile(document, new Blob([svgFile(svg)], { type: "image/svg+xml" }), "osi-model-transport.svg");
 */
export function saveFile(document: Document, blob: Blob, name: string): void {
  const address = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = address;
  link.download = name;
  link.hidden = true;
  document.body.append(link);
  link.click();
  link.remove();
  // The browser has read the address when the click returns; it is freed a moment later so a
  // slow browser still finds it.
  setTimeout(() => URL.revokeObjectURL(address), 10_000);
}

/** The dialog drawn open, for the showroom, whose preview it draws itself. */
export function ExportShown({ pixels }: { readonly pixels: { readonly width: number; readonly height: number } | null }) {
  return (
    <div className="ds-overlay">
      <div className="ds-modal">
        <DialogBody title={EXPORT_TITLE} actions={<ExportActions canCopy disabled={pixels === null} />}>
          <ExportBody scope="selection" onScope={() => {}} background="canvas" onBackground={() => {}} scale={2} onScale={() => {}} pixels={pixels} said="" preview={null} />
        </DialogBody>
      </div>
    </div>
  );
}
