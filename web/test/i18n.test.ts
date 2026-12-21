import test from 'node:test';
import assert from 'node:assert';
import { pickIn, titleKey, translate } from '../src/app/core/i18n.ts';

test('translate fills params in both languages', () => {
  assert.equal(translate('en', 'project.done', { n: 2, total: 5 }), '✓ 2/5 steps');
  assert.equal(translate('pt-BR', 'project.done', { n: 2, total: 5 }), '✓ 2/5 etapas');
});

test('pickIn: plain string as is, { en, pt-BR } by language, falls back to the other one', () => {
  assert.equal(pickIn('en', 'Olá'), 'Olá');
  assert.equal(pickIn('en', { en: 'Hi', 'pt-BR': 'Oi' }), 'Hi');
  assert.equal(pickIn('pt-BR', { en: 'Hi', 'pt-BR': 'Oi' }), 'Oi');
  assert.equal(pickIn('pt-BR', { en: 'Hi' }), 'Hi');
  assert.equal(pickIn('en', undefined), '');
});

test('titleKey keeps the pt-BR title as identity so saved progress survives translation', () => {
  assert.equal(titleKey('Variáveis'), 'Variáveis');
  assert.equal(titleKey({ en: 'Variables', 'pt-BR': 'Variáveis' }), 'Variáveis');
  assert.equal(titleKey({ en: 'Variables' }), 'Variables');
});
