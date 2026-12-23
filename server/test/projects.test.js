const test = require('node:test');
// validation errors are bilingual; these tests check the pt-BR text
const pt = re => e => (assert.match(typeof e.in === 'function' ? e.in('pt-BR') : e.message, re), true);
const assert = require('node:assert');
const { mkdirSync, mkdtempSync, readdirSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const { stringify } = require('yaml');
const { carregar, carregarTodos, nomeDaPasta, importar, templateZip } = require('../dist/projects');
const { criarZip, lerZip } = require('../dist/download');

const etapa = n => ({ title: 'Etapa ' + n, why: 'w', explain: 'e', checkpoint: 'c', syntax: [1, 2, 3].map(i => ({ term: 't' + i, text: 'x' })), files: { 'api/A.cs': 'linha 1\nlinha 2\n' } });
const projeto = (extra = {}) => ({ id: 'p', name: 'P', stacks: [{ id: 's', area: 'A', name: 'S', steps: Array.from({ length: 3 }, (_, i) => etapa(i + 1)) }], ...extra });

function pasta(projetos) {
  const raiz = mkdtempSync(join(tmpdir(), 'coder-'));
  const gravar = (c, t) => { mkdirSync(dirname(c), { recursive: true }); writeFileSync(c, typeof t === 'string' ? t : stringify(t)); };
  for (const [dir, p] of Object.entries(projetos)) {
    if (typeof p === 'string') { gravar(join(raiz, dir, 'desafio.yml'), p); continue; }
    const { stacks, ...meta } = p;
    gravar(join(raiz, dir, 'desafio.yml'), meta);
    stacks.forEach((st, si) => {
      const { steps, ...metaStack } = st;
      const d = join(raiz, dir, nomeDaPasta(p.name), String(si + 1).padStart(2, '0') + '-' + st.id);
      gravar(join(d, 'trilha.yml'), metaStack);
      steps.forEach((e, ei) => {
        const { files, ...metaEtapa } = e;
        const ed = join(d, String(ei + 1).padStart(2, '0') + '-e');
        gravar(join(ed, 'etapa.yml'), { ...metaEtapa, files: Object.keys(files) });
        for (const [c, codigo] of Object.entries(files)) gravar(join(ed, 'files', c + '.txt'), codigo);
      });
    });
  }
  return raiz;
}
const um = (mexer, dir = 'a') => { const p = projeto(); mexer(p); return pasta({ [dir]: p }); };

test('a pasta real de lições carrega, em ordem, com o código como texto', () => {
  const ps = carregar(join(__dirname, '..', 'projects'));
  assert.ok(ps.length >= 1);
  for (const st of ps[0].stacks) assert.ok(st.steps.length >= 1);
  assert.equal(typeof ps[0].stacks[0].steps[0].files[0].code, 'string');
  assert.match(ps[0].stacks[0].steps[0].files[0].path, /^api\/.+\.cs$/);
});

test('projeto válido: código vira texto sem a quebra de linha final', () => {
  const [p] = carregar(pasta({ a: projeto() }));
  assert.equal(p.stacks[0].steps[0].files[0].code, 'linha 1\nlinha 2');
  assert.deepEqual(p.stacks[0].steps.map(e => e.title), ['Etapa 1', 'Etapa 2', 'Etapa 3']);
});

test('CRLF (Windows) vira LF', () => {
  const [p] = carregar(um(p => { p.stacks[0].steps[0].files['api/A.cs'] = 'a\r\nb\r\n'; }));
  assert.equal(p.stacks[0].steps[0].files[0].code, 'a\nb');
});

test('a ordem dos arquivos segue a lista do etapa.yml, não o alfabeto', () => {
  const [p] = carregar(um(p => { p.stacks[0].steps[0].files = { 'api/Z.cs': 'z', 'api/A.cs': 'a' }; }));
  assert.deepEqual(p.stacks[0].steps[0].files.map(f => f.path), ['api/Z.cs', 'api/A.cs']);
});

test('dois projetos com o mesmo id: erro dizendo a pasta', () => {
  assert.throws(() => carregar(pasta({ a: projeto(), b: projeto() })), pt(/b: o id "p" já é usado/));
});

test('YAML quebrado: erro dizendo o arquivo', () => {
  assert.throws(() => carregar(pasta({ ruim: 'id: [quebrado' })), pt(/ruim\/desafio\.yml: YAML inválido/));
});

test('nomeDaPasta: sem acento, minúsculas e hífens', () => {
  assert.equal(nomeDaPasta('Loja Tecla'), 'loja-tecla');
  assert.equal(nomeDaPasta('  Gestão & Vendas 2!  '), 'gestao-vendas-2');
});

test('stacks soltas ao lado do desafio.yml (sem a pasta do desafio): erro que diz o nome esperado', () => {
  const raiz = um(p => {});
  writeFileSync(join(raiz, 'a', 'desafio.yml'), stringify({ id: 'p', name: 'Meu Desafio' }));
  assert.throws(() => carregar(raiz), pt(/a: falta a pasta do desafio "meu-desafio"/));
});

test('pasta de stack fora da pasta do desafio: erro', () => {
  const raiz = um(p => {}); mkdirSync(join(raiz, 'a', '02-extra'));
  assert.throws(() => carregar(raiz), pt(/a: a pasta "02-extra" está fora da pasta do desafio "p"/));
});

test('pasta base/: arquivos entram como base (sem o .txt) e não aparecem no JSON da API', () => {
  const raiz = um(p => {});
  mkdirSync(join(raiz, 'a', 'base', 'api'), { recursive: true });
  writeFileSync(join(raiz, 'a', 'base', 'api', 'api.csproj.txt'), '<Project/>');
  const [p] = carregar(raiz);
  assert.deepEqual(p.base, [{ path: 'api/api.csproj', code: '<Project/>' }]);
  assert.equal('base' in JSON.parse(JSON.stringify(p)), false);
});

test('arquivo em base/ sem o .txt no fim: erro', () => {
  const raiz = um(p => {});
  mkdirSync(join(raiz, 'a', 'base'), { recursive: true });
  writeFileSync(join(raiz, 'a', 'base', 'package.json'), '{}');
  assert.throws(() => carregar(raiz), pt(/a\/base: base\/package\.json precisa terminar com "\.txt"/));
});

test('pasta sem desafio.yml: erro, em vez de ser ignorada', () => {
  const raiz = pasta({ a: projeto() }); mkdirSync(join(raiz, 'esquecida'));
  assert.throws(() => carregar(raiz), pt(/esquecida\/desafio\.yml: arquivo não encontrado/));
});

test('o número de etapas por stack é livre, mas não pode ser zero', () => {
  assert.equal(carregar(um(p => p.stacks[0].steps.pop()))[0].stacks[0].steps.length, 2);
  assert.throws(() => carregar(um(p => { p.stacks[0].steps = []; })), pt(/a\/p\/01-s: .*ao menos 1 etapa/));
});

test('etapa sem why, sem arquivos ou com pouca sintaxe: erro dizendo a etapa', () => {
  for (const [campo, valor] of [['why', ''], ['files', {}], ['syntax', [{ term: 'x', text: 'y' }]]]) {
    assert.throws(() => carregar(um(p => { p.stacks[0].steps[1][campo] = valor; })), pt(/a\/p\/01-s\/02-e/), campo);
  }
});

test('YAML que vira outro tipo (true, número, vazio) onde se espera texto: erro explicando', () => {
  for (const [campo, valor] of [['title', 123], ['why', true], ['checkpoint', null]]) {
    assert.throws(() => carregar(um(p => { p.stacks[0].steps[0][campo] = valor; })), pt(/a\/p\/01-s\/01-e: .*\(texto\)/), campo);
  }
  assert.throws(() => carregar(um(p => { p.stacks[0].steps[0].syntax[1].term = true; })), pt(/cada item de syntax precisa de term e text .*aspas/));
  assert.throws(() => carregar(um(p => { p.id = 7; })), pt(/desafio\.yml precisa de id e name \(texto\)/));
});

test('pastas que começam com _ ou . (template) não são carregadas como desafio', () => {
  const raiz = um(p => {}); mkdirSync(join(raiz, '_template')); mkdirSync(join(raiz, '.rascunho'));
  assert.equal(carregar(raiz).length, 1);
});

test('o template de desafio é válido e carrega como um desafio comum', () => {
  const raiz = mkdtempSync(join(tmpdir(), 'coder-tpl-'));
  require('node:fs').cpSync(join(__dirname, '..', 'projects', '_template'), join(raiz, 'modelo'), { recursive: true });
  const [p] = carregar(raiz);
  assert.ok(p.stacks.length >= 1 && p.stacks[0].steps.length >= 2);
  assert.ok(p.base.length >= 1);
  assert.equal(typeof p.stacks[0].steps[0].files[0].code, 'string');
});

test('arquivo listado no etapa.yml que não existe: erro', () => {
  const raiz = um(p => {});
  writeFileSync(join(raiz, 'a', 'p', '01-s', '01-e', 'etapa.yml'), stringify({ ...etapa(1), files: ['api/A.cs', 'api/Falta.cs'] }));
  assert.throws(() => carregar(raiz), pt(/falta o arquivo files\/api\/Falta\.cs\.txt/));
});

test('arquivo em files/ que não está na lista: erro (evita lição esquecida)', () => {
  const raiz = um(p => {});
  writeFileSync(join(raiz, 'a', 'p', '01-s', '01-e', 'files', 'api', 'Solto.cs.txt'), 'x');
  assert.throws(() => carregar(raiz), pt(/files\/api\/Solto\.cs\.txt não está na lista/));
});

test('arquivo sem o .txt no fim (código de verdade) em files/: erro', () => {
  const raiz = um(p => {});
  writeFileSync(join(raiz, 'a', 'p', '01-s', '01-e', 'files', 'api', 'Codigo.cs'), 'class X {}');
  assert.throws(() => carregar(raiz), pt(/files\/api\/Codigo\.cs não está na lista .*falta o ".txt"/));
});

test('caminho de arquivo que sai da pasta ou é absoluto: erro', () => {
  for (const c of ['../etapa.yml', '/etc/passwd', 'api/../../etapa.yml']) {
    const raiz = um(p => {});
    writeFileSync(join(raiz, 'a', 'p', '01-s', '01-e', 'etapa.yml'), stringify({ ...etapa(1), files: [c] }));
    assert.throws(() => carregar(raiz), pt(/caminho de arquivo inválido/), c);
  }
});

test('títulos de etapa repetidos: erro (o ✓ e o rascunho usam o título)', () => {
  assert.throws(() => carregar(um(p => { p.stacks[0].steps[1].title = 'Etapa 1'; })), pt(/títulos de etapa repetidos/));
});

test('id de stack repetido dentro do projeto: erro', () => {
  assert.throws(() => carregar(um(p => p.stacks.push(JSON.parse(JSON.stringify(p.stacks[0]))))), pt(/id de trilha "s" está repetido/));
});

test('importar: aceita o template, também com pasta raiz, e recusa id repetido ou zip sem desafio', () => {
  const zip = templateZip();
  const lista = [];
  const pasta1 = mkdtempSync(join(tmpdir(), 'coder-imp-'));
  assert.equal(importar(zip, pasta1, lista).id, 'meu-desafio');
  assert.equal(lista.length, 1);
  assert.throws(() => importar(zip, pasta1, lista), pt(/já existe/));

  const comRaiz = criarZip(lerZip(zip).map(e => ({ ...e, path: 'meu-projeto/' + e.path })));
  assert.equal(importar(comRaiz, mkdtempSync(join(tmpdir(), 'coder-imp-')), []).id, 'meu-desafio');

  const doFinder = criarZip([...lerZip(comRaiz), { path: '__MACOSX/meu-projeto/._desafio.yml', conteudo: 'x' }, { path: 'meu-projeto/.DS_Store', conteudo: 'x' }]);
  assert.equal(importar(doFinder, mkdtempSync(join(tmpdir(), 'coder-imp-')), []).id, 'meu-desafio');

  assert.throws(() => importar(criarZip([{ path: 'oi.txt', conteudo: 'x' }]), pasta1, lista), pt(/não tem desafio\.yml/));
  assert.equal(carregar(pasta1).length, 1); // sem sobras da pasta temporária (a de nome .importando- é ignorada)
});

test('importar: aceita o projeto num YAML só e recusa caminho com ..', () => {
  const sintaxe = [1, 2, 3].map(i => ({ term: 't' + i, text: 'x' }));
  const etapa = (title, code) => ({ title, why: 'w', explain: 'e', checkpoint: 'c', syntax: sintaxe, files: { 'src/a.py': code } });
  const y = { id: 'num-yaml', name: 'Num YAML', resumo: 'r', base: { 'README.md': '# oi' },
    trilhas: [{ id: 't', name: 'T', area: 'A', etapas: Array.from({ length: 11 }, (_, i) => etapa('E' + i, 'print(' + i + ')\n')) }] };
  const lista = [];
  const p = importar(Buffer.from(stringify(y)), mkdtempSync(join(tmpdir(), 'coder-imp-')), lista);
  assert.equal(p.id, 'num-yaml');
  assert.deepEqual(p.stacks[0].steps.map(s => s.title), y.trilhas[0].etapas.map(e => e.title)); // ordem mantida depois da 10ª
  assert.deepEqual(p.stacks[0].steps[0].files, [{ path: 'src/a.py', code: 'print(0)' }]);
  assert.deepEqual(p.base, [{ path: 'README.md', code: '# oi' }]);
  y.trilhas[0].etapas[0].files = { '../x': 'a' };
  assert.throws(() => importar(Buffer.from(stringify({ ...y, id: 'outro' })), mkdtempSync(join(tmpdir(), 'coder-imp-')), []), pt(/caminho inválido/));
  y.trilhas[0].etapas[0].files = { 'src/a.py': 'x' };
  y.trilhas[0].etapas[1].syntax = sintaxe.slice(0, 2);
  assert.throws(() => importar(Buffer.from(stringify({ ...y, id: 'outro2' })), mkdtempSync(join(tmpdir(), 'coder-imp-')), []), pt(/^yaml\/trilhas\[0\]\.etapas\[1\]: a etapa precisa de ao menos 3 itens em syntax/));
  assert.throws(() => importar(Buffer.from('id: x\nname: [quebrado'), mkdtempSync(join(tmpdir(), 'coder-imp-')), []), pt(/YAML inválido/));
});

test('erros bilíngues: inglês por padrão, pt-BR sob pedido, e textos { en, pt-BR } nas lições', () => {
  const { LessonError, langFrom } = require('../dist/domain/messages');
  const sintaxe = [1, 2, 3].map(i => ({ term: 't' + i, text: { en: 'x', 'pt-BR': 'y' } }));
  const etapa = { title: { en: 'First', 'pt-BR': 'Primeira' }, why: 'w', explain: { en: 'e' }, checkpoint: { 'pt-BR': 'c' }, syntax: sintaxe, files: { 'src/a.py': 'x' } };
  const y = { id: 'bi', name: { en: 'Bilingual', 'pt-BR': 'Bilíngue' }, trilhas: [{ id: 't', name: 'T', area: { en: 'A', 'pt-BR': 'Á' }, etapas: [etapa] }] };
  const p = importar(Buffer.from(stringify(y)), mkdtempSync(join(tmpdir(), 'coder-imp-')), []);
  assert.deepEqual(p.stacks[0].steps[0].title, { en: 'First', 'pt-BR': 'Primeira' });
  const ruim = { ...y, id: 'bi2', trilhas: [{ ...y.trilhas[0], etapas: [{ ...etapa, why: { en: '' } }] }] };
  let erro;
  try { importar(Buffer.from(stringify(ruim)), mkdtempSync(join(tmpdir(), 'coder-imp-')), []); } catch (e) { erro = e; }
  assert.ok(erro instanceof LessonError);
  assert.equal(erro.message, 'yaml/trilhas[0].etapas[0]: the step needs title, why, explain and checkpoint (text)');
  assert.equal(erro.in('pt-BR'), 'yaml/trilhas[0].etapas[0]: a etapa precisa de title, why, explain e checkpoint (texto)');
  assert.equal(langFrom('pt-BR,pt;q=0.9'), 'pt-BR');
  assert.equal(langFrom('en-US'), 'en');
  assert.equal(langFrom(undefined), 'en');
});

test('typed files lose what cannot be typed: BOM, tabs and trailing spaces (#2)', () => {
  const [p] = carregar(um(p => {
    p.stacks[0].steps[0].files = { 'api/A.cs': '\uFEFFif (x) {  \r\n\ty();\t\r\n}\r\n', 'build/Makefile': 'run: \n\techo ok\n' };
  }));
  const [cs, make] = p.stacks[0].steps[0].files;
  assert.equal(cs.code, 'if (x) {\n    y();\n}');
  assert.equal(make.code, 'run:\n\techo ok', 'make needs its tabs');
});

test('a long run of spaces does not freeze the loader (#2)', () => {
  const linha = ' '.repeat(80_000) + 'x';
  const raiz = um(p => { p.stacks[0].steps[0].files = { 'api/A.cs': linha + '  \n' }; });
  const inicio = Date.now();
  const [p] = carregar(raiz);
  assert.ok(Date.now() - inicio < 2000, 'took ' + (Date.now() - inicio) + ' ms');
  assert.equal(p.stacks[0].steps[0].files[0].code, linha);
});

test('at boot, an invalid project is reported and left out; the others still load (#7)', () => {
  const raiz = um(() => {});
  require('node:fs').mkdirSync(require('node:path').join(raiz, 'quebrado'));
  const ignorados = [];
  const ps = carregar(raiz, (pasta, erro) => ignorados.push([pasta, erro.message]));
  assert.equal(ps.length, 1);
  assert.deepEqual(ignorados.map(i => i[0]), ['quebrado']);
  assert.throws(() => carregar(raiz), 'without the callback (import) it still refuses');
});

test('imported projects live apart, and a copy of a built-in one there does not replace it (#6)', () => {
  const embutidos = um(() => {});
  const importados = um(p => { p.name = 'Old copy'; }); // same id, as left in an existing volume
  const novo = um(p => { p.id = 'novo'; });
  const { cpSync } = require('node:fs');
  for (const d of readdirSync(novo)) cpSync(join(novo, d), join(importados, 'novo'), { recursive: true });
  const ps = carregarTodos(embutidos, importados);
  assert.deepEqual(ps.map(p => p.id), ['p', 'novo']);
  assert.equal(ps[0].name, 'P', 'the built-in version wins');
  assert.deepEqual(carregarTodos(embutidos, join(importados, 'missing')).map(p => p.id), ['p']);
});

const umYaml = (extra = {}, etapaExtra = {}) => ({ id: 'y', name: 'Y', trilhas: [{ id: 't', name: 'T', area: 'A',
  etapas: [{ title: 'a', why: 'w', explain: 'e', checkpoint: 'c', syntax: [1, 2, 3].map(i => ({ term: 't' + i, text: 'x' })), files: { 'src/a.py': 'x' }, ...etapaExtra }] }], ...extra });

test('a small YAML that grows through aliases is refused, and nothing is left on disk or in the list', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'coder-imp-')), lista = [];
  const recusa = (texto, re) => assert.throws(() => importar(Buffer.from(texto), pasta, lista), e => (assert.match(e.message, re), true));
  const muitos = (n, valor) => Object.fromEntries(Array.from({ length: n }, (_, i) => ['src/' + i + '.txt', valor]));
  const comAlias = campo => stringify(umYaml(campo)).replace(/GRANDE/, '&x "' + 'a'.repeat(1_000_000) + '"').replaceAll('GRANDE', '*x');
  recusa(comAlias({ base: muitos(12, 'GRANDE') }), /^yaml: .*10 MB/);
  recusa(stringify(umYaml({}, { files: muitos(501, 'x') })), /^yaml: .*500/);
  // the same object repeated: small on disk, huge in the list the site downloads
  const itens = Array.from({ length: 90 }, () => 'ITEM');
  recusa(stringify(umYaml({}, { syntax: itens })).replace(/ITEM/, '&i {term: a, text: "' + 'a'.repeat(1_000_000) + '"}').replaceAll('ITEM', '*i'), /MB/);
  assert.deepEqual([lista, readdirSync(pasta)], [[], []]);
});

