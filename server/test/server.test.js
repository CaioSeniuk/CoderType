const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { cpSync, mkdtempSync, mkdirSync, symlinkSync, writeFileSync, chmodSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

function subir(porta) {
  const raiz = mkdtempSync(join(tmpdir(), 'coder-srv-'));
  cpSync(join(__dirname, '..', 'dist'), join(raiz, 'dist'), { recursive: true });
  cpSync(join(__dirname, '..', 'projects'), join(raiz, 'projects'), { recursive: true });
  symlinkSync(join(__dirname, '..', 'node_modules'), join(raiz, 'node_modules'));
  mkdirSync(join(raiz, 'public'));
  writeFileSync(join(raiz, 'public', 'index.html'), '<h1>ok</h1>');
  writeFileSync(join(raiz, 'public', 'fonte.woff2'), 'x');
  writeFileSync(join(raiz, 'public', 'ilegivel.js'), 'x');
  chmodSync(join(raiz, 'public', 'ilegivel.js'), 0o000);
  const proc = spawn('node', [join(raiz, 'dist', 'server.js')], { env: { ...process.env, PORT: String(porta) }, stdio: 'ignore' });
  return proc;
}
const esperar = async (porta) => { for (let i = 0; i < 50; i++) { try { return await fetch(`http://127.0.0.1:${porta}/`); } catch { await new Promise(r => setTimeout(r, 100)); } } throw new Error('servidor não subiu'); };

test('arquivo ilegível responde 500 e o servidor continua de pé', { skip: process.getuid?.() === 0 && 'root lê qualquer arquivo' }, async () => {
  const porta = 5300 + Math.floor(Math.random() * 500);
  const proc = subir(porta);
  try {
    await esperar(porta);
    const ruim = await fetch(`http://127.0.0.1:${porta}/ilegivel.js`);
    assert.equal(ruim.status, 500);
    const depois = await fetch(`http://127.0.0.1:${porta}/`);
    assert.equal(depois.status, 200);
  } finally { proc.kill(); }
});

test('rotas: API em JSON, fonte com tipo certo, caminho fora da pasta bloqueado', async () => {
  const porta = 5300 + Math.floor(Math.random() * 500);
  const proc = subir(porta);
  try {
    await esperar(porta);
    const api = await fetch(`http://127.0.0.1:${porta}/api/projects`);
    assert.match(api.headers.get('content-type'), /application\/json/);
    assert.ok(Array.isArray(await api.json()));
    assert.equal((await fetch(`http://127.0.0.1:${porta}/fonte.woff2`)).headers.get('content-type'), 'font/woff2');
    assert.equal((await fetch(`http://127.0.0.1:${porta}/api/outra`)).status, 404);
    // a lesson address may end in something like an extension: project "node.js", step "2.5"
    for (const u of ['/projeto/node.js', '/projeto/loja/dotnet/2.5']) assert.equal((await fetch(`http://127.0.0.1:${porta}${u}`)).status, 200, u);
    assert.equal((await fetch(`http://127.0.0.1:${porta}/falta.js`)).status, 404);
    const r = await fetch(`http://127.0.0.1:${porta}/%2e%2e/dist/server.js`);
    assert.notEqual(r.headers.get('content-type'), 'text/javascript; charset=utf-8');
  } finally { proc.kill(); }
});

test('download do projeto: ZIP com o nome certo, e 404 para projeto que não existe', async () => {
  const porta = 5300 + Math.floor(Math.random() * 500);
  const proc = subir(porta);
  try {
    await esperar(porta);
    const { id } = (await (await fetch(`http://127.0.0.1:${porta}/api/projects`)).json())[0];
    const ok = await fetch(`http://127.0.0.1:${porta}/api/projects/${id}/download`);
    assert.equal(ok.status, 200);
    assert.equal(ok.headers.get('content-type'), 'application/zip');
    assert.match(ok.headers.get('content-disposition'), new RegExp(`^attachment; filename="${id}\\.zip"$`));
    const corpo = Buffer.from(await ok.arrayBuffer());
    assert.equal(corpo.readUInt32LE(0), 0x04034b50);
    assert.ok(corpo.includes(Buffer.from('api/api.csproj')) && corpo.includes(Buffer.from('web/package.json')));
    assert.equal((await fetch(`http://127.0.0.1:${porta}/api/projects/nao-existe/download`)).status, 404);
    assert.equal((await fetch(`http://127.0.0.1:${porta}/api/projects/%E0%A4%A/download`)).status, 404);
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
  const porta = 5300 + Math.floor(Math.random() * 500);
  const proc = subir(porta);
  const url = `http://127.0.0.1:${porta}/api/projects`;
  const enviar = (body, lang = 'en') => fetch(url, { method: 'POST', body, headers: { 'Content-Type': 'application/octet-stream', 'Accept-Language': lang } });
  const erro = async (r, padrao) => {
    assert.equal(r.status, 400);
    assert.equal(r.headers.get('content-type'), 'text/plain; charset=utf-8');
    assert.match(await r.text(), padrao);
  };
  try {
    await esperar(porta);
    const ok = await enviar(YAML_OK);
    assert.equal(ok.status, 200);
    assert.match(ok.headers.get('content-type'), /application\/json/);
    assert.ok((await ok.json()).some(p => p.id === 'probe'));
    assert.ok((await (await fetch(url)).json()).some(p => p.id === 'probe'), 'list is refreshed');
    assert.equal((await fetch(`${url}/probe/download`)).status, 200);
    await erro(await enviar(YAML_OK, 'pt-BR'), /probe/);
    await erro(await enviar('name: x'), /^yaml/);
    await erro(await enviar(''), /yaml/);
    await erro(await enviar(Buffer.alloc(5_000_001, 'a')), /^the file is over 5 MB$/);
    await erro(await enviar(Buffer.alloc(5_000_001, 'a'), 'pt-BR'), /^o arquivo passa de 5 MB$/);
  } finally { proc.kill(); }
});

test('template, app routes and unknown paths', async () => {
  const porta = 5300 + Math.floor(Math.random() * 500);
  const proc = subir(porta);
  const base = `http://127.0.0.1:${porta}`;
  try {
    await esperar(porta);
    const t = await fetch(`${base}/api/template`);
    assert.equal(t.headers.get('content-type'), 'application/zip');
    assert.equal(t.headers.get('content-disposition'), 'attachment; filename="template-desafio.zip"');
    assert.equal(Buffer.from(await t.arrayBuffer()).readUInt32LE(0), 0x04034b50);
    const spa = await fetch(`${base}/projeto/loja/angular/2?x=1`);
    assert.equal(spa.headers.get('content-type'), 'text/html; charset=utf-8');
    assert.equal(await spa.text(), '<h1>ok</h1>');
    for (const caminho of ['/api/outra', '/sumiu.js']) {
      const r = await fetch(base + caminho);
      assert.equal(r.status, 404);
      assert.equal(await r.text(), 'Not found');
    }
  } finally { proc.kill(); }
});

test('import is refused unless sent as application/octet-stream (cross-site requests cannot set it)', async () => {
  const porta = 5300 + Math.floor(Math.random() * 500);
  const proc = subir(porta);
  const url = `http://127.0.0.1:${porta}/api/projects`;
  try {
    await esperar(porta);
    // the content types another website can send without a CORS preflight, plus none at all
    for (const tipo of ['text/plain', 'application/x-www-form-urlencoded', 'multipart/form-data; boundary=x', undefined]) {
      const r = await fetch(url, { method: 'POST', body: Buffer.from(YAML_OK), headers: tipo ? { 'Content-Type': tipo } : {} });
      assert.equal(r.status, 415, String(tipo));
      assert.equal(r.headers.get('content-type'), 'text/plain; charset=utf-8');
    }
    assert.ok(!(await (await fetch(url)).json()).some(p => p.id === 'probe'), 'nothing was imported');
  } finally { proc.kill(); }
});
