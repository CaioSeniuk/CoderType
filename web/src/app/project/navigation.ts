import type { Project } from '../core/models';

type Route = (string | number)[];

// Route of the step after step s (0-based) of track t; at the end of a track it moves to the next track.
export function nextStep(p: Project, t: number, s: number): Route | null {
  const st = p.stacks[t];
  if (s < st.steps.length - 1) return ['/projeto', p.id, st.id, s + 2];
  const next = p.stacks[t + 1];
  return next ? ['/projeto', p.id, next.id, 1] : null;
}

// Route of the step before; at the start of a track it moves to the last step of the previous track.
export function prevStep(p: Project, t: number, s: number): Route | null {
  const st = p.stacks[t];
  if (s > 0) return ['/projeto', p.id, st.id, s];
  const prev = p.stacks[t - 1];
  return prev ? ['/projeto', p.id, prev.id, prev.steps.length] : null;
}

/** "Next step" needs the files typed right, now or when the step was marked done (its drafts are cleared then). */
export const canAdvance = (stepDone: boolean, hasErrors: boolean): boolean => stepDone || !hasErrors;
