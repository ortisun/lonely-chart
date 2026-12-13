/** The copies of books the library lends, and the rule that guards each change. */

import { requireStatus, requireText } from "./errors.ts";

export type BookStatus = "available" | "on-loan" | "in-repair" | "lost" | "retired";

export interface Book {
  readonly id: string;
  readonly title: string;
  readonly author: string;
  readonly status: BookStatus;
}

/** A member waiting for a copy, in the order they asked. */
export interface Hold {
  readonly book: string;
  readonly member: string;
  readonly day: number;
}

export function newBook(id: string, title: unknown, author: unknown): Book {
  return {
    id,
    title: requireText(title, "invalid_title"),
    author: requireText(author, "invalid_author"),
    status: "available",
  };
}

export function describeBook(book: Book, title: unknown, author: unknown): Book {
  return {
    ...book,
    title: title === undefined ? book.title : requireText(title, "invalid_title"),
    author: author === undefined ? book.author : requireText(author, "invalid_author"),
  };
}

export function lendBook(book: Book): Book {
  requireStatus(book, "available");
  return { ...book, status: "on-loan" };
}

export function receiveBook(book: Book): Book {
  requireStatus(book, "on-loan");
  return { ...book, status: "available" };
}

export function sendToRepair(book: Book): Book {
  requireStatus(book, "available");
  return { ...book, status: "in-repair" };
}

export function repairBook(book: Book): Book {
  requireStatus(book, "in-repair");
  return { ...book, status: "available" };
}

export function retireBook(book: Book): Book {
  requireStatus(book, "available");
  return { ...book, status: "retired" };
}

export function loseBook(book: Book): Book {
  requireStatus(book, "on-loan");
  return { ...book, status: "lost" };
}

export function recoverBook(book: Book): Book {
  requireStatus(book, "lost");
  return { ...book, status: "available" };
}
