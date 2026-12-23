import test from 'node:test';
import assert from 'node:assert';
import { comparar, resumo, wrongRange } from '../src/app/project/comparar.ts';

const alvo = 'class A\n{\n    int x;\n}';

test('código igual (ou só com espaço/linha no fim): sem erros', () => {
  assert.deepEqual(comparar(alvo, alvo), []);
  assert.deepEqual(comparar(alvo + '\n\n  ', alvo), []);
});

test('linha faltando no fim: aponta a linha e diz que falta escrever', () => {
  const e = comparar('class A\n{\n    int x;', alvo);
  assert.equal(e.length, 1);
  assert.equal(e[0].linha, 4);
  assert.equal(e[0].dica, 'diff.missingLine');
});

test('linha a mais: pede para apagar', () => {
  const e = comparar(alvo + '\nlixo', alvo);
  assert.equal(e.length, 1);
  assert.equal(e[0].dica, 'diff.extraLine');
});

test('recuo errado: avisa quantos espaços são esperados', () => {
  const e = comparar('class A\n{\n  int x;\n}', alvo);
  assert.equal(e.length, 1);
  assert.equal(e[0].linha, 3);
  assert.equal(e[0].dica, 'diff.indent');
  assert.deepEqual(e[0].params, { want: 4, have: 2 });
});

test('maiúscula errada: dica de maiúscula/minúscula', () => {
  const e = comparar('Class A\n{\n    int x;\n}', alvo);
  assert.equal(e[0].linha, 1);
  assert.equal(e[0].dica, 'diff.case');
});

test('nada digitado: todas as linhas faltam', () => {
  assert.equal(comparar('', alvo).length, 4);
});

test('resumo: a line still being typed is not an error', () => {
  assert.deepEqual(resumo('', alvo), { certas: 0, faltam: [1, 4] });
  assert.deepEqual(resumo('class A\n{\n    in', alvo), { certas: 2, faltam: [3, 4] });
  assert.deepEqual(resumo('class A\n{\n    ', alvo), { certas: 2, faltam: [3, 4] }); // only the indentation
  assert.deepEqual(resumo('class A\n', alvo), { certas: 1, faltam: [2, 4] });
});

test('resumo: wrong text shows at once, a half line only after moving on', () => {
  const now = resumo('class A\n{\n    imt', alvo);
  assert.equal(now.certas, 2);
  assert.deepEqual([now.erro?.linha, now.erro?.dica, now.faltam], [3, 'diff.column', undefined]);
  assert.equal(resumo('class A\n{\n    in\n}', alvo).erro?.dica, 'diff.incomplete');
  assert.equal(resumo(alvo + '\nlixo', alvo).erro?.dica, 'diff.extraLine');
});

test('resumo: complete file has nothing left', () => {
  assert.deepEqual(resumo(alvo + '\n', alvo), { certas: 4 });
});

test('wrongRange: from the first different character to the end of that line', () => {
  const marked = (typed: string) => typed.slice(...wrongRange(typed, resumo(typed, alvo).erro));
  assert.equal(marked('class A\n{\n    imt x'), 'mt x');
  assert.equal(marked('clasz A\n{'), 'z A');
  assert.equal(marked(alvo + '\nlixo'), 'lixo');
  assert.equal(marked('class A\n{'), '');
});
