import assert from "node:assert/strict";
import { test } from "node:test";

import { lendBook, newBook, receiveBook, retireBook, sendToRepair } from "../src/books.ts";
import { HttpError } from "../src/errors.ts";
import { FINE_PER_DAY, LOAN_DAYS, MAX_RENEWALS, openLoan, renewLoan, returnLoan } from "../src/loans.ts";
import { MAX_LOANS, mayBorrow, newMember, reinstateMember, suspendMember } from "../src/members.ts";

function refusedWith(code: string): (caught: unknown) => boolean {
  return (caught) => caught instanceof HttpError && caught.code === code;
}

test("a new copy is available, and goes out on loan and back", () => {
  const book = newBook("book_1", "Middlemarch", "George Eliot");
  assert.equal(book.status, "available");
  assert.equal(receiveBook(lendBook(book)).status, "available");
});

test("a copy on loan cannot be lent, repaired or retired", () => {
  const out = lendBook(newBook("book_1", "Middlemarch", "George Eliot"));
  assert.throws(() => lendBook(out), refusedWith("invalid_transition"));
  assert.throws(() => sendToRepair(out), refusedWith("invalid_transition"));
  assert.throws(() => retireBook(out), refusedWith("invalid_transition"));
});

test("a copy needs a title and an author", () => {
  assert.throws(() => newBook("book_1", " ", "George Eliot"), refusedWith("invalid_title"));
  assert.throws(() => newBook("book_1", "Middlemarch", 7), refusedWith("invalid_author"));
});

test("a member borrows up to the most loans, and not once suspended", () => {
  const member = newMember("member_1", "Ada", 1);
  mayBorrow(member, MAX_LOANS - 1, 1);
  assert.throws(() => mayBorrow(member, MAX_LOANS, 1), refusedWith("too_many_loans"));
  assert.throws(() => mayBorrow(suspendMember(member), 0, 1), refusedWith("invalid_transition"));
  assert.equal(reinstateMember(suspendMember(member)).status, "active");
});

test("a card expires a year after it was issued", () => {
  assert.throws(() => mayBorrow(newMember("member_1", "Ada", 1), 0, 400), refusedWith("card_expired"));
});

test("a loan is renewed a few times, and never while the copy is held", () => {
  let loan = openLoan("loan_1", "book_1", "member_1", 1);
  assert.throws(() => renewLoan(loan, true), refusedWith("book_on_hold"));
  for (let time = 0; time < MAX_RENEWALS; time += 1) {
    loan = renewLoan(loan, false);
  }
  assert.equal(loan.due, 1 + LOAN_DAYS * (MAX_RENEWALS + 1));
  assert.throws(() => renewLoan(loan, false), refusedWith("too_many_renewals"));
});

test("a copy returned late is fined for each day", () => {
  const loan = openLoan("loan_1", "book_1", "member_1", 1);
  assert.equal(returnLoan(loan, loan.due).fine, 0);
  assert.equal(returnLoan(loan, loan.due + 3).fine, 3 * FINE_PER_DAY);
  assert.throws(() => returnLoan(returnLoan(loan, 2), 3), refusedWith("invalid_transition"));
});
