import assert from "node:assert/strict";
import type { AddressInfo } from "node:net";
import { after, before, test } from "node:test";

import { createLibraryServer } from "../src/server.ts";

const server = createLibraryServer();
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

test("a copy is added, borrowed and returned through the interface", async () => {
  const book = await call("POST", "/books", { title: "Beloved", author: "Toni Morrison" });
  assert.equal(book.status, 201);
  const member = await call("POST", "/members", { name: "Ada" });
  const loan = await call("POST", "/loans", { member: member.json.id, book: book.json.id });
  assert.equal(loan.status, 201);
  assert.equal((await call("GET", `/books/${book.json.id}`)).json.status, "on-loan");
  assert.equal((await call("POST", `/loans/${loan.json.id}/renew`)).json.renewals, 1);
  assert.equal((await call("POST", `/loans/${loan.json.id}/return`)).json.status, "returned");
  assert.equal((await call("GET", `/books/${book.json.id}`)).json.status, "available");
});

test("a suspended member cannot borrow, and borrows again once reinstated", async () => {
  const book = await call("POST", "/books", { title: "Beloved", author: "Toni Morrison" });
  const member = await call("POST", "/members", { name: "Grace" });
  await call("POST", `/members/${member.json.id}/suspend`);
  const refused = await call("POST", "/loans", { member: member.json.id, book: book.json.id });
  assert.equal(refused.status, 409);
  assert.equal(refused.json.error, "invalid_transition");
  await call("POST", `/members/${member.json.id}/reinstate`);
  assert.equal((await call("POST", "/loans", { member: member.json.id, book: book.json.id })).status, 201);
});

test("a copy that does not exist answers 404", async () => {
  assert.equal((await call("GET", "/books/book_9999")).status, 404);
});

test("a body that is not a JSON object is refused", async () => {
  assert.equal((await call("POST", "/books", "[1]")).status, 400);
});

test("the library says it is well", async () => {
  assert.deepEqual((await call("GET", "/health")).json, { status: "ok" });
});
