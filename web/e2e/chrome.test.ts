import test from 'node:test';
import assert from 'node:assert';
import { chmodSync, mkdirSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { startChrome } from './chrome.ts';

test('a profile folder that cannot be deleted does not fail the run', { skip: process.getuid?.() === 0 && 'root deletes any folder' }, async () => {
  const chrome = await startChrome(), locked = join(chrome.profile, 'locked');
  mkdirSync(locked);
  writeFileSync(join(locked, 'file'), 'x');
  chmodSync(locked, 0o500);
  try {
    await assert.doesNotReject(chrome.stop());
  } finally {
    chmodSync(locked, 0o700);
    await chrome.stop(); // now the folder can go
  }
});
