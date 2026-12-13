/** The routes of the copies of books and the holds on them. */

import { describeBook, newBook, repairBook, retireBook, sendToRepair } from "../books.ts";
import { HttpError, requireText } from "../errors.ts";
import type { Library } from "../library.ts";
import { type Answer, type RouteRequest, created, ok, param } from "../router.ts";

export function listBooks(library: Library, request: RouteRequest): Answer {
  const author = request.query.get("author");
  return ok(library.books().filter((book) => author === null || book.author === author));
}

export function listAvailableBooks(library: Library, _request: RouteRequest): Answer {
  return ok(library.books().filter((book) => book.status === "available"));
}

export function searchBooks(library: Library, request: RouteRequest): Answer {
  const words = (request.query.get("q") ?? "").toLowerCase();
  return ok(library.books().filter((book) => book.title.toLowerCase().includes(words)));
}

export function addBook(library: Library, request: RouteRequest): Answer {
  return created(library.saveBook(newBook(library.nextId("book"), request.body.title, request.body.author)));
}

export function getBook(library: Library, request: RouteRequest): Answer {
  return ok(library.findBook(param(request, "id")));
}

export function updateBook(library: Library, request: RouteRequest): Answer {
  const book = library.findBook(param(request, "id"));
  return ok(library.saveBook(describeBook(book, request.body.title, request.body.author)));
}

export function removeBook(library: Library, request: RouteRequest): Answer {
  const book = library.findBook(param(request, "id"));
  if (book.status === "on-loan") {
    throw new HttpError(409, "book_on_loan");
  }
  library.removeBook(book.id);
  return ok({ removed: book.id });
}

export function retire(library: Library, request: RouteRequest): Answer {
  return ok(library.saveBook(retireBook(library.findBook(param(request, "id")))));
}

export function repair(library: Library, request: RouteRequest): Answer {
  return ok(library.saveBook(sendToRepair(library.findBook(param(request, "id")))));
}

export function restore(library: Library, request: RouteRequest): Answer {
  return ok(library.saveBook(repairBook(library.findBook(param(request, "id")))));
}

export function listLoansOfBook(library: Library, request: RouteRequest): Answer {
  const book = library.findBook(param(request, "id"));
  return ok(library.loans().filter((loan) => loan.book === book.id));
}

export function listHoldsOfBook(library: Library, request: RouteRequest): Answer {
  const book = library.findBook(param(request, "id"));
  return ok(library.holds().filter((hold) => hold.book === book.id));
}

export function listHolds(library: Library, _request: RouteRequest): Answer {
  return ok(library.holds());
}

export function placeHold(library: Library, request: RouteRequest): Answer {
  const book = library.findBook(param(request, "id"));
  const member = library.findMember(requireText(request.body.member, "invalid_member"));
  if (book.status === "retired" || book.status === "lost") {
    throw new HttpError(409, "book_unavailable");
  }
  if (library.holds().some((hold) => hold.book === book.id && hold.member === member.id)) {
    throw new HttpError(409, "hold_exists");
  }
  return created(library.placeHold({ book: book.id, member: member.id, day: library.day }));
}

export function cancelHold(library: Library, request: RouteRequest): Answer {
  const book = library.findBook(param(request, "id"));
  library.cancelHold(book.id, param(request, "member"));
  return ok({ cancelled: book.id });
}
