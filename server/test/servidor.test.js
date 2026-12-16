const test = require('node:test');
const assert = require('node:assert');
const { spawn } = require('node:child_process');
const { cpSync, mkdtempSync, mkdirSync, writeFileSync, chmodSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { join } = require('node:path');

// Monta uma cópia mínima do servidor (dist + projects + public) numa pasta temporária e sobe na porta dada
function subir(porta) {
  const raiz = mkdtempSync(join(tmpdir(), 'coder-srv-'));
  cpSync(join(__dirname, '..', 'dist'), join(raiz, 'dist'), { recursive: true });
  cpSync(join(__dirname, '..', 'projects'), join(raiz, 'projects'), { recursive: true });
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
    const r = await fetch(`http://127.0.0.1:${porta}/%2e%2e/dist/server.js`);
    assert.notEqual(r.headers.get('content-type'), 'text/javascript; charset=utf-8');
  } finally { proc.kill(); }
});
