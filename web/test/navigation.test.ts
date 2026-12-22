import test from 'node:test';
import assert from 'node:assert';
import { nextStep, prevStep } from '../src/app/project/navigation.ts';

const step = { title: 't' };
const p = {
  id: 'loja',
  stacks: [
    { id: 'a', steps: [step, step] },
    { id: 'b', steps: [step, step, step] }
  ]
} as never;

test('nextStep: same track, then first step of the next track, then end', () => {
  assert.deepEqual(nextStep(p, 0, 0), ['/projeto', 'loja', 'a', 2]);
  assert.deepEqual(nextStep(p, 0, 1), ['/projeto', 'loja', 'b', 1]);
  assert.equal(nextStep(p, 1, 2), null);
});

test('prevStep: same track, then last step of the previous track, then start', () => {
  assert.deepEqual(prevStep(p, 1, 1), ['/projeto', 'loja', 'b', 1]);
  assert.deepEqual(prevStep(p, 1, 0), ['/projeto', 'loja', 'a', 2]);
  assert.equal(prevStep(p, 0, 0), null);
});

test('a step already done can be left even with empty editors (#5)', async () => {
  const { canAdvance } = await import('../src/app/project/navigation.ts');
  assert.equal(canAdvance(true, true), true);
  assert.equal(canAdvance(false, true), false);
  assert.equal(canAdvance(false, false), true);
});
