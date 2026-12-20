import test from 'node:test';
import assert from 'node:assert';
import { aoFechar, aoQuebrar } from '../src/app/project/indentar.ts';

test('Enter mantém o recuo da linha atual', () => {
  assert.equal(aoQuebrar('class A'), '\n');
  assert.equal(aoQuebrar('class A\n{\n    int x;'), '\n    ');
});

test('Enter depois de { ( [ ou : aumenta um nível', () => {
  assert.equal(aoQuebrar('class A\n{'), '\n    ');
  assert.equal(aoQuebrar('    if (x) {  '), '\n        ');
  assert.equal(aoQuebrar('    case 1:'), '\n        ');
});

test('fechar numa linha só de espaços tira um nível; com texto antes, nada', () => {
  assert.equal(aoFechar('{\n        '), 4);
  assert.equal(aoFechar('{\n'), 0);
  assert.equal(aoFechar('    int x = f('), 0);
});
