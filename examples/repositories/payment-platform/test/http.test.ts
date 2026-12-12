import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";

import { MAX_BODY, createPaymentServer } from "../src/server.ts";

const server = createPaymentServer();
let base = "";

before(async () => {
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
});

after(() => {
  server.close();
});

async function call(method: string, path: string, body?: unknown): Promise<{ status: number; json: any }> {
  const response = await fetch(base + path, {
    method,
    headers: { "content-type": "application/json" },
    ...(body === undefined ? {} : { body: typeof body === "string" ? body : JSON.stringify(body) }),
  });
  return { status: response.status, json: await response.json() };
}

test("a payment is created, authorized, captured and refunded through the interface", async () => {
  const created = await call("POST", "/payments", { amount: 4_200, currency: "USD" });
  assert.equal(created.status, 201);
  const id = created.json.id;
  assert.equal((await call("POST", `/payments/${id}/authorize`, { card: "tok_visa" })).json.status, "authorized");
  assert.equal((await call("POST", `/payments/${id}/capture`, {})).json.captured, 4_200);
  const refunded = await call("POST", `/payments/${id}/refund`, { amount: 4_200 });
  assert.equal(refunded.json.status, "refunded");
  assert.equal((await call("GET", `/payments/${id}`)).json.refunded, 4_200);
});

test("a change a payment's status does not allow answers 409", async () => {
  const { json } = await call("POST", "/payments", { amount: 100, currency: "EUR" });
  const refused = await call("POST", `/payments/${json.id}/capture`, {});
  assert.equal(refused.status, 409);
  assert.equal(refused.json.error.code, "invalid_transition");
});

test("an amount or a currency that is refused answers 422", async () => {
  assert.equal((await call("POST", "/payments", { amount: 1.5, currency: "EUR" })).status, 422);
  assert.equal((await call("POST", "/payments", { amount: 100, currency: "XXX" })).status, 422);
});

test("the checkout page is served at the root", async () => {
  const response = await fetch(`${base}/`);
  assert.equal(response.status, 200);
  assert.match(response.headers.get("content-type") ?? "", /text\/html/);
  assert.match(await response.text(), /data-test="pay"/);
});

test("a payment that does not exist answers 404", async () => {
  assert.equal((await call("GET", "/payments/pay_9999")).status, 404);
});

test("a body that is not a JSON object, or too large, is refused", async () => {
  assert.equal((await call("POST", "/payments", "{not json")).status, 400);
  assert.equal((await call("POST", "/payments", "[1, 2]")).status, 400);
  assert.equal((await call("POST", "/payments", "x".repeat(MAX_BODY + 1))).status, 413);
});
