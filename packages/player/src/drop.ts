// Opening a plan by dropping its file on the page: an addition to **Open a plan**, which stays
// the way to open one with the keyboard.

/** What the page hears from a drag of files over it. */
export interface DropHandlers {
  /** True while a drag that carries files is over the page, false when it leaves or drops. */
  over(active: boolean): void;
  /** The files dropped, in the order the system gives them. */
  drop(files: readonly File[]): void;
}

/** Whether a drag carries files, so that the page offers to take it; text or a link does not. */
export function carriesFiles(transfer: DataTransfer | null): boolean {
  return transfer !== null && Array.from(transfer.types).includes("Files");
}

/**
 * The plan among dropped files, or the sentence that says why there is none. One file is
 * expected, named like the plans that `lonely-chart build` writes.
 *
 * @example
 * choosePlan([new File(["{}"], "osi.plan.json")]); // { file: File }
 * choosePlan([]); // { problem: "Nothing was dropped: drop the file of a plan." }
 */
export function choosePlan(files: readonly File[]): { file: File } | { problem: string } {
  const [first] = files;
  if (!first) return { problem: "Nothing was dropped: drop the file of a plan." };
  if (files.length > 1) {
    return { problem: `Drop one plan at a time: ${files.length} files were dropped.` };
  }
  if (!first.name.toLowerCase().endsWith(".json")) {
    return {
      problem: `The file ${first.name} is not a plan. A plan is the file that lonely-chart build writes, named <name>.plan.json.`,
    };
  }
  return { file: first };
}

/**
 * Take files dropped anywhere on `target`. A drag of files is accepted, so the browser does
 * not open the file in place of the page; any other drag keeps the browser's behavior.
 *
 * @returns a function that stops listening.
 */
export function acceptDrops(target: Document | HTMLElement, handlers: DropHandlers): () => void {
  // dragenter and dragleave fire for every element crossed: count them, so that moving over
  // the page's own elements does not hide the invitation.
  let depth = 0;
  const enter = (event: Event) => {
    if (!carriesFiles((event as DragEvent).dataTransfer)) return;
    event.preventDefault();
    depth += 1;
    if (depth === 1) handlers.over(true);
  };
  const over = (event: Event) => {
    const transfer = (event as DragEvent).dataTransfer;
    if (!carriesFiles(transfer)) return;
    event.preventDefault();
    if (transfer) transfer.dropEffect = "copy";
  };
  const leave = (event: Event) => {
    if (!carriesFiles((event as DragEvent).dataTransfer)) return;
    depth = Math.max(0, depth - 1);
    if (depth === 0) handlers.over(false);
  };
  const drop = (event: Event) => {
    const transfer = (event as DragEvent).dataTransfer;
    if (!carriesFiles(transfer)) return;
    event.preventDefault();
    depth = 0;
    handlers.over(false);
    handlers.drop(Array.from(transfer?.files ?? []));
  };
  const pairs: Array<[string, (event: Event) => void]> = [
    ["dragenter", enter],
    ["dragover", over],
    ["dragleave", leave],
    ["drop", drop],
  ];
  for (const [type, listener] of pairs) target.addEventListener(type, listener);
  return () => {
    for (const [type, listener] of pairs) target.removeEventListener(type, listener);
  };
}
