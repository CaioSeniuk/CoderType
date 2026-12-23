import { test } from 'node:test';
import assert from 'node:assert';
import { readFileSync } from 'node:fs';

const css = readFileSync(new URL('../src/styles.css', import.meta.url), 'utf8');

test('typed characters never merge: ligatures off for code and syntax terms, after every font shorthand (#29)', () => {
  const off = css.indexOf('body :is(.editor-codigo, pre, code, dt) { font-variant-ligatures: none; }');
  assert.ok(off > 0, 'rule covers editor, code and the Syntax tab terms');
  assert.ok(off > css.lastIndexOf('font:'), 'a later `font:` shorthand would reset it');
});

test('focus rings are drawn inside where overflow would clip them (#29)', () => {
  assert.match(css, /\.idioma button:focus-visible, :is\(\.arvore, \.menu \.lista\) :is\(a, button, summary\):focus-visible \{[^}]*outline-offset: -2px/);
});

test('long code lines wrap instead of being cut, and the hidden field does not wrap (arrow keys move by line)', () => {
  const editor = readFileSync(new URL('../src/app/project/typing-editor.ts', import.meta.url), 'utf8');
  assert.match(css, /\.linha code \{[^}]*white-space: break-spaces;[^}]*overflow-wrap: anywhere;/);
  assert.match(editor, /<textarea #entrada wrap="off"/);
  assert.ok(!editor.includes('<span class="cur"> </span>'), 'Angular drops a plain space, hiding the caret at the end of the file');
});
