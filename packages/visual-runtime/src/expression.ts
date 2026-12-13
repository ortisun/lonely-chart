import type { Binding, Expression, PropertyValue, Signal } from "@lonely-chart/contracts";

/**
 * How deep a tree of an expression may nest before the runtime gives up on it. The compiler
 * refuses an expression of more than 1,000 parts, so no tree it writes is deeper; a plan that
 * reaches the player without the compiler, through `?plan=`, could nest deeper, and the
 * runtime keeps its own bound (design 9, decision 11).
 */
export const MAX_TREE_DEPTH = 1024;

/** Whether a value of the plan is a binding: an expression as written and its tree. */
export function isBinding(value: PropertyValue | undefined): value is Binding {
  return typeof value === "object" && value !== null && !Array.isArray(value) && "tree" in value;
}

/**
 * A tree of an expression written as a program for a stack, in the order its values are
 * worked out: each number of `code` is an operation, followed by its operand when it has
 * one. A flat program is evaluated in one loop, without a call for each part of the tree.
 */
interface Program {
  readonly code: Int32Array;
  readonly numbers: Float64Array;
  readonly signals: readonly string[];
  /** The most values on the stack at once. */
  readonly height: number;
}

/** The operations of a {@link Program}. `NUMBER` and `SIGNAL` take the index of their value; `MAX` and `MIN` the count of their values. */
const NUMBER = 0;
const SIGNAL = 1;
const ADD = 2;
const SUBTRACT = 3;
const MULTIPLY = 4;
const DIVIDE = 5;
const REMAINDER = 6;
const POWER = 7;
const NEGATE = 8;
const LESS = 9;
const LESS_OR_EQUAL = 10;
const GREATER = 11;
const GREATER_OR_EQUAL = 12;
const EQUAL = 13;
const NOT_EQUAL = 14;
const ABS = 15;
const ATAN2 = 16;
const CEIL = 17;
const CLAMP = 18;
const COS = 19;
const EXP = 20;
const FLOOR = 21;
const IF = 22;
const LERP = 23;
const LN = 24;
const MAX = 25;
const MIN = 26;
const ROUND = 27;
const SIN = 28;
const SQRT = 29;
const TAN = 30;

/** The operation of each `op` of a tree, with the number of values it takes; `MAX` and `MIN` take any number. */
const OPERATIONS: Readonly<Record<string, readonly [number, number]>> = {
  "+": [ADD, 2],
  "-": [SUBTRACT, 2],
  "*": [MULTIPLY, 2],
  "/": [DIVIDE, 2],
  "%": [REMAINDER, 2],
  "^": [POWER, 2],
  neg: [NEGATE, 1],
  "<": [LESS, 2],
  "<=": [LESS_OR_EQUAL, 2],
  ">": [GREATER, 2],
  ">=": [GREATER_OR_EQUAL, 2],
  "==": [EQUAL, 2],
  "!=": [NOT_EQUAL, 2],
  abs: [ABS, 1],
  atan2: [ATAN2, 2],
  ceil: [CEIL, 1],
  clamp: [CLAMP, 3],
  cos: [COS, 1],
  exp: [EXP, 1],
  floor: [FLOOR, 1],
  if: [IF, 3],
  lerp: [LERP, 3],
  ln: [LN, 1],
  max: [MAX, -1],
  min: [MIN, -1],
  round: [ROUND, 1],
  sin: [SIN, 1],
  sqrt: [SQRT, 1],
  tan: [TAN, 1],
};

/** The program of each tree evaluated so far, so a tree is written as one only once; `null` for a tree the runtime cannot evaluate. */
const programs = new WeakMap<Expression, Program | null>();

/**
 * Evaluate the tree of an expression, as `lcl::expression::evaluate` does in Rust: `read`
 * gives the value of a signal. A comparison gives 1 when it holds and 0 when it does not; an
 * operator the runtime does not know, a call given the wrong number of values, or a tree
 * deeper than {@link MAX_TREE_DEPTH}, gives a value that is not a number. The tree is
 * written as a program the first time, and the program is kept for the next frame.
 *
 * @example
 * evaluate({ op: "+", args: [{ number: 960 }, { op: "*", args: [{ signal: "h" }, { number: 100 }] }] }, () => 0.5); // 1010
 * evaluate({ op: "round", args: [{ number: -2.5 }] }, () => 0); // -2
 */
