// Run in the page by `lonely-chart explore --capture` (decision record 48): the size of the
// whole page and, for each element with a `data-test` name in the order of the page, its name,
// whether a click acts on it, and its box in the page's own pixels. Nothing of the page's
// text is read.
(() => {
  const root = document.scrollingElement || document.documentElement;
  const width = Math.max(root.scrollWidth, document.documentElement.clientWidth);
  const height = Math.max(root.scrollHeight, document.documentElement.clientHeight);
  const elements = [...document.querySelectorAll("[data-test]")].map((element) => {
    const box = element.getBoundingClientRect();
    const tag = element.localName;
    const type = (element.getAttribute("type") || "").toLowerCase();
    const actionable =
      tag === "button" ||
      (tag === "input" && (type === "submit" || type === "button")) ||
      (tag === "a" && element.hasAttribute("href"));
    return {
      name: element.getAttribute("data-test"),
      actionable,
      x: box.left + window.scrollX,
      y: box.top + window.scrollY,
      width: box.width,
      height: box.height,
    };
  });
  return { width, height, elements };
})()
