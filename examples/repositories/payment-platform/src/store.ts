/**
 * Where payments are kept: in memory, for as long as the server runs. A real platform keeps
 * them in a database; the rest of the code sees only this interface.
 */

import type { Payment } from "./payments.ts";

/** The payments of one running server. */
export class PaymentStore {
  readonly #payments = new Map<string, Payment>();
  #created = 0;

  /** The identifier of the next payment: `pay_` and a number, in the order of creation. */
  nextId(): string {
    this.#created += 1;
    return `pay_${String(this.#created).padStart(4, "0")}`;
  }

  /** Keeps a payment as it is now, in place of what was kept before. */
  save(payment: Payment): Payment {
    this.#payments.set(payment.id, payment);
    return payment;
  }

  /** The payment of an identifier, if there is one. */
  find(id: string): Payment | undefined {
    return this.#payments.get(id);
  }
}
