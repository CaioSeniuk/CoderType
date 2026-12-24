const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { cpSync, mkdtempSync, mkdirSync, symlinkSync, writeFileSync, chmodSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

function startServer(port) {
  const root = mkdtempSync(join(tmpdir(), 'coder-srv-'));
  cpSync(join(__dirname, '..', 'dist'), join(root, 'dist'), { recursive: true });
  cpSync(join(__dirname, '..', 'projects'), join(root, 'projects'), { recursive: true });
  symlinkSync(join(__dirname, '..', 'node_modules'), join(root, 'node_modules'));
  mkdirSync(join(root, 'public'));
  writeFileSync(join(root, 'public', 'index.html'), '<h1>ok</h1>');
  writeFileSync(join(root, 'public', 'font.woff2'), 'x');
  writeFileSync(join(root, 'public', 'unreadable.js'), 'x');
  chmodSync(join(root, 'public', 'unreadable.js'), 0o000);
  const proc = spawn('node', [join(root, 'dist', 'server.js')], { env: { ...process.env, PORT: String(port) }, stdio: 'ignore' });
  return proc;
}
const waitFor = async (port) => { for (let i = 0; i < 50; i++) { try { return await fetch(`http://127.0.0.1:${port}/`); } catch { await new Promise(r => setTimeout(r, 100)); } } throw new Error('the server did not start'); };

test('an unreadable file answers 500 and the server stays up', { skip: process.getuid?.() === 0 && 'root reads any file' }, async () => {
  const port = 5300 + Math.floor(Math.random() * 500);
  const proc = startServer(port);
  try {
    await waitFor(port);
    const bad = await fetch(`http://127.0.0.1:${port}/unreadable.js`);
    assert.equal(bad.status, 500);
    const after = await fetch(`http://127.0.0.1:${port}/`);
    assert.equal(after.status, 200);
  } finally { proc.kill(); }
});

test('routes: the API answers JSON, a font has the right type, and a path outside the folder is blocked', async () => {
  const port = 5300 + Math.floor(Math.random() * 500);
  const proc = startServer(port);
  try {
    await waitFor(port);
    const api = await fetch(`http://127.0.0.1:${port}/api/projects`);
    assert.match(api.headers.get('content-type'), /application\/json/);
    assert.ok(Array.isArray(await api.json()));
    assert.equal((await fetch(`http://127.0.0.1:${port}/font.woff2`)).headers.get('content-type'), 'font/woff2');
    assert.equal((await fetch(`http://127.0.0.1:${port}/api/other`)).status, 404);
    // a lesson address may end in something like an extension: project "node.js", step "2.5"
    for (const u of ['/projeto/node.js', '/projeto/loja/dotnet/2.5']) assert.equal((await fetch(`http://127.0.0.1:${port}${u}`)).status, 200, u);
    assert.equal((await fetch(`http://127.0.0.1:${port}/missing.js`)).status, 404);
    const r = await fetch(`http://127.0.0.1:${port}/%2e%2e/dist/server.js`);
    assert.notEqual(r.headers.get('content-type'), 'text/javascript; charset=utf-8');
  } finally { proc.kill(); }
});

test('project download: a ZIP with the right name, and 404 for a project that does not exist', async () => {
  const port = 5300 + Math.floor(Math.random() * 500);
  const proc = startServer(port);
  try {
    await waitFor(port);
    const { id } = (await (await fetch(`http://127.0.0.1:${port}/api/projects`)).json())[0];
    const ok = await fetch(`http://127.0.0.1:${port}/api/projects/${id}/download`);
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get('content-type'), 'application/zip');
    assert.match(ok.headers.get('content-disposition'), new RegExp(`^attachment; filename="${id}\\.zip"$`));
    const body = Buffer.from(await ok.arrayBuffer());
    assert.equal(body.readUInt32LE(0), 0x04034b50);
    assert.ok(body.includes(Buffer.from('api/api.csproj')) && body.includes(Buffer.from('web/package.json')));
    assert.equal((await fetch(`http://127.0.0.1:${port}/api/projects/missing/download`)).status, 404);
    assert.equal((await fetch(`http://127.0.0.1:${port}/api/projects/%E0%A4%A/download`)).status, 404);
  } finally { proc.kill(); }
});

