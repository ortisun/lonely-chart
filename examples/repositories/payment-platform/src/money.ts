/**
 * Amounts of money, kept in the smallest unit of their currency (cents for USD), so no
 * amount is ever a fraction.
 */

/** The currencies the platform accepts, by their ISO 4217 codes. */
export const CURRENCIES = ["EUR", "GBP", "USD"] as const;

/** A currency the platform accepts. */
export type Currency = (typeof CURRENCIES)[number];

/** An amount in the smallest unit of its currency. */
export interface Money {
  readonly amount: number;
  readonly currency: Currency;
}

/** The largest amount one payment may carry: one million in the major unit. */
export const MAX_AMOUNT = 100_000_000;

/** Why an amount or a currency was refused. */
export class MoneyError extends Error {
  readonly code: "invalid_amount" | "unsupported_currency";

  constructor(code: MoneyError["code"], message: string) {
    super(message);
    this.code = code;
  }
}

/** Checks that an amount is a whole, positive number of the smallest unit, under the limit. */
export function checkAmount(amount: unknown): number {
  if (typeof amount !== "number" || !Number.isInteger(amount) || amount <= 0) {
    throw new MoneyError("invalid_amount", "An amount is a whole number of cents, above zero.");
  }
  if (amount > MAX_AMOUNT) {
    throw new MoneyError("invalid_amount", `An amount is at most ${MAX_AMOUNT} cents.`);
  }
  return amount;
}

/** Checks that a currency is one the platform accepts. */
export function checkCurrency(currency: unknown): Currency {
  if (typeof currency !== "string" || !(CURRENCIES as readonly string[]).includes(currency)) {
    throw new MoneyError("unsupported_currency", `The currency is one of ${CURRENCIES.join(", ")}.`);
  }
  return currency as Currency;
}

/** Makes an amount of money from values a client sent, or refuses them. */
export function money(amount: unknown, currency: unknown): Money {
  return { amount: checkAmount(amount), currency: checkCurrency(currency) };
}
