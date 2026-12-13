/** The routes of the members, their cards and their fines. */

import type { Library } from "../library.ts";
import { closeMember, newMember, payFines, reinstateMember, renameMember, renewCard, suspendMember } from "../members.ts";
import { type Answer, type RouteRequest, created, ok, param } from "../router.ts";

export function listMembers(library: Library, request: RouteRequest): Answer {
  const status = request.query.get("status");
  return ok(library.members().filter((member) => status === null || member.status === status));
}

export function join(library: Library, request: RouteRequest): Answer {
  return created(library.saveMember(newMember(library.nextId("member"), request.body.name, library.day)));
}

export function getMember(library: Library, request: RouteRequest): Answer {
  return ok(library.findMember(param(request, "id")));
}

export function updateMember(library: Library, request: RouteRequest): Answer {
  return ok(library.saveMember(renameMember(library.findMember(param(request, "id")), request.body.name)));
}

export function leave(library: Library, request: RouteRequest): Answer {
  const member = library.findMember(param(request, "id"));
  const open = library.loans().filter((loan) => loan.member === member.id && loan.status !== "returned");
  return ok(library.saveMember(closeMember(member, open.length)));
}

export function suspend(library: Library, request: RouteRequest): Answer {
  return ok(library.saveMember(suspendMember(library.findMember(param(request, "id")))));
}

export function reinstate(library: Library, request: RouteRequest): Answer {
  return ok(library.saveMember(reinstateMember(library.findMember(param(request, "id")))));
}

export function listLoansOfMember(library: Library, request: RouteRequest): Answer {
  const member = library.findMember(param(request, "id"));
  return ok(library.loans().filter((loan) => loan.member === member.id));
}

export function listHoldsOfMember(library: Library, request: RouteRequest): Answer {
  const member = library.findMember(param(request, "id"));
  return ok(library.holds().filter((hold) => hold.member === member.id));
}

export function getFines(library: Library, request: RouteRequest): Answer {
  const member = library.findMember(param(request, "id"));
  return ok({ member: member.id, fines: member.fines });
}

export function pay(library: Library, request: RouteRequest): Answer {
  return ok(library.saveMember(payFines(library.findMember(param(request, "id")), request.body.amount)));
}

export function getCard(library: Library, request: RouteRequest): Answer {
  const member = library.findMember(param(request, "id"));
  return ok({ member: member.id, until: member.cardUntil, valid: member.cardUntil >= library.day });
}

export function renew(library: Library, request: RouteRequest): Answer {
  return ok(library.saveMember(renewCard(library.findMember(param(request, "id")), library.day)));
}
