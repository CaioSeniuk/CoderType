import test from 'node:test';
import assert from 'node:assert';
import { lembrarPorUltimo, recentes } from '../src/app/core/recentes.ts';

test('reopening an old project makes it the most recent, also after a reload', () => {
  const saved = { loja: 'dotnet/2', api: 'python/1' }; // same format as before this change
  assert.deepEqual(recentes(saved), ['api', 'loja']);
  const m = JSON.parse(JSON.stringify(lembrarPorUltimo(saved, 'loja', 'dotnet/3')));
  assert.deepEqual(recentes(m), ['loja', 'api']);
  assert.deepEqual(m, { api: 'python/1', loja: 'dotnet/3' });
});
