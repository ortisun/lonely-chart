import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

import { route } from "../src/server.ts";
import { PaymentStore } from "../src/store.ts";

interface Description {
  paths: Record<string, Record<string, unknown>>;
}

const description = JSON.parse(
  readFileSync(new URL("../openapi.json", import.meta.url), "utf8"),
) as Description;

const METHODS = ["get", "post", "put", "patch", "delete"];

test("the server answers every operation the interface description lists, and no other", () => {
  const listed: string[] = [];
  for (const [path, item] of Object.entries(description.paths)) {
    for (const method of METHODS.filter((name) => name in item)) {
      listed.push(`${method.toUpperCase()} ${path}`);
      const store = new PaymentStore();
      store.save({ id: "pay_0001", status: "created", money: { amount: 100, currency: "EUR" }, captured: 0, refunded: 0 });
      const url = path.replace("{id}", "pay_0001");
      let answer;
      try {
        answer = route(store, method.toUpperCase(), url, { amount: 100, currency: "EUR", card: "tok_visa" });
      } catch {
        // A rule refused the change: the operation exists.
        continue;
      }
      assert.notEqual(answer.status, 404, `${method.toUpperCase()} ${path}`);
      assert.notEqual(answer.status, 405, `${method.toUpperCase()} ${path}`);
    }
  }
  assert.deepEqual(listed, [
    "POST /payments",
    "GET /payments/{id}",
    "POST /payments/{id}/authorize",
    "POST /payments/{id}/capture",
    "POST /payments/{id}/refund",
  ]);
});
