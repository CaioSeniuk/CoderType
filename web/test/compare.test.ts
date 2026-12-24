import test from 'node:test';
import assert from 'node:assert';
import { comparar, resumo, wrongRange } from '../src/app/project/comparar.ts';

const target = 'class A\n{\n    int x;\n}';

test('same code (or only extra spaces and lines at the end): no errors', () => {
  assert.deepEqual(comparar(target, target), []);
  assert.deepEqual(comparar(target + '\n\n  ', target), []);
});

test('a missing last line: points to it and says it is still to be written', () => {
  const e = comparar('class A\n{\n    int x;', target);
  assert.equal(e.length, 1);
  assert.equal(e[0].linha, 4);
  assert.equal(e[0].dica, 'diff.missingLine');
});

test('an extra line: asks to delete it', () => {
  const e = comparar(target + '\njunk', target);
  assert.equal(e.length, 1);
  assert.equal(e[0].dica, 'diff.extraLine');
});

test('wrong indentation: says how many spaces are expected', () => {
  const e = comparar('class A\n{\n  int x;\n}', target);
  assert.equal(e.length, 1);
  assert.equal(e[0].linha, 3);
  assert.equal(e[0].dica, 'diff.indent');
  assert.deepEqual(e[0].params, { want: 4, have: 2 });
});

test('wrong capital letter: gives the upper/lower case hint', () => {
  const e = comparar('Class A\n{\n    int x;\n}', target);
  assert.equal(e[0].linha, 1);
  assert.equal(e[0].dica, 'diff.case');
});

test('nothing typed: every line is missing', () => {
  assert.equal(comparar('', target).length, 4);
});

test('resumo: a line still being typed is not an error', () => {
  assert.deepEqual(resumo('', target), { certas: 0, faltam: [1, 4] });
  assert.deepEqual(resumo('class A\n{\n    in', target), { certas: 2, faltam: [3, 4] });
  assert.deepEqual(resumo('class A\n{\n    ', target), { certas: 2, faltam: [3, 4] }); // only the indentation
  assert.deepEqual(resumo('class A\n', target), { certas: 1, faltam: [2, 4] });
});

test('resumo: wrong text shows at once, a half line only after moving on', () => {
  const now = resumo('class A\n{\n    imt', target);
  assert.equal(now.certas, 2);
  assert.deepEqual([now.erro?.linha, now.erro?.dica, now.faltam], [3, 'diff.column', undefined]);
  assert.equal(resumo('class A\n{\n    in\n}', target).erro?.dica, 'diff.incomplete');
  assert.equal(resumo(target + '\njunk', target).erro?.dica, 'diff.extraLine');
});

test('resumo: complete file has nothing left', () => {
  assert.deepEqual(resumo(target + '\n', target), { certas: 4 });
});

test('wrongRange: from the first different character to the end of that line', () => {
  const marked = (typed: string) => typed.slice(...wrongRange(typed, resumo(typed, target).erro));
  assert.equal(marked('class A\n{\n    imt x'), 'mt x');
  assert.equal(marked('clasz A\n{'), 'z A');
  assert.equal(marked(target + '\njunk'), 'junk');
  assert.equal(marked('class A\n{'), '');
});
