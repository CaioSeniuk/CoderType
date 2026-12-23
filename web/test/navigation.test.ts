import test from 'node:test';
import assert from 'node:assert';
import { markFile, nextStep, prevStep } from '../src/app/project/navigation.ts';

const step = { title: 't' };
const p = {
  id: 'loja',
  stacks: [
    { id: 'a', steps: [step, step] },
    { id: 'b', steps: [step, step, step] }
  ]
} as never;

test('nextStep: step N of every track, then step N + 1; a shorter track is skipped; then the end', () => {
  const walk = [];
  for (let r: any = ['/projeto', 'loja', 'a', 1]; r; r = nextStep(p, r[2] === 'a' ? 0 : 1, r[3] - 1)) walk.push(r[2] + r[3]);
  assert.deepEqual(walk, ['a1', 'b1', 'a2', 'b2', 'b3']);
  assert.deepEqual(nextStep(p, 0, 0), ['/projeto', 'loja', 'b', 1]);
});

test('prevStep: the same way back, then the start', () => {
  assert.deepEqual(prevStep(p, 0, 1), ['/projeto', 'loja', 'b', 1]);
  assert.deepEqual(prevStep(p, 1, 2), ['/projeto', 'loja', 'b', 2]);
  assert.equal(prevStep(p, 0, 0), null);
});

test('a step already done can be left even with empty editors (#5)', async () => {
  const { canAdvance } = await import('../src/app/project/navigation.ts');
  assert.equal(canAdvance(true, true), true);
  assert.equal(canAdvance(false, true), false);
  assert.equal(canAdvance(false, false), true);
});

test('a file broken after being right no longer counts for finishing the step', () => {
  const done = markFile(markFile([], 0, true), 0, false); // file 0 right, then broken
  assert.deepEqual(markFile(done, 1, true), [1]); // finishing file 1 leaves file 0 pending
  assert.deepEqual(markFile([0], 0, true), [0]); // no duplicates
});