// HTTP contract: these must hold whatever serves the API (the front end depends on them).
const YAML_OK = `id: probe
name: probe
resumo: r
description: d
trilhas:
  - id: t
    name: t
    area: a
    etapas:
      - title: x
        why: w
        explain: e
        checkpoint: c
        syntax: [{term: a, text: b}, {term: c, text: d}, {term: e, text: f}]
        files: {src/a.txt: hello}
`;

test('import: 200 with the new list, 400 as translated plain text, size limit', async () => {
  const port = 5300 + Math.floor(Math.random() * 500);
  const proc = startServer(port);
  const url = `http://127.0.0.1:${port}/api/projects`;
  const send = (body, lang = 'en') => fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'application/octet-stream', 'Accept-Language': lang } });
  const refused = async (r, pattern) => {
    assert.equal(r.status, 400);
    assert.equal(r.headers.get('content-type'), 'text/plain; charset=utf-8');
    assert.match(await r.text(), pattern);
  };
  try {
    await waitFor(port);
    const ok = await send(YAML_OK);
    assert.equal(ok.status, 200);
    assert.match(ok.headers.get('content-type'), /application\/json/);
    assert.ok((await ok.json()).some(p => p.id === 'probe'));
    assert.ok((await (await fetch(url)).json()).some(p => p.id === 'probe'), 'list is refreshed');
    assert.equal((await fetch(`${url}/probe/download`)).status, 200);
    await refused(await send(YAML_OK, 'pt-BR'), /probe/);
    await refused(await send('name: x'), /^yaml/);
    await refused(await send(''), /yaml/);
    await refused(await send(Buffer.alloc(5_000_001, 'a')), /^the file is over 5 MB$/);
    await refused(await send(Buffer.alloc(5_000_001, 'a'), 'pt-BR'), /^o arquivo passa de 5 MB$/);
  } finally { proc.kill(); }
});

test('template, app routes and unknown paths', async () => {
  const port = 5300 + Math.floor(Math.random() * 500);
  const proc = startServer(port);
  const base = `http://127.0.0.1:${port}`;
  try {
    await waitFor(port);
    const t = await fetch(`${base}/api/template`);
    assert.equal(t.headers.get('content-type'), 'application/zip');
    assert.equal(t.headers.get('content-disposition'), 'attachment; filename="template-desafio.zip"');
    assert.equal(Buffer.from(await t.arrayBuffer()).readUInt32LE(0), 0x04034b50);
    const spa = await fetch(`${base}/projeto/loja/angular/2?x=1`);
    assert.equal(spa.headers.get('content-type'), 'text/html; charset=utf-8');
    assert.equal(await spa.text(), '<h1>ok</h1>');
    for (const path of ['/api/other', '/gone.js']) {
      const r = await fetch(base + path);
      assert.equal(r.status, 404);
      assert.equal(await r.text(), 'Not found');
    }
  } finally { proc.kill(); }
});

test('import is refused unless sent as application/octet-stream (cross-site requests cannot set it)', async () => {
  const port = 5300 + Math.floor(Math.random() * 500);
  const proc = startServer(port);
  const url = `http://127.0.0.1:${port}/api/projects`;
  try {
    await waitFor(port);
    // the content types another website can send without a CORS preflight, plus none at all
    for (const type of ['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data; boundary=x', undefined]) {
      const r = await fetch(url, { method: 'POST', body: Buffer.from(YAML_OK), headers: type ? { 'Content-Type': type } : {} });
      assert.equal(r.status, 415, String(type));
      assert.equal(r.headers.get('content-type'), 'text/plain; charset=utf-8');
    }
    assert.ok(!(await (await fetch(url)).json()).some(p => p.id === 'probe'), 'nothing was imported');
  } finally { proc.kill(); }
});