export function evaluate(tree: Expression, read: (signal: string) => number): number {
  let program = programs.get(tree);
  if (program === undefined) {
    program = written(tree);
    programs.set(tree, program);
  }
  return program ? run(program, read) : Number.NaN;
}

function written(tree: Expression): Program | null {
  const code: number[] = [];
  const numbers: number[] = [];
  const signals: string[] = [];
  let height = 0;
  let deepest = 0;
  const write = (part: Expression, depth: number): boolean => {
    if (depth > MAX_TREE_DEPTH) return false;
    if ("number" in part) {
      code.push(NUMBER, numbers.length);
      numbers.push(part.number);
      height += 1;
    } else if ("signal" in part) {
      code.push(SIGNAL, signals.length);
      signals.push(part.signal);
      height += 1;
    } else {
      const operation = OPERATIONS[part.op];
      if (!operation) return false;
      const [op, takes] = operation;
      const count = part.args.length;
      if (takes >= 0 ? count !== takes : count < 2) return false;
      for (const arg of part.args) if (!write(arg, depth + 1)) return false;
      code.push(op);
      if (takes < 0) code.push(count);
      height -= count - 1;
    }
    deepest = Math.max(deepest, height);
    return true;
  };
  if (!write(tree, 0)) return null;
  return { code: Int32Array.from(code), numbers: Float64Array.from(numbers), signals, height: deepest };
}

function run(program: Program, read: (signal: string) => number): number {
  const { code, numbers, signals } = program;
  const stack = new Float64Array(program.height);
  let top = -1;
  for (let at = 0; at < code.length; at += 1) {
    switch (code[at]) {
      case NUMBER:
        stack[++top] = numbers[code[++at] as number] as number;
        break;
      case SIGNAL:
        stack[++top] = read(signals[code[++at] as number] as string);
        break;
      case ADD:
        stack[top - 1] = (stack[top - 1] as number) + (stack[top--] as number);
        break;
      case SUBTRACT:
        stack[top - 1] = (stack[top - 1] as number) - (stack[top--] as number);
        break;
      case MULTIPLY:
        stack[top - 1] = (stack[top - 1] as number) * (stack[top--] as number);
        break;
      case DIVIDE:
        stack[top - 1] = (stack[top - 1] as number) / (stack[top--] as number);
        break;
      case REMAINDER:
        stack[top - 1] = (stack[top - 1] as number) % (stack[top--] as number);
        break;
      case POWER:
        stack[top - 1] = (stack[top - 1] as number) ** (stack[top--] as number);
        break;
      case NEGATE:
        stack[top] = -(stack[top] as number);
        break;
      case LESS:
        stack[top - 1] = (stack[top - 1] as number) < (stack[top--] as number) ? 1 : 0;
        break;
      case LESS_OR_EQUAL:
        stack[top - 1] = (stack[top - 1] as number) <= (stack[top--] as number) ? 1 : 0;
        break;
      case GREATER:
        stack[top - 1] = (stack[top - 1] as number) > (stack[top--] as number) ? 1 : 0;
        break;
      case GREATER_OR_EQUAL:
        stack[top - 1] = (stack[top - 1] as number) >= (stack[top--] as number) ? 1 : 0;
        break;
      case EQUAL:
        stack[top - 1] = (stack[top - 1] as number) === (stack[top--] as number) ? 1 : 0;
        break;
      case NOT_EQUAL:
        stack[top - 1] = (stack[top - 1] as number) !== (stack[top--] as number) ? 1 : 0;
        break;
      case ABS:
        stack[top] = Math.abs(stack[top] as number);
        break;
      case ATAN2:
        stack[top - 1] = Math.atan2(stack[top - 1] as number, stack[top--] as number);
        break;
      case CEIL:
        stack[top] = Math.ceil(stack[top] as number);
        break;
      case CLAMP: {
        const highest = stack[top--] as number;
        const lowest = stack[top--] as number;
        stack[top] = Math.min(Math.max(stack[top] as number, lowest), highest);
        break;
      }
      case COS:
        stack[top] = Math.cos(stack[top] as number);
        break;
      case EXP:
        stack[top] = Math.exp(stack[top] as number);
        break;
      case FLOOR:
        stack[top] = Math.floor(stack[top] as number);
        break;
      case IF: {
        // Both values are worked out: an expression has no effect, so only the cost differs.
        const otherwise = stack[top--] as number;
        const then = stack[top--] as number;
        stack[top] = stack[top] === 0 ? otherwise : then;
        break;
      }
      case LERP: {
        const fraction = stack[top--] as number;
        const end = stack[top--] as number;
        const start = stack[top] as number;
        stack[top] = start + (end - start) * fraction;
        break;
      }
      case LN:
        stack[top] = Math.log(stack[top] as number);
        break;
      case MAX:
      case MIN: {
        const largest = code[at] === MAX;
        const count = code[++at] as number;
        let kept = largest ? Number.NEGATIVE_INFINITY : Number.POSITIVE_INFINITY;
        for (let taken = 0; taken < count; taken += 1) {
          const value = stack[top--] as number;
          kept = largest ? Math.max(kept, value) : Math.min(kept, value);
        }
        stack[++top] = kept;
        break;
      }
      case ROUND:
        stack[top] = Math.floor((stack[top] as number) + 0.5);
        break;
      case SIN:
        stack[top] = Math.sin(stack[top] as number);
        break;
      case SQRT:
        stack[top] = Math.sqrt(stack[top] as number);
        break;
      case TAN:
        stack[top] = Math.tan(stack[top] as number);
        break;
    }
  }
  return stack[0] as number;
}

