/**
 * The HTTP interface of the platform, as `openapi.json` describes it. Each route reads a
 * JSON body, calls the function of `payments.ts` that makes the change, keeps the result,
 * and answers with the payment, or with an error that says why.
 */

import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";

import { MoneyError } from "./money.ts";
import { CHECKOUT_PAGE } from "./page.ts";
import {
  authorizePayment,
  capturePayment,
  createPayment,
  PaymentError,
  refundPayment,
  type Payment,
} from "./payments.ts";
import { PaymentStore } from "./store.ts";

/** The largest body a request may send, in bytes. */
export const MAX_BODY = 16 * 1024;

/** An answer of the interface: a status and a JSON body. */
interface Answer {
  readonly status: number;
  readonly body: unknown;
}

type Body = Record<string, unknown>;

/** Creates the server of the platform, with a store of its own. */
export function createPaymentServer(store = new PaymentStore()): Server {
  return createServer((request, response) => {
    if (request.method === "GET" && (request.url === "/" || request.url === "/index.html")) {
      response.writeHead(200, { "content-type": "text/html; charset=utf-8" });
      response.end(CHECKOUT_PAGE);
      return;
    }
    readBody(request)
      .then((body) => route(store, request.method ?? "GET", request.url ?? "/", body))
      .catch(answerError)
      .then((answer) => send(response, answer));
  });
}

/** Finds the operation of a method and a path, and runs it. */
export function route(store: PaymentStore, method: string, url: string, body: Body): Answer {
  const parts = new URL(url, "http://localhost").pathname.split("/").filter(Boolean);
  if (parts[0] !== "payments" || parts.length > 3) {
    return error(404, "not_found", "There is no such operation.");
  }
  if (parts.length === 1) {
    if (method !== "POST") return error(405, "method_not_allowed", "Use POST to create a payment.");
    const payment = createPayment(store.nextId(), body.amount, body.currency);
    return { status: 201, body: store.save(payment) };
  }
  const payment = store.find(parts[1] ?? "");
  if (!payment) {
    return error(404, "not_found", "There is no payment with this identifier.");
  }
  if (parts.length === 2) {
    if (method !== "GET") return error(405, "method_not_allowed", "Use GET to read a payment.");
    return { status: 200, body: payment };
  }
  if (method !== "POST") {
    return error(405, "method_not_allowed", "Use POST to change a payment.");
  }
  const changed = change(payment, parts[2] ?? "", body);
  return changed ? { status: 200, body: store.save(changed) } : error(404, "not_found", "There is no such operation.");
}

function change(payment: Payment, action: string, body: Body): Payment | undefined {
  switch (action) {
    case "authorize":
      return authorizePayment(payment, typeof body.card === "string" ? body.card : "");
    case "capture":
      return capturePayment(payment, body.amount ?? payment.money.amount);
    case "refund":
      return refundPayment(payment, body.amount);
    default:
      return undefined;
  }
}

/** Reads a JSON object from a request, refusing a body over `MAX_BODY` bytes. */
async function readBody(request: IncomingMessage): Promise<Body> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request as AsyncIterable<Buffer>) {
    size += chunk.length;
    if (size > MAX_BODY) throw new BodyError(413, "body_too_large", `A body is at most ${MAX_BODY} bytes.`);
    chunks.push(chunk);
  }
  if (size === 0) return {};
  let value: unknown;
  try {
    value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new BodyError(400, "invalid_json", "The body is not JSON.");
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new BodyError(400, "invalid_json", "The body is a JSON object.");
  }
  return value as Body;
}

class BodyError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string, message: string) {
    super(message);
    this.status = status;
    this.code = code;
  }
}

/** The answer to a refused request: the status its kind of error has. */
function answerError(caught: unknown): Answer {
  if (caught instanceof BodyError) return error(caught.status, caught.code, caught.message);
  if (caught instanceof MoneyError) return error(422, caught.code, caught.message);
  if (caught instanceof PaymentError) {
    return error(caught.code === "invalid_transition" ? 409 : 422, caught.code, caught.message);
  }
  return error(500, "internal_error", "The platform failed to answer.");
}

function error(status: number, code: string, message: string): Answer {
  return { status, body: { error: { code, message } } };
}

function send(response: ServerResponse, answer: Answer): void {
  response.writeHead(answer.status, { "content-type": "application/json" });
  response.end(JSON.stringify(answer.body));
}
