import type { Project } from '../core/models';

type Route = (string | number)[];

// Step 1 of every track, then step 2 of every track... Lessons are written, compiled and downloaded in this order.
const courseOrder = (p: Project): Route[] =>
  Array.from({ length: Math.max(...p.stacks.map(st => st.steps.length)) }, (_, i) =>
    p.stacks.filter(st => i < st.steps.length).map(st => ['/projeto', p.id, st.id, i + 1])).flat();

const neighbor = (p: Project, t: number, s: number, distance: number): Route | null => {
  const order = courseOrder(p);
  return order[order.findIndex(([, , id, n]) => id === p.stacks[t].id && n === s + 1) + distance] ?? null;
};

/** Route of the step after (or before) step s (0-based) of track t. */
export const nextStep = (p: Project, t: number, s: number): Route | null => neighbor(p, t, s, 1);
export const prevStep = (p: Project, t: number, s: number): Route | null => neighbor(p, t, s, -1);

/** "Next step" needs the files typed right, now or when the step was marked done (its drafts are cleared then). */
export const canAdvance = (stepDone: boolean, hasErrors: boolean): boolean => stepDone || !hasErrors;

/** Files of the step typed right: a file broken again leaves the list, so it blocks the step. */
export const markFile = (done: number[], file: number, right: boolean): number[] =>
  right ? [...new Set([...done, file])] : done.filter(i => i !== file);
