/**
 * The life of a payment: created, authorized by the card's issuer, captured, and perhaps
 * refunded, or failed when the issuer declines. Each function checks the rule that guards
 * its change and returns the payment as it is after it; none changes a payment in place.
 */

import { askIssuer } from "./issuer.ts";
import { checkAmount, money, type Money } from "./money.ts";

/** Where a payment is in its life. */
export type PaymentStatus = "created" | "authorized" | "captured" | "refunded" | "failed";

/** A payment and what has happened to it. */
export interface Payment {
  readonly id: string;
  readonly status: PaymentStatus;
  /** The amount the customer agreed to pay. */
  readonly money: Money;
  /** The issuer's reference for the amount it holds, once authorized. */
  readonly authorization?: string;
  /** The amount taken from the card, once captured. */
  readonly captured: number;
  /** The amount given back, across every refund. */
  readonly refunded: number;
  /** Why the payment failed, when it did. */
  readonly failure?: string;
}

/** Why a change to a payment was refused. */
export class PaymentError extends Error {
  readonly code: "invalid_transition" | "amount_too_large";

  constructor(code: PaymentError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

/** Creates a payment for an amount, before any card is asked. */
export function createPayment(id: string, amount: unknown, currency: unknown): Payment {
  return { id, status: "created", money: money(amount, currency), captured: 0, refunded: 0 };
}

/** Asks the card's issuer to hold the amount: the payment is authorized, or it fails. */
export function authorizePayment(payment: Payment, cardToken: string): Payment {
  requireStatus(payment, "created", "authorize");
  const answer = askIssuer(cardToken, payment.money);
  if (!answer.approved) {
    return { ...payment, status: "failed", failure: answer.reason };
  }
  return { ...payment, status: "authorized", authorization: answer.authorization };
}

/**
 * Takes the held amount, or part of it, from the card. A payment is captured once: what is
 * not captured is released to the customer.
 */
export function capturePayment(payment: Payment, amount: unknown = payment.money.amount): Payment {
  requireStatus(payment, "authorized", "capture");
  const taken = checkAmount(amount);
  if (taken > payment.money.amount) {
    throw new PaymentError("amount_too_large", "A capture takes at most the authorized amount.");
  }
  return { ...payment, status: "captured", captured: taken };
}

/**
 * Gives back part or all of what was captured. Refunds add up; when they reach the captured
 * amount, the payment is refunded and takes no more.
 */
export function refundPayment(payment: Payment, amount: unknown): Payment {
  requireStatus(payment, "captured", "refund");
  const given = checkAmount(amount);
  const refunded = payment.refunded + given;
  if (refunded > payment.captured) {
    throw new PaymentError("amount_too_large", "Refunds give back at most the captured amount.");
  }
  return { ...payment, refunded, status: refunded === payment.captured ? "refunded" : "captured" };
}

function requireStatus(payment: Payment, status: PaymentStatus, action: string): void {
  if (payment.status !== status) {
    throw new PaymentError(
      "invalid_transition",
      `A payment that is ${payment.status} cannot ${action}: only a ${status} one can.`,
    );
  }
}
