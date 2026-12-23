import test from 'node:test';
import assert from 'node:assert';
import { lastPosition, lembrarPorUltimo, recentes } from '../src/app/core/recentes.ts';

test('reopening an old project makes it the most recent, also after a reload', () => {
  const saved = { loja: 'dotnet/2', api: 'python/1' }; // same format as before this change
  assert.deepEqual(recentes(saved), ['api', 'loja']);
  const m = JSON.parse(JSON.stringify(lembrarPorUltimo(saved, 'loja', 'dotnet/3')));
  assert.deepEqual(recentes(m), ['loja', 'api']);
  assert.deepEqual(m, { api: 'python/1', loja: 'dotnet/3' });
});

test('lastPosition: damaged data or an odd project id gives no position instead of an error', () => {
  assert.deepEqual(lastPosition({ loja: 'dotnet/3' }, 'loja'), ['dotnet', 3]);
  for (const v of [5, null, {}, [], true]) assert.ok(Number.isNaN(lastPosition({ loja: v } as never, 'loja')[1]));
  for (const id of ['constructor', '__proto__', 'missing']) assert.ok(Number.isNaN(lastPosition({}, id)[1]));
});
