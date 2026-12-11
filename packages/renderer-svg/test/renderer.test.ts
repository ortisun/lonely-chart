// @vitest-environment jsdom
import { describe, expect, inject, test } from "vitest";

import type { Plan } from "@lonely-chart/contracts";
import { type Frame, type NodeFrame, PlanIndex, frameAt, pathTo } from "@lonely-chart/visual-runtime";

import darkTokens from "../../../libraries/themes/dark/tokens.json" with { type: "json" };
import tokens from "../../../libraries/themes/light/tokens.json" with { type: "json" };
import { CURSOR_GAP, SMALLEST_LABEL_PIXELS, createRenderer, themeFromTokens } from "../src/index.ts";

const theme = themeFromTokens(tokens);

function svg(): SVGSVGElement {
  const element = document.createElementNS("http://www.w3.org/2000/svg", "svg");
  document.body.append(element);
  return element;
}

function box(key: string, x: number, labels = ["Label"]): NodeFrame {
  return {
    key,
    shape: "rectangle",
    x,
    y: 100,
    width: 400,
    height: 100,
    points: [],
    rotate: 0,
    labels: labels.map((text) => ({ text, opacity: 1 })),
    opacity: 1,
    focus: false,
    fill: null,
    stroke: null,
    strokeWidth: null,
  };
}

function frame(nodes: NodeFrame[]): Frame {
  return { view: "v", camera: { x: 0, y: 0, width: 1920, height: 1080 }, background: null, nodes, marks: [] };
}

describe("the SVG renderer", () => {
  test("draws each node in one group moved by one transform, and keeps it from frame to frame", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.render(frame([box("a", 100), box("b", 600)]));
    const first = element.querySelector('[data-key="a"]');
    expect(first?.getAttribute("transform")).toBe("translate(100 100)");
    expect(first?.querySelector("rect")?.hasAttribute("x")).toBe(false);
    renderer.render(frame([box("a", 300), box("b", 600)]));
    const moved = element.querySelector('[data-key="a"]');
    // The same element, moved by its transform only.
    expect(moved).toBe(first);
    expect(moved?.getAttribute("transform")).toBe("translate(300 100)");
    expect(element.getAttribute("viewBox")).toBe("0 0 1920 1080");
  });

  test("draws the same frame again in another theme, keeping its elements", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const shown = frame([box("a", 100)]);
    renderer.render(shown);
    const group = element.querySelector('[data-key="a"]');
    expect(group?.querySelector("rect")?.getAttribute("fill")).toBe("#ffffff");
    renderer.setTheme(themeFromTokens(darkTokens));
    renderer.render(shown);
    expect(element.querySelector('[data-key="a"]')).toBe(group);
    expect(group?.querySelector("rect")?.getAttribute("fill")).toBe("#252a34");
    expect(group?.querySelector("rect")?.getAttribute("stroke")).toBe("#9aa3b3");
    expect(group?.querySelector("text")?.getAttribute("fill")).toBe("#e7e9ee");
    expect(element.querySelector("svg > rect")?.getAttribute("fill")).toBe("#15181e");
    expect(element.querySelector("marker path")?.getAttribute("fill")).toBe("#a7aebb");
  });

  test("rings the node of the keyboard cursor with a dashed line outside it, and follows it", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    const ring = () => element.querySelector<SVGRectElement>("[data-cursor]");
    renderer.render(frame([box("a", 100), box("b", 600)]));
    expect(ring()?.getAttribute("display")).toBe("none");
    renderer.setCursor("b");
    renderer.render(frame([box("a", 100), box("b", 600)]));
    expect(ring()?.hasAttribute("display")).toBe(false);
    expect([ring()?.getAttribute("x"), ring()?.getAttribute("y")]).toEqual([String(600 - CURSOR_GAP), String(100 - CURSOR_GAP)]);
    expect(ring()?.getAttribute("width")).toBe(String(400 + 2 * CURSOR_GAP));
    expect(ring()?.getAttribute("stroke")).toBe(theme.focus);
    expect(ring()?.getAttribute("stroke-dasharray")).toBe("10 6");
    // Drawn above every node, so no node hides it.
    expect(element.lastElementChild).toBe(ring());
    renderer.render(frame([box("a", 100), box("b", 700)]));
    expect(ring()?.getAttribute("x")).toBe(String(700 - CURSOR_GAP));
    renderer.render(frame([box("a", 100)]));
    expect(ring()?.getAttribute("display")).toBe("none");
    renderer.setCursor(null);
    renderer.render(frame([box("a", 100), box("b", 600)]));
    expect(ring()?.getAttribute("display")).toBe("none");
  });

  test("removes what the frame no longer has and keeps the order of the frame", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.render(frame([box("a", 0), box("b", 500), box("c", 1000)]));
    renderer.render(frame([box("c", 1000), box("a", 0)]));
    const keys = [...element.querySelectorAll("[data-key]")].map((g) => g.getAttribute("data-key"));
    expect(keys).toEqual(["c", "a"]);
  });

  test("does not draw a node outside the camera", () => {
    const renderer = createRenderer(svg(), theme);
    renderer.render(frame([box("in", 100), box("out", 5000)]));
    expect(renderer.drawn).toBe(1);
  });

  test("does not draw a label too small to read", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    // 1920 scene units on 1920 pixels: a label of 38 units is 38 pixels.
    renderer.setViewport(1920, 1080);
    renderer.render(frame([box("a", 100)]));
    expect(element.querySelectorAll("text")).toHaveLength(1);
    // On 100 pixels the same label would be 2 pixels high.
    renderer.setViewport(100, 56);
    renderer.render(frame([box("a", 100)]));
    expect(element.querySelectorAll("text")).toHaveLength(0);
    expect(38 * (100 / 1920)).toBeLessThan(SMALLEST_LABEL_PIXELS);
  });

  test("writes a title that looks like markup as text", () => {
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.render(frame([box("a", 100, ['<img src=x onerror="alert(1)">'])]));
    expect(element.querySelector("img")).toBeNull();
    expect(element.querySelector("text")?.textContent).toBe('<img src=x onerror="alert(1)">');
  });

  test("draws the last scene of the OSI model with its connectors and the focus of its spotlight", () => {
    const index = new PlanIndex(JSON.parse(inject("plans")["osi-model"] as string) as Plan);
    const path = pathTo(index.story("main"), "what-tcp-ip-implements") as string[];
    const element = svg();
    const renderer = createRenderer(element, theme);
    renderer.setViewport(1920, 1080);
    renderer.render(frameAt(index, { story: "main", path, timeMs: 5200 }));
    expect(element.querySelectorAll("polyline")).toHaveLength(7);
    const internet = element.querySelector('[data-key="internet"] rect');
    expect(internet?.getAttribute("stroke")).toBe(theme.focus);
    const texts = [...element.querySelectorAll("text")].map((t) => t.textContent);
    expect(texts).toContain("Internet: IP");
    expect(texts).toContain("covers");
  });
});
