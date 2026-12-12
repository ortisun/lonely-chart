import assert from "node:assert/strict";
import { test } from "node:test";

import { DECLINED_CARD, LOW_BALANCE_CARD } from "../src/issuer.ts";
import { MoneyError } from "../src/money.ts";
import { authorizePayment, capturePayment, createPayment, PaymentError, refundPayment } from "../src/payments.ts";

const VISA = "tok_visa";

test("a payment is created for a whole, positive amount in an accepted currency", () => {
  const payment = createPayment("pay_0001", 2_500, "EUR");
  assert.equal(payment.status, "created");
  assert.deepEqual(payment.money, { amount: 2_500, currency: "EUR" });
});

test("an amount that is not a whole number of cents is refused", () => {
  for (const amount of [0, -5, 12.5, "100", 100_000_001]) {
    assert.throws(() => createPayment("pay_0001", amount, "EUR"), MoneyError);
  }
});

test("a currency the platform does not accept is refused", () => {
  assert.throws(() => createPayment("pay_0001", 100, "BRL"), { code: "unsupported_currency" });
});

test("an approved card authorizes the payment", () => {
  const payment = authorizePayment(createPayment("pay_0001", 2_500, "EUR"), VISA);
  assert.equal(payment.status, "authorized");
  assert.equal(payment.authorization, "auth_visa_2500");
});

test("a declined card fails the payment", () => {
  const payment = authorizePayment(createPayment("pay_0001", 2_500, "EUR"), DECLINED_CARD);
  assert.equal(payment.status, "failed");
  assert.equal(payment.failure, "declined");
});

test("a card without the balance fails the payment", () => {
  const payment = authorizePayment(createPayment("pay_0001", 60_000, "USD"), LOW_BALANCE_CARD);
  assert.equal(payment.failure, "insufficient_funds");
});

test("a payment is authorized once", () => {
  const payment = authorizePayment(createPayment("pay_0001", 2_500, "EUR"), VISA);
  assert.throws(() => authorizePayment(payment, VISA), { code: "invalid_transition" });
});

test("a capture takes at most the authorized amount", () => {
  const payment = authorizePayment(createPayment("pay_0001", 2_500, "EUR"), VISA);
  assert.equal(capturePayment(payment, 2_000).captured, 2_000);
  assert.throws(() => capturePayment(payment, 2_501), PaymentError);
});

test("a payment that is not authorized cannot be captured", () => {
  assert.throws(() => capturePayment(createPayment("pay_0001", 2_500, "EUR")), { code: "invalid_transition" });
});

test("a captured payment cannot be captured again", () => {
  const captured = capturePayment(authorizePayment(createPayment("pay_0001", 2_500, "EUR"), VISA));
  assert.throws(() => capturePayment(captured), { code: "invalid_transition" });
});

test("refunds add up to at most the captured amount", () => {
  const captured = capturePayment(authorizePayment(createPayment("pay_0001", 2_500, "EUR"), VISA), 2_000);
  const part = refundPayment(captured, 500);
  assert.equal(part.status, "captured");
  assert.equal(part.refunded, 500);
  assert.throws(() => refundPayment(part, 1_501), { code: "amount_too_large" });
  const whole = refundPayment(part, 1_500);
  assert.equal(whole.status, "refunded");
  assert.throws(() => refundPayment(whole, 1), { code: "invalid_transition" });
});

test("a payment that failed can be neither captured nor refunded", () => {
  const failed = authorizePayment(createPayment("pay_0001", 2_500, "EUR"), DECLINED_CARD);
  assert.throws(() => capturePayment(failed), { code: "invalid_transition" });
  assert.throws(() => refundPayment(failed, 100), { code: "invalid_transition" });
});
