/** The HTTP interface of the library: a body of JSON in, the router's answer out. */

import { type IncomingMessage, type Server, createServer } from "node:http";

import { createApp } from "./app.ts";
import { HttpError } from "./errors.ts";
import { Library } from "./library.ts";
import { type Answer, answerError } from "./router.ts";

/** The most bytes of a body. */
export const MAX_BODY = 64 * 1024;

export function createLibraryServer(library: Library = new Library()): Server {
  const app = createApp(library);
  return createServer((request, response) => {
    readBody(request)
      .then((body) => app.handle(request.method ?? "GET", request.url ?? "/", body), answerError)
      .then((answer: Answer) => {
        response.writeHead(answer.status, { "content-type": "application/json" });
        response.end(JSON.stringify(answer.body));
      });
  });
}

async function readBody(request: IncomingMessage): Promise<Readonly<Record<string, unknown>>> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of request) {
    size += (chunk as Buffer).length;
    if (size > MAX_BODY) {
      throw new HttpError(413, "body_too_large");
    }
    chunks.push(chunk as Buffer);
  }
  if (size === 0) {
    return {};
  }
  let value: unknown;
  try {
    value = JSON.parse(Buffer.concat(chunks).toString("utf8"));
  } catch {
    throw new HttpError(400, "invalid_json");
  }
  if (typeof value !== "object" || value === null || Array.isArray(value)) {
    throw new HttpError(400, "invalid_json");
  }
  return value as Readonly<Record<string, unknown>>;
}
