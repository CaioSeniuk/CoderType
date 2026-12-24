// What only a browser can show. Needs the production build first: npm run build
import { after, afterEach, before, beforeEach, test } from 'node:test';
import assert from 'node:assert';
import { createServer, type Server } from 'node:http';
import { existsSync, readFileSync } from 'node:fs';
import type { AddressInfo } from 'node:net';
import { extname, join } from 'node:path';
import { startChrome } from './chrome.ts';

const step = (title: string, ...paths: string[]) => ({
  title, why: 'w', explain: 'e', checkpoint: 'c', syntax: [], files: paths.map(path => ({ path, code: `let ${title};\nend` }))
});
const project = {
  id: 'p', name: 'P', resumo: 'r', description: 'd',
  stacks: [
    { id: 'a', name: 'A', area: 'X', steps: [step('a1', 'src/one.ts', 'app/[id]/two.ts'), step('a2', 'src/three.ts'), step('a3', 'src/four.ts')] },
    { id: 'b', name: 'B', area: 'X', steps: [step('b1', 'src/five.ts'), step('b2', 'src/six.ts')] }
  ]
};

const site = join(import.meta.dirname, '../dist/web/browser');
const types: Record<string, string> = { '.js': 'text/javascript', '.css': 'text/css', '.svg': 'image/svg+xml', '.woff2': 'font/woff2' };
let server: Server, base: string, chrome: Awaited<ReturnType<typeof startChrome>>;
type Tab = Awaited<ReturnType<typeof chrome.tab>>;
let tabs: Tab[] = [], page: Tab;

const newTab = async () => { const t = await chrome.tab(base + '/'); tabs.push(t); await t.until(`!!document.querySelector('app-typing-editor')`); return t; };
const write = (t: Tab, text: string) => t.run(`(() => {
  const field = document.querySelector('textarea');
  field.value = ${JSON.stringify(text)};
  field.setSelectionRange(field.value.length, field.value.length);
  field.dispatchEvent(new Event('input'));
})()`);
const click = (t: Tab, selector: string, text = '') =>
  t.run(`[...document.querySelectorAll(${JSON.stringify(selector)})].find(e => e.innerText.includes(${JSON.stringify(text)})).click()`);
const at = (t: Tab, path: string) => t.until(`location.pathname === ${JSON.stringify(path)}`);
const saved = (t: Tab, key: string) => t.run(`JSON.parse(localStorage.getItem(${JSON.stringify(key)}))`);
const finish = async (t: Tab, title: string) => { await write(t, `let ${title};\nend`); await t.until(`!!document.querySelector('.passo.feito')`); };

before(async () => {
  assert.ok(existsSync(join(site, 'index.html')), 'run "npm run build" first');
  server = createServer((req, res) => {
    if (req.url === '/api/projects') return void res.setHeader('Content-Type', 'application/json').end(JSON.stringify([project]));
    const file = join(site, req.url!), known = extname(file) in types && existsSync(file);
    res.setHeader('Content-Type', known ? types[extname(file)] : 'text/html').end(readFileSync(known ? file : join(site, 'index.html')));
  });
  await new Promise<void>(r => server.listen(0, '127.0.0.1', r));
  base = 'http://127.0.0.1:' + (server.address() as AddressInfo).port;
  chrome = await startChrome();
});
after(async () => { server?.close(); server?.closeAllConnections(); await chrome?.stop(); }); // an open server would keep the run alive
beforeEach(async () => { page = await newTab(); await page.run(`localStorage.clear(); localStorage.setItem('lang', 'en')`); });
afterEach(async () => { for (const t of tabs) await t.close(); tabs = []; });

test('text cannot be pasted or dropped into the editor', async () => {
  await page.open('/projeto/p/a/1');
  for (const event of [`new ClipboardEvent('paste', { cancelable: true })`, `new DragEvent('drop', { cancelable: true })`]) {
    assert.equal(await page.run(`document.querySelector('textarea').dispatchEvent(${event})`), false, event);
  }
});

test('the tree lists every file, opens another file of the step and refuses a locked one', async () => {
  await page.open('/projeto/p/a/1');
  await page.until(`[...document.querySelectorAll('.arq')].some(e => e.innerText.includes('two.ts'))`);
  await click(page, '.arq', 'two.ts');
  await page.until(`document.querySelector('.ide .aba').innerText.includes('two.ts')`);
  await click(page, '.arq', 'three.ts');
  assert.equal(await page.run(`location.pathname`), '/projeto/p/a/1');
});

test('"Next step" needs every file, then follows the course order, and home resumes there', async () => {
  await page.open('/projeto/p/a/1');
  await write(page, 'let a1;\nend');
  await click(page, '.painel .primario');
  await page.until(`document.querySelector('.verificacao h3').innerText.includes('Finish')`);
  assert.equal(await page.run(`location.pathname`), '/projeto/p/a/1');
  await click(page, '.painel button', 'Next file');
  await page.until(`document.querySelector('.ide .aba').innerText.includes('two.ts')`);
  for (const [title, next] of [['a1', '/projeto/p/b/1'], ['b1', '/projeto/p/a/2'], ['a2', '/projeto/p/b/2'], ['b2', '/projeto/p/a/3']]) {
    await finish(page, title);
    await click(page, '.painel .primario');
    await at(page, next);
    await page.until(`document.querySelector('textarea').value === '' && !document.querySelector('.passo.feito')`);
  }
  assert.deepEqual(await saved(page, 'ultima'), { p: 'a/3' });
  await page.open('/');
  assert.equal(await page.run(`document.querySelector('.destaque').getAttribute('href')`), '/projeto/p/a/3');
});

test('a typed address of a locked step opens the first unfinished one', async () => {
  await page.open('/projeto/p/a/3');
  await at(page, '/projeto/p/a/1');
});

test('two tabs keep the progress of each other', async () => {
  const other = await newTab();
  await page.open('/projeto/p/b/1');
  await other.open('/projeto/p/b/1');
  await finish(page, 'b1');
  await page.open('/projeto/p/b/2');
  await finish(page, 'b2');
  await finish(other, 'b1');
  assert.deepEqual(Object.keys(await saved(page, 'done')).sort(), ['p|b|b1', 'p|b|b2']);
});

test('when the browser cannot save, the learner is told and the typed text is kept', async () => {
  await page.open('/projeto/p/b/1');
  await write(page, 'let b1;\nen');
  await page.run(`for (let size = 1 << 22, i = 0; size >= 1;) try { localStorage.setItem('fill' + i, 'x'.repeat(size)); i++; } catch { size >>= 1; }`);
  await finish(page, 'b1');
  assert.match(await page.run(`document.querySelector('.status').innerText`), /Not saved/);
  await page.run(`Object.keys(localStorage).filter(k => k.startsWith('fill')).forEach(k => localStorage.removeItem(k))`);
  await page.open('/projeto/p/b/1');
  assert.match(await page.run(`document.querySelector('textarea').value`), /^let b1;\nen/); // the last letter may still fit
  await finish(page, 'b1');
  assert.match(await page.run(`document.querySelector('.status').innerText`), /Saved in this browser/);
});
