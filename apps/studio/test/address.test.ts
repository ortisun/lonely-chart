// The addresses of the studio: read from where `serve` serves it, and written as `serve` writes
// its links.
import { describe, expect, test } from "vitest";

import { documentAddress, encodePath, listAddress, playAddress, studioAddress } from "../src/address.ts";

describe("the address of the studio", () => {
  test("gives the root of the session and the document of the query", () => {
    expect(studioAddress({ pathname: "/abc/studio/", search: "?path=golden%2Fosi-model%2Fdocument.lcl.xml" })).toEqual({
      root: "/abc/",
      path: "golden/osi-model/document.lcl.xml",
    });
    expect(studioAddress({ pathname: "/abc/studio/index.html", search: "?path=a.lcl" })).toEqual({ root: "/abc/", path: "a.lcl" });
  });

  test("names no document without a path or with an empty one", () => {
    expect(studioAddress({ pathname: "/abc/studio/", search: "" }).path).toBeNull();
    expect(studioAddress({ pathname: "/abc/studio/", search: "?path=" }).path).toBeNull();
  });
});

describe("a path in an address", () => {
  test("keeps letters, digits, -._~ and / and encodes every other byte of UTF-8, as serve does", () => {
    expect(encodePath("golden/osi-model/document.lcl.xml")).toBe("golden/osi-model/document.lcl.xml");
    expect(encodePath("drafts/the payment#1.lcl")).toBe("drafts/the%20payment%231.lcl");
    expect(encodePath("café.lcl")).toBe("caf%C3%A9.lcl");
  });

  test("makes the addresses of the documents, the player and the list under the root", () => {
    expect(documentAddress("/abc/", "a b.lcl")).toBe("/abc/api/documents/a%20b.lcl");
    expect(playAddress("/abc/", "a b.lcl")).toBe("/abc/play/a%20b.lcl");
    expect(listAddress("/abc/")).toBe("/abc/studio/");
  });
});
