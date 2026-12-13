/** The members of the library, their cards and their fines, in cents. */

import { HttpError, requireStatus, requireText } from "./errors.ts";

export type MemberStatus = "active" | "suspended" | "closed";

export interface Member {
  readonly id: string;
  readonly name: string;
  readonly status: MemberStatus;
  readonly fines: number;
  readonly cardUntil: number;
}

/** The most loans a member holds at once. */
export const MAX_LOANS = 5;
/** The most fines, in cents, a member may owe and still borrow. */
export const MAX_FINES = 1_000;
/** The days a card is valid for. */
export const CARD_DAYS = 365;

export function newMember(id: string, name: unknown, day: number): Member {
  return { id, name: requireText(name, "invalid_name"), status: "active", fines: 0, cardUntil: day + CARD_DAYS };
}

export function renameMember(member: Member, name: unknown): Member {
  return { ...member, name: requireText(name, "invalid_name") };
}

export function suspendMember(member: Member): Member {
  requireStatus(member, "active");
  return { ...member, status: "suspended" };
}

export function reinstateMember(member: Member): Member {
  requireStatus(member, "suspended");
  if (member.fines > MAX_FINES) {
    throw new HttpError(409, "fines_unpaid");
  }
  return { ...member, status: "active" };
}

export function closeMember(member: Member, loans: number): Member {
  requireStatus(member, "active");
  if (loans > 0) {
    throw new HttpError(409, "loans_open");
  }
  return { ...member, status: "closed" };
}

export function renewCard(member: Member, day: number): Member {
  requireStatus(member, "active");
  return { ...member, cardUntil: day + CARD_DAYS };
}

export function chargeFine(member: Member, amount: number): Member {
  return { ...member, fines: member.fines + amount };
}

export function payFines(member: Member, amount: unknown): Member {
  if (typeof amount !== "number" || !Number.isInteger(amount) || amount <= 0 || amount > member.fines) {
    throw new HttpError(422, "invalid_amount");
  }
  return { ...member, fines: member.fines - amount };
}

/** Refuses a loan to a member who may not borrow on this day. */
export function mayBorrow(member: Member, loans: number, day: number): void {
  requireStatus(member, "active");
  if (member.cardUntil < day) {
    throw new HttpError(409, "card_expired");
  }
  if (loans >= MAX_LOANS) {
    throw new HttpError(409, "too_many_loans");
  }
  if (member.fines > MAX_FINES) {
    throw new HttpError(409, "fines_unpaid");
  }
}
