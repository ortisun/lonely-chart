/** The loans of copies to members: due dates, renewals and fines, in cents. */

import { HttpError, requireStatus } from "./errors.ts";

export type LoanStatus = "open" | "overdue" | "returned" | "lost";

export interface Loan {
  readonly id: string;
  readonly book: string;
  readonly member: string;
  readonly status: LoanStatus;
  readonly due: number;
  readonly renewals: number;
  readonly fine: number;
}

/** The days a loan lasts, and each renewal adds. */
export const LOAN_DAYS = 21;
/** The most renewals of one loan. */
export const MAX_RENEWALS = 2;
/** The fine for each day a copy comes back late. */
export const FINE_PER_DAY = 25;
/** The fine for a copy lost. */
export const LOST_FINE = 2_000;

export function openLoan(id: string, book: string, member: string, day: number): Loan {
  return { id, book, member, status: "open", due: day + LOAN_DAYS, renewals: 0, fine: 0 };
}

export function renewLoan(loan: Loan, held: boolean): Loan {
  requireStatus(loan, "open");
  if (held) {
    throw new HttpError(409, "book_on_hold");
  }
  if (loan.renewals >= MAX_RENEWALS) {
    throw new HttpError(409, "too_many_renewals");
  }
  return { ...loan, due: loan.due + LOAN_DAYS, renewals: loan.renewals + 1 };
}

export function markOverdue(loan: Loan): Loan {
  requireStatus(loan, "open");
  return { ...loan, status: "overdue" };
}

export function isOut(loan: Loan): boolean {
  return loan.status === "open" || loan.status === "overdue";
}

export function returnLoan(loan: Loan, day: number): Loan {
  if (!isOut(loan)) {
    throw new HttpError(409, "invalid_transition");
  }
  return { ...loan, status: "returned", fine: Math.max(0, day - loan.due) * FINE_PER_DAY };
}

export function loseLoan(loan: Loan): Loan {
  if (!isOut(loan)) {
    throw new HttpError(409, "invalid_transition");
  }
  return { ...loan, status: "lost", fine: LOST_FINE };
}

export function recoverLoan(loan: Loan): Loan {
  requireStatus(loan, "lost");
  return { ...loan, status: "returned", fine: 0 };
}

export function forgiveLoan(loan: Loan): Loan {
  if (loan.fine === 0) {
    throw new HttpError(409, "no_fine");
  }
  return { ...loan, fine: 0 };
}