test('a broken imported project can be replaced by importing it again; its files are kept aside', () => {
  const pasta = mkdtempSync(join(tmpdir(), 'coder-imp-')), arquivo = Buffer.from(stringify(umYaml()));
  mkdirSync(join(pasta, 'y'));
  writeFileSync(join(pasta, 'y', 'desafio.yml'), 'id: y');
  assert.equal(importar(arquivo, pasta, []).id, 'y');
  assert.deepEqual(carregar(pasta).map(p => p.id), ['y']);
  assert.equal(readdirSync(pasta).filter(n => n.startsWith('.y-')).length, 1);
  assert.throws(() => importar(arquivo, pasta, []), pt(/já existe/), 'a valid one is never replaced');
});

test('accents stored in two pieces become the single letter a keyboard types', () => {
  const [p] = carregar(um(p => { p.stacks[0].steps[0].files['api/A.cs'] = 'voce\u0302'; }));
  assert.equal(p.stacks[0].steps[0].files[0].code, 'voc\u00ea');
});

test('an unsafe path is refused the same way from a folder, a YAML and a ZIP', () => {
  for (const c of ['../x', '/x', 'a\\b', 'a\0b']) {
    const raiz = um(() => {});
    writeFileSync(join(raiz, 'a', 'p', '01-s', '01-e', 'etapa.yml'), stringify({ ...etapa(1), files: [c] }));
    assert.throws(() => carregar(raiz), pt(/caminho de arquivo inválido/), c);
    assert.throws(() => importar(Buffer.from(stringify(umYaml({}, { files: { [c]: 'x' } }))), raiz, []), pt(/caminho inválido/), c);
    assert.throws(() => lerZip(criarZip([{ path: c, conteudo: 'x' }])), pt(/caminho inválido/), c);
  }
});
