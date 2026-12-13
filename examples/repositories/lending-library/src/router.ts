/**
 * A small router in the manner of the frameworks of Node.js: a route is registered with its
 * method and a path whose `:name` parts are parameters, and each request is answered by the
 * first route whose path matches.
 */

import { HttpError } from "./errors.ts";
import type { Library } from "./library.ts";

export interface RouteRequest {
  readonly params: Readonly<Record<string, string>>;
  readonly query: URLSearchParams;
  readonly body: Readonly<Record<string, unknown>>;
}

export interface Answer {
  readonly status: number;
  readonly body: unknown;
}

export type Handler = (library: Library, request: RouteRequest) => Answer;

interface Route {
  readonly method: string;
  readonly parts: readonly string[];
  readonly handler: Handler;
}

export function ok(body: unknown): Answer {
  return { status: 200, body };
}

export function created(body: unknown): Answer {
  return { status: 201, body };
}

/** The parameter of the path a route names, which the route's pattern guarantees. */
export function param(request: RouteRequest, name: string): string {
  return request.params[name] ?? "";
}

export class Router {
  readonly #routes: Route[] = [];
  readonly #library: Library;

  constructor(library: Library) {
    this.#library = library;
  }

  get(path: string, handler: Handler): void {
    this.#add("GET", path, handler);
  }

  post(path: string, handler: Handler): void {
    this.#add("POST", path, handler);
  }

  patch(path: string, handler: Handler): void {
    this.#add("PATCH", path, handler);
  }

  delete(path: string, handler: Handler): void {
    this.#add("DELETE", path, handler);
  }

  /** Every route, as `METHOD /path`, in the order they were registered. */
  routes(): string[] {
    return this.#routes.map((route) => `${route.method} /${route.parts.join("/")}`);
  }

  handle(method: string, url: string, body: Readonly<Record<string, unknown>>): Answer {
    const address = new URL(url, "http://localhost");
    const parts = address.pathname.split("/").filter((part) => part !== "");
    let other = false;
    for (const route of this.#routes) {
      const params = match(route.parts, parts);
      if (params === undefined) {
        continue;
      }
      if (route.method !== method) {
        other = true;
        continue;
      }
      try {
        return route.handler(this.#library, { params, query: address.searchParams, body });
      } catch (caught) {
        return answerError(caught);
      }
    }
    return other ? { status: 405, body: { error: "method_not_allowed" } } : { status: 404, body: { error: "not_found" } };
  }

  #add(method: string, path: string, handler: Handler): void {
    this.#routes.push({ method, parts: path.split("/").filter((part) => part !== ""), handler });
  }
}

function match(pattern: readonly string[], parts: readonly string[]): Record<string, string> | undefined {
  if (pattern.length !== parts.length) {
    return undefined;
  }
  const params: Record<string, string> = {};
  for (const [index, part] of pattern.entries()) {
    const given = parts[index] ?? "";
    if (part.startsWith(":")) {
      params[part.slice(1)] = decodeURIComponent(given);
    } else if (part !== given) {
      return undefined;
    }
  }
  return params;
}

/** The answer to an error a handler threw: its own status, or 500. */
export function answerError(caught: unknown): Answer {
  if (caught instanceof HttpError) {
    return { status: caught.status, body: { error: caught.code } };
  }
  return { status: 500, body: { error: "internal" } };
}
