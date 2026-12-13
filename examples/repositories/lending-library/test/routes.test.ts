import assert from "node:assert/strict";
import { test } from "node:test";

import { createApp } from "../src/app.ts";
import { Library } from "../src/library.ts";

test("the library registers forty routes", () => {
  const routes = createApp(new Library()).routes();
  assert.equal(routes.length, 40);
  assert.equal(new Set(routes).size, 40);
});

test("a path no route matches answers 404, and another method 405", () => {
  const app = createApp(new Library());
  assert.equal(app.handle("GET", "/shelves", {}).status, 404);
  assert.equal(app.handle("PUT", "/books", {}).status, 405);
});

test("a hold keeps a copy for the member who placed it", () => {
  const app = createApp(new Library());
  const book = app.handle("POST", "/books", { title: "Ulysses", author: "James Joyce" }).body as { id: string };
  const first = app.handle("POST", "/members", { name: "Ada" }).body as { id: string };
  const second = app.handle("POST", "/members", { name: "Grace" }).body as { id: string };
  assert.equal(app.handle("POST", `/books/${book.id}/holds`, { member: second.id }).status, 201);
  const refused = app.handle("POST", "/loans", { member: first.id, book: book.id });
  assert.deepEqual(refused, { status: 409, body: { error: "book_on_hold" } });
  assert.equal(app.handle("POST", "/loans", { member: second.id, book: book.id }).status, 201);
  assert.equal((app.handle("GET", "/holds", {}).body as unknown[]).length, 0);
});

test("the end of a day marks the loans past due overdue, and a late return is fined", () => {
  const library = new Library();
  const app = createApp(library);
  const book = app.handle("POST", "/books", { title: "Ulysses", author: "James Joyce" }).body as { id: string };
  const member = app.handle("POST", "/members", { name: "Ada" }).body as { id: string };
  const loan = app.handle("POST", "/loans", { member: member.id, book: book.id }).body as { id: string; due: number };
  library.day = loan.due + 1;
  assert.deepEqual(app.handle("POST", "/days/close", {}).body, { day: loan.due + 2, overdue: 1 });
  assert.equal((app.handle("GET", "/loans/overdue", {}).body as unknown[]).length, 1);
  const returned = app.handle("POST", `/loans/${loan.id}/return`, {}).body as { status: string; fine: number };
  assert.equal(returned.status, "returned");
  assert.equal((app.handle("GET", `/members/${member.id}/fines`, {}).body as { fines: number }).fines, returned.fine);
});

test("a lost copy is fined, and the fine is taken back when it is found", () => {
  const app = createApp(new Library());
  const book = app.handle("POST", "/books", { title: "Ulysses", author: "James Joyce" }).body as { id: string };
  const member = app.handle("POST", "/members", { name: "Ada" }).body as { id: string };
  const loan = app.handle("POST", "/loans", { member: member.id, book: book.id }).body as { id: string };
  assert.equal((app.handle("POST", `/loans/${loan.id}/lost`, {}).body as { status: string }).status, "lost");
  assert.equal((app.handle("GET", `/books/${book.id}`, {}).body as { status: string }).status, "lost");
  app.handle("POST", `/loans/${loan.id}/found`, {});
  assert.equal((app.handle("GET", `/books/${book.id}`, {}).body as { status: string }).status, "available");
  assert.equal((app.handle("GET", `/members/${member.id}/fines`, {}).body as { fines: number }).fines, 0);
});
