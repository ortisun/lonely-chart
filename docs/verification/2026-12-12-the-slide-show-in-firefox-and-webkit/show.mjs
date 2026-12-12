// Drives the slide show of the offline file of the OSI Model in one browser of Playwright, and
// writes every check, with what the page answered, to <shots>/<browser>.json, with a picture of
// each state. Playwright is not a dependency of the repository: run it from a folder outside
// the repository where `npm install playwright` and `npx playwright install firefox webkit` ran.
//
//   node show.mjs <chromium|firefox|webkit> <document.html> <shots> [headed]
//
// `chromium` drives the Google Chrome installed on the machine, as a control.
import { chromium, firefox, webkit } from "playwright";
import { mkdirSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { pathToFileURL } from "node:url";

const [, , name, file, shots, headed] = process.argv;
const types = { chromium, firefox, webkit };
mkdirSync(shots, { recursive: true });
const launchOptions = { headless: headed !== "headed" };
if (name === "chromium") launchOptions.channel = "chrome";
const browser = await types[name].launch(launchOptions);
const version = browser.version();
const checks = [];
const check = (what, got, ok, note = "") => {
  checks.push({ what, got, ok, note });
  console.error(`${ok ? "PASS" : "FAIL"}  ${what}: ${JSON.stringify(got)} ${note}`);
};
// The canvas is the largest 16 by 9 box the window holds, centered: bands above and below, or at the sides.
const fits = (s) => {
  const scale = Math.min(s.window.width / 16, s.window.height / 9);
  const w = 16 * scale, h = 9 * scale;
  return Math.abs(s.svg.width - w) <= 1 && Math.abs(s.svg.height - h) <= 1 && Math.abs(s.svg.left * 2 + s.svg.width - s.window.width) <= 1 && Math.abs(s.svg.top * 2 + s.svg.height - s.window.height) <= 1;
};
const SCREEN = process.env.SCREEN ? process.env.SCREEN.split("x").map(Number) : null;
const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

async function open(url) {
  const context = await browser.newContext({ viewport: { width: 1280, height: 800 }, ...(SCREEN ? { screen: { width: SCREEN[0], height: SCREEN[1] } } : {}) });
  const page = await context.newPage();
  const errors = [];
  page.on("pageerror", (error) => errors.push(String(error)));
  await page.goto(url);
  return { context, page, errors };
}

const STATE = `(() => {
  const p = window.lonelyChart.presentation;
  const svg = document.querySelector(".lc-stage svg").getBoundingClientRect();
  const bar = document.querySelector(".lc-show-bar");
  const curtain = document.querySelector(".lc-show-curtain");
  return {
    presentation: p,
    fullscreenElement: document.fullscreenElement ? (document.fullscreenElement.id || document.fullscreenElement.tagName) : null,
    webkitFullscreenElement: document.webkitFullscreenElement ? (document.webkitFullscreenElement.id || document.webkitFullscreenElement.tagName) : null,
    fullscreenEnabled: document.fullscreenEnabled,
    header: getComputedStyle(document.querySelector(".lc-header")).display,
    stage: getComputedStyle(document.querySelector(".lc-stage")).backgroundColor,
    svg: { width: svg.width, height: svg.height, left: svg.left, top: svg.top },
    window: { width: innerWidth, height: innerHeight, screenW: screen.width, screenH: screen.height },
    live: [...document.querySelectorAll("p.lc-visually-hidden[aria-live]")].map((e) => e.textContent).filter(Boolean).join(" | "),
    barOpacity: bar ? getComputedStyle(bar).opacity : null,
    curtainColor: curtain && !curtain.hidden ? getComputedStyle(curtain).backgroundColor : null,
    curtainText: curtain && !curtain.hidden ? curtain.textContent : null,
    typed: (() => { const t = document.querySelector(".lc-show-typed"); return t && !t.hidden ? t.textContent : null; })(),
    focus: document.activeElement ? (document.activeElement.textContent?.slice(0, 20) || document.activeElement.className || document.activeElement.tagName) : null,
    cursor: getComputedStyle(document.getElementById("app")).cursor,
    location: location.href,
  };
})()`;

// 1. The show in the page itself: full screen.
{
  const { context, page, errors } = await open(`${pathToFileURL(file).href}?theme=light`);
  await page.waitForFunction("window.lonelyChart !== undefined");
  await wait(300);
  const state = () => page.evaluate(STATE);
  const key = async (k, pause = 150) => {
    await page.keyboard.press(k);
    await wait(pause);
  };
  const scene = async () => (await state()).presentation?.counter;

  await key("F5", 50);
  let screenMode = null;
  for (let i = 0; i < 50; i++) {
    const s = await state();
    screenMode = s.presentation?.screen ?? null;
    if (screenMode === "fullscreen") break;
    await wait(100);
  }
  let s = await state();
  check("F5 starts a show", s.presentation !== null, s.presentation !== null);
  check("screen after F5", s.presentation?.screen, s.presentation?.screen === "fullscreen", `fullscreenElement=${s.fullscreenElement} webkitFullscreenElement=${s.webkitFullscreenElement} enabled=${s.fullscreenEnabled}`);
  check("page not reloaded by F5", s.location, !s.location.includes("reload"));
  check("live region on start", s.live, s.live.startsWith("Presenting "));
  check("header hidden", s.header, s.header === "none");
  check("stage black", s.stage, s.stage === "rgb(0, 0, 0)");
  check("window", s.window, true);
  const letterbox = fits(s);
  check("letterbox (canvas as wide as the window, 16:9, centered)", s.svg, letterbox, `bands top ${s.svg.top} px, left ${s.svg.left} px`);
  await wait(400);
  s = await state();
  check("toolbar shown at start", s.barOpacity, s.barOpacity === "1");
  await page.screenshot({ path: join(shots, `${name}-1-start.png`) });

  // The toolbar hides 3 seconds after the start, without a move.
  await wait(3500);
  s = await state();
  check("toolbar hidden 3 s after start", s.barOpacity, s.barOpacity === "0", `cursor=${s.cursor}`);
  await page.mouse.move(640, 300);
  await wait(400);
  s = await state();
  check("toolbar shown on pointer move", s.barOpacity, s.barOpacity === "1" && s.presentation.awake);
  await page.screenshot({ path: join(shots, `${name}-2-toolbar.png`) });
  await wait(3300);
  s = await state();
  check("toolbar hidden 3 s after the move", s.barOpacity, s.barOpacity === "0" && !s.presentation.awake, `cursor=${s.cursor}`);

  // Next completes the playing scene, then goes on.
  await key("ArrowRight", 300); // completes or plays scene 1
  s = await state();
  if (s.presentation.counter === "Scene 1 of 6") {
    await key("ArrowRight", 300);
    s = await state();
  }
  check("Right goes to scene 2", [s.presentation.counter, s.live], s.presentation.counter === "Scene 2 of 6" && s.live === "Scene 2 of 6: Two hosts.");
  await key("3", 150);
  s = await state();
  check("3 shows the typed box", s.typed, s.typed === "Go to scene 3: press Enter");
  await key("Enter", 300);
  s = await state();
  check("3 then Enter goes to scene 3", [s.presentation.counter, s.live], s.presentation.counter === "Scene 3 of 6" && s.live === "Scene 3 of 6: Down the sender.");
  await key("9");
  await key("Enter");
  s = await state();
  check("9 then Enter says there is none", [s.presentation.counter, s.live], s.presentation.counter === "Scene 3 of 6" && s.live === "There is no scene 9: this story has 6 scenes.");
  // Every key of Next and Previous. Each Next press at the end of a scene goes on; first complete.
  const nextKeys = ["ArrowRight", "ArrowDown", "PageDown", " ", "Enter", "n", "N"];
  const prevKeys = ["ArrowLeft", "ArrowUp", "PageUp", "Backspace", "p", "P"];
  for (const k of nextKeys) {
    await key("Home", 200); // scene 1, playing
    await key("End", 100);
    // At the last scene playing; complete it with this key: completes means the time jumps to its end.
    await key("Home", 200);
    const before = await scene();
    await key(k, 200); // completes scene 1
    await key(k, 300); // goes to scene 2
    const after = await scene();
    s = await state();
    check(`Next key ${JSON.stringify(k)}`, [before, after], before === "Scene 1 of 6" && after === "Scene 2 of 6" && s.location.startsWith("file:"));
  }
  for (const k of prevKeys) {
    await key("End", 200);
    const before = await scene();
    await key(k, 300);
    const after = await scene();
    s = await state();
    check(`Previous key ${JSON.stringify(k)}`, [before, after], before === "Scene 6 of 6" && after === "Scene 5 of 6" && s.location.startsWith("file:"));
  }
  await key("Home", 200);
  check("Home", await scene(), (await scene()) === "Scene 1 of 6");
  await key("End", 200);
  check("End", await scene(), (await scene()) === "Scene 6 of 6");
  await key("3");
  await key("Enter", 300);
  // Black and white screens.
  for (const [k, color, rgb] of [["b", "black", "rgb(0, 0, 0)"], ["B", "black", "rgb(0, 0, 0)"], [".", "black", "rgb(0, 0, 0)"], ["w", "white", "rgb(255, 255, 255)"], ["W", "white", "rgb(255, 255, 255)"], [",", "white", "rgb(255, 255, 255)"]]) {
    await key(k);
    s = await state();
    const ok = s.presentation.curtain === color && s.curtainColor === rgb;
    if (k === "B") await page.screenshot({ path: join(shots, `${name}-3-black.png`) });
    if (k === "W") await page.screenshot({ path: join(shots, `${name}-4-white.png`) });
    await key("ArrowRight", 200);
    const back = await state();
    check(`${JSON.stringify(k)} lowers a ${color} screen, Right lifts it without moving`, [s.presentation.curtain, s.curtainColor, back.presentation.curtain, back.presentation.counter], ok && back.presentation.curtain === null && back.presentation.counter === "Scene 3 of 6");
  }
  await key("b");
  await key("b");
  check("B again lifts the black screen", (await state()).presentation.curtain, (await state()).presentation.curtain === null);
  // The pointer.
  await key("a");
  check("A keeps the pointer shown", (await state()).presentation.pointer, (await state()).presentation.pointer === "shown");
  await key("a");
  check("A again lets it hide", (await state()).presentation.pointer, (await state()).presentation.pointer === "auto");
  await key("Control+h");
  s = await state();
  check("Ctrl+H hides the pointer", [s.presentation.pointer, s.cursor], s.presentation.pointer === "hidden" && s.cursor === "none");
  await key("Control+a");
  s = await state();
  check("Ctrl+A shows the pointer", [s.presentation.pointer, s.cursor], s.presentation.pointer === "shown" && s.cursor !== "none");
  await key("a"); // back to auto
  // The shortcuts.
  await key("F1", 200);
  s = await state();
  check("F1 opens the shortcuts, focus on Close", [s.presentation.help, s.focus], s.presentation.help === true && s.focus === "Close");
  await page.screenshot({ path: join(shots, `${name}-5-shortcuts.png`) });
  await key("Tab");
  check("Tab keeps the focus on Close", (await state()).focus, (await state()).focus === "Close");
  await key("ArrowRight");
  check("Right under the shortcuts moves nothing", (await scene()), (await scene()) === "Scene 3 of 6");
  await key("F1", 200);
  check("F1 closes the shortcuts", (await state()).presentation.help, (await state()).presentation.help === false);
  await key("?", 200);
  check("? opens the shortcuts", (await state()).presentation.help, (await state()).presentation.help === true);
  await key("?", 200);
  check("? closes the shortcuts", (await state()).presentation.help, (await state()).presentation.help === false);
  await key("F5");
  s = await state();
  check("F5 during a show does nothing", [s.presentation?.counter, s.location], s.presentation?.counter === "Scene 3 of 6");
  // The end of the show.
  await key("End", 300);
  await key("ArrowRight", 300); // completes the last scene
  await key("ArrowRight", 300); // the end
  s = await state();
  check("Next after the last scene shows the end", [s.presentation.curtain, s.curtainText, s.live], s.presentation.curtain === "end" && s.curtainText === "End of the show. Press Next or click to leave, Previous to go back, or Escape.");
  await page.screenshot({ path: join(shots, `${name}-6-end.png`) });
  await key("ArrowLeft", 300);
  s = await state();
  check("Previous at the end goes back to the last scene", [s.presentation.curtain, s.presentation.counter, s.live], s.presentation.curtain === null && s.presentation.counter === "Scene 6 of 6");
  await key("ArrowRight", 300);
  await key("ArrowRight", 600);
  s = await state();
  check("Next at the end leaves the show", [s.presentation, s.fullscreenElement, s.header, s.live], s.presentation === null && s.fullscreenElement === null && s.header === "flex");
  // Escape ends the show, in full screen.
  await key("F5", 50);
  for (let i = 0; i < 50 && (await state()).presentation?.screen !== "fullscreen"; i++) await wait(100);
  const again = await state();
  await key("Escape", 800);
  s = await state();
  check("Escape ends the show and full screen", [again.presentation?.screen, s.presentation, s.fullscreenElement, s.header, s.live], s.presentation === null && s.fullscreenElement === null && s.header === "flex");
  // Escape with the shortcuts open, in full screen.
  await key("F5", 50);
  for (let i = 0; i < 50 && (await state()).presentation?.screen !== "fullscreen"; i++) await wait(100);
  await key("F1", 200);
  await key("Escape", 800);
  s = await state();
  // Recorded, not judged: whether the browser itself leaves full screen on a synthetic Escape.
  check("Escape with the shortcuts open, in full screen (recorded)", [s.presentation, s.fullscreenElement], true);
  if (s.presentation) await key("Escape", 800);
  // A click on the stage advances.
  await key("F5", 50);
  for (let i = 0; i < 50 && (await state()).presentation?.screen !== "fullscreen"; i++) await wait(100);
  await page.mouse.click(640, 400);
  await wait(200);
  await page.mouse.click(640, 400);
  await wait(300);
  check("a click on the stage is Next", await scene(), (await scene()) === "Scene 2 of 6");
  // The browser leaving full screen ends the show.
  await page.evaluate("document.exitFullscreen ? document.exitFullscreen() : document.webkitExitFullscreen()").catch(() => undefined);
  await wait(800);
  s = await state();
  check("the browser leaving full screen ends the show", s.presentation, s.presentation === null);
  check("no error on the page", errors, errors.length === 0);
  await context.close();
}

// 2. The fallback: the file in a frame without allowfullscreen.
{
  const frameFile = join(dirname(file), "framed.html");
  writeFileSync(frameFile, `<!doctype html><title>framed</title><style>html,body{margin:0;height:100%}iframe{border:0;width:100%;height:100%}</style><iframe allow="fullscreen 'none'" src="document.html?theme=dark"></iframe>`);
  const { context, page, errors } = await open(pathToFileURL(frameFile).href);
  const frame = await (await page.waitForSelector("iframe")).contentFrame();
  await frame.waitForFunction("window.lonelyChart !== undefined");
  await wait(300);
  await frame.click(".lc-header h1, .lc-header", { position: { x: 5, y: 5 } }).catch(() => undefined);
  await page.keyboard.press("F5");
  await wait(500);
  let s = await frame.evaluate(STATE);
  check("fallback: F5 in a frame without allowfullscreen", [s.presentation?.screen, s.fullscreenEnabled, s.live], s.presentation?.screen === "window" && s.live.includes("in the whole window, since this browser has no full screen here"));
  const letterbox = fits(s);
  check("fallback: letterbox in the window", s.svg, letterbox, `bands ${s.svg.top}`);
  await page.screenshot({ path: join(shots, `${name}-7-window-dark.png`) });
  await page.keyboard.press("F1");
  await wait(200);
  await page.keyboard.press("Escape");
  await wait(200);
  s = await frame.evaluate(STATE);
  check("fallback: Escape closes the shortcuts only", [s.presentation?.help, s.presentation?.screen], s.presentation !== null && s.presentation.help === false);
  await page.keyboard.press("Escape");
  await wait(300);
  s = await frame.evaluate(STATE);
  check("fallback: Escape ends the show", [s.presentation, s.header], s.presentation === null && s.header === "flex");
  check("fallback: no error on the page", errors, errors.length === 0);
  await context.close();
}

await browser.close();
const passed = checks.filter((c) => c.ok).length;
writeFileSync(join(shots, `${name}${SCREEN ? "-screen" : ""}.json`), JSON.stringify({ browser: name, version, passed, total: checks.length, checks }, null, 2));
console.log(`${name} ${version}: ${passed} of ${checks.length} checks passed`);
