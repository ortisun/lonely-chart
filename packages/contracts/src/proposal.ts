// Generated from packages/contracts/proposal.schema.json by scripts/generate.mjs.
// Do not edit: change the Rust type of crates/lcl/src/transaction/proposal.rs and run `pnpm contracts`.

/**
 * One change of a document.
 *
 * A path is made of segments joined by `/`. In a mapping, a segment is a key. In a list, it
 * is the name of an item (its `id`, or for an appearance its entity or relation, or for a
 * list of names the name itself), or `#n` for the item at position `n`, counted from 1.
 *
 * This interface was referenced by `Proposal`'s JSON-Schema
 * via the `definition` "Operation".
 */
export type Operation =
  | {
      op: "set";
      /**
       * What to change, such as `model/entities/pod/title`.
       */
      path: string;
      /**
       * The new value.
       */
      value:
        | {
            text: string;
          }
        | {
            source: string;
          }
        | {
            written: string;
          };
    }
  | {
      op: "add";
      /**
       * The list, such as `model/entities`.
       */
      path: string;
      /**
       * Where it goes, counted from 1; at the end when absent.
       */
      position?: number | null;
      /**
       * The item.
       */
      value:
        | {
            text: string;
          }
        | {
            source: string;
          }
        | {
            written: string;
          };
    }
  | {
      op: "remove";
      /**
       * What to remove.
       */
      path: string;
    }
  | {
      op: "move";
      /**
       * The item.
       */
      path: string;
      /**
       * Where it goes, counted from 1; at the end when absent.
       */
      position?: number | null;
      /**
       * The list it goes to.
       */
      to: string;
    }
  | {
      /**
       * The identifier it has.
       */
      from: string;
      op: "rename";
      /**
       * The identifier it takes.
       */
      to: string;
    }
  | {
      /**
       * The byte, or the unit, after the last one replaced.
       */
      end: number;
      op: "splice";
      /**
       * The first byte replaced, or the first unit of UTF-16 when the transaction counts
       * in units ([`Options::utf16`]).
       */
      start: number;
      /**
       * The text put in their place.
       */
      text: string;
    };
/**
 * A value an operation writes.
 *
 * This interface was referenced by `Proposal`'s JSON-Schema
 * via the `definition` "Value".
 */
export type Value =
  | {
      text: string;
    }
  | {
      source: string;
    }
  | {
      written: string;
    };

/**
 * A transaction proposed for a document, with what a person needs to accept it safely.
 *
 * Unknown keys are refused, as in a document, so that nothing a proposal says is silently
 * ignored.
 */
export interface Proposal {
  /**
   * The SHA-256 of the document's bytes that the operations were written against, in
   * lowercase hexadecimal. A document whose bytes differ is not changed.
   */
  digest: string;
  /**
   * The document the operations change, from the folder that holds `proposals/`, with `/`.
   */
  document: string;
  /**
   * The operations, applied in order, whole or not at all.
   */
  operations: Operation[];
  /**
   * The SHA-256 of the document's bytes after the operations, in lowercase hexadecimal.
   */
  result: string;
  /**
   * What the change does, in the agent's words: one sentence, at most [`MOST_SUMMARY`]
   * characters, with no control character.
   */
  summary: string;
  /**
   * The version of this form, [`VERSION`].
   */
  version: number;
}
