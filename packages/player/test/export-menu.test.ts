import { describe, expect, test } from "vitest";

import { exportName } from "../src/export-menu.ts";

const base = { scene: "transport", atEnd: true, exploring: null, dark: false, format: "png" } as const;

describe("the name of an exported frame", () => {
  test("is the title and the scene, in lowercase words joined by hyphens", () => {
    expect(exportName({ ...base, title: "OSI Model" })).toBe("osi-model-transport.png");
    expect(exportName({ ...base, title: "Café: ¿qué pasa?" })).toBe("cafe-que-pasa-transport.png");
    expect(exportName({ ...base, title: "!!!" })).toBe("story-transport.png");
  });

  test("says the time, the entity explored and the dark theme, but never dark for a PDF", () => {
    expect(exportName({ ...base, title: "OSI Model", atEnd: false, timeMs: 3240 })).toBe("osi-model-transport-at-3-2s.png");
    expect(exportName({ ...base, title: "OSI Model", exploring: "tcp-ip-transport", dark: true })).toBe(
      "osi-model-transport-exploring-tcp-ip-transport-dark.png",
    );
    expect(exportName({ ...base, title: "OSI Model", dark: true, format: "pdf" })).toBe("osi-model-transport.pdf");
  });

  test("cuts a long title after its last whole word", () => {
    const title = "Kubernetes internals: from a Deployment to a running container";
    expect(exportName({ ...base, title, scene: "every-part-is-a-loop" })).toBe(
      "kubernetes-internals-from-a-deployment-to-a-running-every-part-is-a-loop.png",
    );
  });
});
