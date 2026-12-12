// The queue that records the tiles of the showroom one at a time. The browser calls back every
// tile that comes near the screen in one task, and recording is synchronous, so a fast scroll
// used to record several tiles in one long task and freeze the page for up to half a second.
// The queue gives the browser a turn before each job, so the longest freeze is the slowest
// single tile, or MathJax starting once.

/** A job of the queue: a tile to record. It may wait, as the first formula waits for MathJax. */
export type Job = () => unknown;

/** What the queue waits for before each job: by default, one turn of the event loop. */
export type Turn = () => Promise<void>;

/** One turn of the event loop, so that the browser can paint and answer input in between. */
export const nextTurn: Turn = () => new Promise<void>((resolve) => setTimeout(resolve, 0));

/**
 * A queue that runs its jobs in the order they come, each in a task of its own after `turn`,
 * waiting for a job that returns a promise before the next starts. A job that throws or
 * rejects is reported on the console, and the queue goes on.
 *
 * @example
 * const enqueue = oneAtATime();
 * enqueue(() => record(first.construct));
 * enqueue(() => record(second.construct)); // runs in a later task than the first
 */
export function oneAtATime(turn: Turn = nextTurn): (job: Job) => void {
  const waiting: Job[] = [];
  let running = false;
  const drain = async (): Promise<void> => {
    running = true;
    while (waiting.length > 0) {
      await turn();
      const job = waiting.shift() as Job;
      try {
        await job();
      } catch (error) {
        console.error(error);
      }
    }
    running = false;
  };
  return (job) => {
    waiting.push(job);
    if (!running) void drain();
  };
}
