// @vitest-environment jsdom
// The images a page carries for the hooks of its plan (design 30, decision 18): the player
// takes the type of each picture from its first bytes, never from the address it was given.
import { describe, expect, test } from "vitest";

import { imageAddressOf, pageImages } from "../src/images.ts";

const PNG = "iVBORw0KGgoAAAANSUhEUg==";
const JPEG = "/9j/4AAQSkZJRgABAQ==";
const WEBP = "UklGRiQAAABXRUJQVlA4";

describe("the address of a picture", () => {
  test("keeps a PNG, a JPEG and a WebP picture, with the type its bytes say", () => {
    expect(imageAddressOf(`data:image/png;base64,${PNG}`)).toBe(`data:image/png;base64,${PNG}`);
    expect(imageAddressOf(`data:image/jpeg;base64,${JPEG}`)).toBe(`data:image/jpeg;base64,${JPEG}`);
    expect(imageAddressOf(`data:image/webp;base64,${WEBP}`)).toBe(`data:image/webp;base64,${WEBP}`);
  });

  test("takes the type from the bytes when the address names another", () => {
    expect(imageAddressOf(`data:image/svg+xml;base64,${PNG}`)).toBe(`data:image/png;base64,${PNG}`);
  });

  test("refuses an SVG, an address that is not base 64, and one of another place", () => {
    expect(imageAddressOf(`data:image/png;base64,${btoa("<svg xmlns='http://www.w3.org/2000/svg'/>")}`)).toBeUndefined();
    expect(imageAddressOf("data:image/png,<svg/>")).toBeUndefined();
    expect(imageAddressOf("https://example.com/shot.png")).toBeUndefined();
    expect(imageAddressOf(`data:image/png;base64,${PNG}"><script>`)).toBeUndefined();
  });
});

describe("the images of a page", () => {
  const page = (images: string, edit: string): Document => {
    document.body.innerHTML = `<script id="lc-images" type="application/json">${images}</script><script id="lc-edit" type="application/json">${edit}</script>`;
    return document;
  };

  test("reads the element lc-images of a page that only plays", () => {
    const images = pageImages(page(JSON.stringify({ "screens/form.png": `data:image/png;base64,${PNG}` }), "null"));
    expect([...images]).toEqual([["screens/form.png", `data:image/png;base64,${PNG}`]]);
  });

  test("reads the pictures among the texts of an editable file, and no other text", () => {
    const edit = { mode: "file", texts: { "flow.mmd": "flowchart TD", "screens/receipt.jpg": `data:image/jpeg;base64,${JPEG}` } };
    const images = pageImages(page("{}", JSON.stringify(edit)));
    expect([...images.keys()]).toEqual(["screens/receipt.jpg"]);
  });

  test("leaves out what is not a picture, and a page whose elements do not parse", () => {
    const images = pageImages(page(JSON.stringify({ "a.png": `data:image/png;base64,${btoa("GIF89a")}`, "b.png": 3 }), "{"));
    expect(images.size).toBe(0);
    document.body.innerHTML = "";
    expect(pageImages(document).size).toBe(0);
  });
});
