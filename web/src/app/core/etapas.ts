/** Step number from the address, always a whole step of the track ("2.5", "abc" and "99" are typed by hand). */
export const stepNumber = (typed: string, total: number): number =>
  Math.min(Math.max(1, Math.trunc(+typed) || 1), Math.max(1, total));

/** Step to show when step n (1-based) of a track is asked for: n itself if it is open, else the first unfinished one.
    Open: the first, any finished or started one, and the one after a finished step. */
export function openStep(n: number, finished: (n: number) => boolean, started: (n: number) => boolean): number {
  if (n === 1 || finished(n) || started(n) || finished(n - 1)) return n;
  let first = 1;
  while (finished(first)) first++;
  return first;
}
