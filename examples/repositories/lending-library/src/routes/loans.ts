/** The routes of the loans: borrowing, returning, renewing, and the end of each day. */

import { lendBook, loseBook, receiveBook, recoverBook } from "../books.ts";
import { HttpError, requireText } from "../errors.ts";
import type { Library } from "../library.ts";
import { forgiveLoan, loseLoan, markOverdue, openLoan, recoverLoan, renewLoan, returnLoan } from "../loans.ts";
import { chargeFine, mayBorrow } from "../members.ts";
import { type Answer, type RouteRequest, created, ok, param } from "../router.ts";

export function listLoans(library: Library, request: RouteRequest): Answer {
  const status = request.query.get("status");
  return ok(library.loans().filter((loan) => status === null || loan.status === status));
}

export function listOverdue(library: Library, _request: RouteRequest): Answer {
  return ok(library.loans().filter((loan) => loan.status === "overdue"));
}

export function borrow(library: Library, request: RouteRequest): Answer {
  const member = library.findMember(requireText(request.body.member, "invalid_member"));
  const book = library.findBook(requireText(request.body.book, "invalid_book"));
  const out = library.loans().filter((loan) => loan.member === member.id && loan.status !== "returned");
  mayBorrow(member, out.length, library.day);
  const first = library.holds().find((hold) => hold.book === book.id);
  if (first !== undefined && first.member !== member.id) {
    throw new HttpError(409, "book_on_hold");
  }
  library.saveBook(lendBook(book));
  library.cancelHold(book.id, member.id);
  return created(library.saveLoan(openLoan(library.nextId("loan"), book.id, member.id, library.day)));
}

export function getLoan(library: Library, request: RouteRequest): Answer {
  return ok(library.findLoan(param(request, "id")));
}

export function giveBack(library: Library, request: RouteRequest): Answer {
  const loan = returnLoan(library.findLoan(param(request, "id")), library.day);
  library.saveBook(receiveBook(library.findBook(loan.book)));
  if (loan.fine > 0) {
    library.saveMember(chargeFine(library.findMember(loan.member), loan.fine));
  }
  return ok(library.saveLoan(loan));
}

export function extend(library: Library, request: RouteRequest): Answer {
  const loan = library.findLoan(param(request, "id"));
  const held = library.holds().some((hold) => hold.book === loan.book);
  return ok(library.saveLoan(renewLoan(loan, held)));
}

export function reportLost(library: Library, request: RouteRequest): Answer {
  const loan = loseLoan(library.findLoan(param(request, "id")));
  library.saveBook(loseBook(library.findBook(loan.book)));
  library.saveMember(chargeFine(library.findMember(loan.member), loan.fine));
  return ok(library.saveLoan(loan));
}

export function reportFound(library: Library, request: RouteRequest): Answer {
  const lost = library.findLoan(param(request, "id"));
  const loan = recoverLoan(lost);
  library.saveBook(recoverBook(library.findBook(loan.book)));
  library.saveMember(chargeFine(library.findMember(loan.member), -lost.fine));
  return ok(library.saveLoan(loan));
}

export function forgive(library: Library, request: RouteRequest): Answer {
  const owed = library.findLoan(param(request, "id"));
  const loan = forgiveLoan(owed);
  if (owed.status === "returned" || owed.status === "lost") {
    library.saveMember(chargeFine(library.findMember(loan.member), -owed.fine));
  }
  return ok(library.saveLoan(loan));
}

/** Ends the day: every open loan past its due day becomes overdue. */
export function closeDay(library: Library, _request: RouteRequest): Answer {
  const late = library.loans().filter((loan) => loan.status === "open" && loan.due < library.day);
  for (const loan of late) {
    library.saveLoan(markOverdue(loan));
  }
  library.day += 1;
  return ok({ day: library.day, overdue: late.length });
}

export function stats(library: Library, _request: RouteRequest): Answer {
  return ok({
    day: library.day,
    books: library.books().length,
    members: library.members().length,
    loans: library.loans().filter((loan) => loan.status === "open" || loan.status === "overdue").length,
  });
}

export function health(_library: Library, _request: RouteRequest): Answer {
  return ok({ status: "ok" });
}
