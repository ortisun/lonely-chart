/** An error that the router answers with its status and code. */
export class HttpError extends Error {
  readonly status: number;
  readonly code: string;

  constructor(status: number, code: string) {
    super(code);
    this.status = status;
    this.code = code;
  }
}

/** Refuses a change unless the record is in the status the change starts from. */
export function requireStatus(record: { readonly status: string }, status: string): void {
  if (record.status !== status) {
    throw new HttpError(409, "invalid_transition");
  }
}

/** A text the request must give, trimmed, or a refusal naming the field. */
export function requireText(value: unknown, code: string): string {
  if (typeof value !== "string" || value.trim() === "") {
    throw new HttpError(422, code);
  }
  return value.trim();
}
