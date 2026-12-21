import test from 'node:test';
import assert from 'node:assert';
import { comparar } from '../src/app/project/comparar.ts';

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