/**
 * The value of every signal at a moment: an input signal takes the value a `set` gave it,
 * otherwise its initial value, 0 when it writes none; a derived signal is its expression of
 * the others, worked out once for the moment. A signal the plan does not declare, or one
 * whose expression reads itself, gives a value that is not a number.
 *
 * @example
 * const read = signalReader([{ id: "h", initial: 1, range: null, value: null }, { id: "twice", initial: null, range: null, value: { expression: "=h * 2", tree: { op: "*", args: [{ signal: "h" }, { number: 2 }] } } }], { h: 0.25 });
 * read("twice"); // 0.5
 */
export function signalReader(signals: readonly Signal[], set: Readonly<Record<string, number>>): (signal: string) => number {
  const declared = new Map(signals.map((signal) => [signal.id, signal]));
  const known = new Map<string, number>();
  const working = new Set<string>();
  const read = (name: string): number => {
    const given = set[name];
    if (given !== undefined) return given;
    const found = known.get(name);
    if (found !== undefined) return found;
    const signal = declared.get(name);
    if (!signal || working.has(name)) return Number.NaN;
    working.add(name);
    const value = signal.value ? evaluate(signal.value.tree, read) : (signal.initial ?? 0);
    working.delete(name);
    known.set(name, value);
    return value;
  };
  return read;
}

/**
 * A value of the plan with each binding worked out by `read`: a number for a binding, the
 * items of a list worked out in turn, and any other value as it is. A binding whose value is
 * not a finite number, as a division by zero gives, becomes `undefined`.
 *
 * @example
 * bound([{ expression: "=h", tree: { signal: "h" } }, 540], () => 960); // [960, 540]
 */
export function bound(value: PropertyValue | undefined, read: (signal: string) => number): PropertyValue | undefined {
  if (isBinding(value)) {
    const worked = evaluate(value.tree, read);
    return Number.isFinite(worked) ? worked : undefined;
  }
  if (Array.isArray(value)) {
    const items = value.map((item) => bound(item, read));
    return items.every((item) => item !== undefined) ? (items as PropertyValue[]) : undefined;
  }
  return value;
}

/** Whether a value of the plan holds a binding, itself or in a list. */
export function holdsBinding(value: PropertyValue | undefined): boolean {
  return isBinding(value) || (Array.isArray(value) && value.some(holdsBinding));
}
