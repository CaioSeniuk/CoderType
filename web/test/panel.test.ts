import { test } from 'node:test';
import assert from 'node:assert';
import { panelWidth } from '../src/app/project/panel.ts';

test('the side panel never gets narrower than its minimum, even in a narrow window (#10)', () => {
  assert.equal(panelWidth(300, 1400), 300);
  assert.equal(panelWidth(100, 1400), 220);
  assert.equal(panelWidth(900, 1400), 800);
  assert.equal(panelWidth(300, 700), 220);
});
