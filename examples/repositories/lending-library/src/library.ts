/** The records of one running library, in memory, and the day it is. */

import type { Book, Hold } from "./books.ts";
import { HttpError } from "./errors.ts";
import type { Loan } from "./loans.ts";
import type { Member } from "./members.ts";

export class Library {
  readonly #books = new Map<string, Book>();
  readonly #members = new Map<string, Member>();
  readonly #loans = new Map<string, Loan>();
  #holds: readonly Hold[] = [];
  #next = 0;
  /** The day it is, counted from the library's first. */
  day = 1;

  nextId(prefix: string): string {
    this.#next += 1;
    return `${prefix}_${String(this.#next).padStart(4, "0")}`;
  }

  books(): Book[] {
    return [...this.#books.values()];
  }

  findBook(id: string): Book {
    const book = this.#books.get(id);
    if (book === undefined) {
      throw new HttpError(404, "book_not_found");
    }
    return book;
  }

  saveBook(book: Book): Book {
    this.#books.set(book.id, book);
    return book;
  }

  removeBook(id: string): void {
    this.#books.delete(id);
  }

  members(): Member[] {
    return [...this.#members.values()];
  }

  findMember(id: string): Member {
    const member = this.#members.get(id);
    if (member === undefined) {
      throw new HttpError(404, "member_not_found");
    }
    return member;
  }

  saveMember(member: Member): Member {
    this.#members.set(member.id, member);
    return member;
  }

  loans(): Loan[] {
    return [...this.#loans.values()];
  }

  findLoan(id: string): Loan {
    const loan = this.#loans.get(id);
    if (loan === undefined) {
      throw new HttpError(404, "loan_not_found");
    }
    return loan;
  }

  saveLoan(loan: Loan): Loan {
    this.#loans.set(loan.id, loan);
    return loan;
  }

  holds(): readonly Hold[] {
    return this.#holds;
  }

  placeHold(hold: Hold): Hold {
    this.#holds = [...this.#holds, hold];
    return hold;
  }

  cancelHold(book: string, member: string): void {
    this.#holds = this.#holds.filter((hold) => !(hold.book === book && hold.member === member));
  }
}
