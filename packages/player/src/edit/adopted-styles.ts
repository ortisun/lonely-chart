// CodeMirror writes its own style rules through `StyleModule.mount` of style-mod, which puts
// them in a `<style>` element when the root is a document. The policy of the studio, `style-src
// 'self'`, refuses such an element (design 10, decision 8). A style sheet built from script
// and adopted by the document is not inline markup, and the policy lets it apply, so this
// module makes `StyleModule.mount` keep the same rules, in the same order, in such a sheet.
// Importing it once is enough; `code.ts` does. It is the studio's module of the same name
// (`apps/studio/src/adopted-styles.ts`), carried here because the player may not import the
// studio (decision record 16); the offline file's policy, a style sheet by its hash, refuses
// the `<style>` element for the same reason.
import { StyleModule } from "style-mod";

interface Mounted {
  readonly sheet: CSSStyleSheet;
  readonly modules: StyleModule[];
}

const mounted = new WeakMap<object, Mounted>();

/**
 * Put `modules` in the adopted style sheet of `root`, in the order style-mod keeps: a module
 * already there stays, unless it comes before one it should follow, and a new one takes its
 * place in the order given.
 *
 * @example
 * mountAdopted(document, [theme]); // document.adoptedStyleSheets now holds theme's rules
 */
export function mountAdopted(root: Document | ShadowRoot, modules: StyleModule | readonly StyleModule[]): void {
  const list = Array.isArray(modules) ? modules : [modules as StyleModule];
  let entry = mounted.get(root);
  if (!entry) {
    const view = (root instanceof Document ? root : root.ownerDocument).defaultView ?? globalThis;
    entry = { sheet: new view.CSSStyleSheet(), modules: [] };
    mounted.set(root, entry);
  }
  // The order of style-mod's own `mount`: `at` is where the next module of the list belongs.
  let changed = false;
  let at = 0;
  for (const module of list) {
    let index = entry.modules.indexOf(module);
    if (index > -1 && index < at) {
      entry.modules.splice(index, 1);
      changed = true;
      at -= 1;
      index = -1;
    }
    if (index === -1) {
      entry.modules.splice(at, 0, module);
      changed = true;
      at += 1;
    } else at = index + 1;
  }
  if (changed) entry.sheet.replaceSync(entry.modules.map((module) => module.getRules()).join("\n"));
  if (!root.adoptedStyleSheets.includes(entry.sheet)) root.adoptedStyleSheets = [...root.adoptedStyleSheets, entry.sheet];
}

StyleModule.mount = (root, modules) => mountAdopted(root as Document | ShadowRoot, modules);
