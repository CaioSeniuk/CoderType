import test from 'node:test';
import assert from 'node:assert';
import { openStep, stepNumber } from '../src/app/core/etapas.ts';

const has = (...ns: number[]) => (n: number) => ns.includes(n);

test('a step opens only after the previous one of its track is finished', () => {
  assert.equal(openStep(1, has(), has()), 1); // any track can be started
  assert.equal(openStep(3, has(), has()), 1); // skipping goes back to the first unfinished step
  assert.equal(openStep(3, has(1, 2), has()), 3);
  assert.equal(openStep(5, has(1, 2), has()), 3);
});

test('steps already finished or started stay open, so earlier progress is not lost', () => {
  assert.equal(openStep(4, has(4), has()), 4);
  assert.equal(openStep(5, has(4), has()), 5);
  assert.equal(openStep(7, has(), has(7)), 7);
});

test('stepNumber: any typed address becomes a whole step of the track', () => {
  const at = (typed: string) => stepNumber(typed, 11);
  assert.deepEqual(['2', '2.5', '0', '-1', 'abc', '', '99', 'Infinity', '03'].map(at), [2, 2, 1, 1, 1, 1, 11, 11, 3]);
});
