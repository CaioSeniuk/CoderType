const test = require('node:test');
const assert = require('node:assert');
const { cpSync, mkdirSync, mkdtempSync, readdirSync, writeFileSync } = require('node:fs');
const { tmpdir } = require('node:os');
const { dirname, join } = require('node:path');
const { stringify } = require('yaml');
const { carregar, carregarTodos, nomeDaPasta, importar, templateZip } = require('../dist/projects');
const { criarZip, lerZip } = require('../dist/download');

const step = n => ({ title: 'Step ' + n, why: 'w', explain: 'e', checkpoint: 'c', syntax: [1, 2, 3].map(i => ({ term: 't' + i, text: 'x' })), files: { 'api/A.cs': 'line 1\nline 2\n' } });
const project = (extra = {}) => ({ id: 'p', name: 'P', stacks: [{ id: 's', area: 'A', name: 'S', steps: Array.from({ length: 3 }, (_, i) => step(i + 1)) }], ...extra });

function folder(projects) {
  const root = mkdtempSync(join(tmpdir(), 'coder-'));
  const write = (c, t) => { mkdirSync(dirname(c), { recursive: true }); writeFileSync(c, typeof t === 'string' ? t : stringify(t)); };
  for (const [dir, p] of Object.entries(projects)) {
    if (typeof p === 'string') { write(join(root, dir, 'desafio.yml'), p); continue; }
    const { stacks, ...meta } = p;
    write(join(root, dir, 'desafio.yml'), meta);
    stacks.forEach((st, si) => {
      const { steps, ...trackMeta } = st;
      const d = join(root, dir, nomeDaPasta(p.name), String(si + 1).padStart(2, '0') + '-' + st.id);
      write(join(d, 'trilha.yml'), trackMeta);
      steps.forEach((e, ei) => {
        const { files, ...stepMeta } = e;
        const ed = join(d, String(ei + 1).padStart(2, '0') + '-e');
        write(join(ed, 'etapa.yml'), { ...stepMeta, files: Object.keys(files) });
        for (const [c, code] of Object.entries(files)) write(join(ed, 'files', c + '.txt'), code);
      });
    });
  }
  return root;
}
const one = (change, dir = 'a') => { const p = project(); change(p); return folder({ [dir]: p }); };

test('the real lessons folder loads, in order, with the code as text', () => {
  const ps = carregar(join(__dirname, '..', 'projects'));
  assert.ok(ps.length >= 1);
  for (const st of ps[0].stacks) assert.ok(st.steps.length >= 1);
  assert.equal(typeof ps[0].stacks[0].steps[0].files[0].code, 'string');
  assert.match(ps[0].stacks[0].steps[0].files[0].path, /^api\/.+\.cs$/);
});

test('valid project: the code becomes text without the last line break', () => {
  const [p] = carregar(folder({ a: project() }));
  assert.equal(p.stacks[0].steps[0].files[0].code, 'line 1\nline 2');
  assert.deepEqual(p.stacks[0].steps.map(e => e.title), ['Step 1', 'Step 2', 'Step 3']);
});

test('CRLF (Windows) becomes LF', () => {
  const [p] = carregar(one(p => { p.stacks[0].steps[0].files['api/A.cs'] = 'a\r\nb\r\n'; }));
  assert.equal(p.stacks[0].steps[0].files[0].code, 'a\nb');
});

test('the order of the files follows the list in etapa.yml, not the alphabet', () => {
  const [p] = carregar(one(p => { p.stacks[0].steps[0].files = { 'api/Z.cs': 'z', 'api/A.cs': 'a' }; }));
  assert.deepEqual(p.stacks[0].steps[0].files.map(f => f.path), ['api/Z.cs', 'api/A.cs']);
});

test('two projects with the same id: the error names the folder', () => {
  assert.throws(() => carregar(folder({ a: project(), b: project() })), /b: the id "p" is already used/);
});

test('broken YAML: the error names the file', () => {
  assert.throws(() => carregar(folder({ bad: 'id: [broken' })), /bad\/desafio\.yml: invalid YAML/);
});

test('nomeDaPasta: no accents, lower case and hyphens', () => {
  assert.equal(nomeDaPasta('Loja Tecla'), 'loja-tecla');
  assert.equal(nomeDaPasta('  Gestão & Vendas 2!  '), 'gestao-vendas-2');
});

test('tracks loose next to desafio.yml (without the challenge folder): the error gives the expected name', () => {
  const root = one(p => {});
  writeFileSync(join(root, 'a', 'desafio.yml'), stringify({ id: 'p', name: 'My Challenge' }));
  assert.throws(() => carregar(root), /a: missing the challenge folder "my-challenge"/);
});

test('a track folder outside the challenge folder is refused', () => {
  const root = one(p => {}); mkdirSync(join(root, 'a', '02-extra'));
  assert.throws(() => carregar(root), /a: the folder "02-extra" is outside the challenge folder "p"/);
});

test('base/ folder: files become the base (without .txt) and stay out of the API JSON', () => {
  const root = one(p => {});
  mkdirSync(join(root, 'a', 'base', 'api'), { recursive: true });
  writeFileSync(join(root, 'a', 'base', 'api', 'api.csproj.txt'), '<Project/>');
  const [p] = carregar(root);
  assert.deepEqual(p.base, [{ path: 'api/api.csproj', code: '<Project/>' }]);
  assert.equal('base' in JSON.parse(JSON.stringify(p)), false);
});

test('a file in base/ without .txt at the end is refused', () => {
  const root = one(p => {});
  mkdirSync(join(root, 'a', 'base'), { recursive: true });
  writeFileSync(join(root, 'a', 'base', 'package.json'), '{}');
  assert.throws(() => carregar(root), /a\/base: base\/package\.json must end with "\.txt"/);
});

test('a folder without desafio.yml is an error instead of being ignored', () => {
  const root = folder({ a: project() }); mkdirSync(join(root, 'forgotten'));
  assert.throws(() => carregar(root), /forgotten\/desafio\.yml: file not found/);
});

test('a track can have any number of steps, except zero', () => {
  assert.equal(carregar(one(p => p.stacks[0].steps.pop()))[0].stacks[0].steps.length, 2);
  assert.throws(() => carregar(one(p => { p.stacks[0].steps = []; })), /a\/p\/01-s: .*at least 1 step/);
});

test('a step without why, without files or with too little syntax: the error names the step', () => {
  for (const [field, value] of [['why', ''], ['files', {}], ['syntax', [{ term: 'x', text: 'y' }]]]) {
    assert.throws(() => carregar(one(p => { p.stacks[0].steps[1][field] = value; })), /a\/p\/01-s\/02-e/, field);
  }
});

test('YAML that becomes another type (true, number, empty) where text is expected: the error explains it', () => {
  for (const [field, value] of [['title', 123], ['why', true], ['checkpoint', null]]) {
    assert.throws(() => carregar(one(p => { p.stacks[0].steps[0][field] = value; })), /a\/p\/01-s\/01-e: .*\(text\)/, field);
  }
  assert.throws(() => carregar(one(p => { p.stacks[0].steps[0].syntax[1].term = true; })), /each syntax item needs term and text .*quote/);
  assert.throws(() => carregar(one(p => { p.id = 7; })), /desafio\.yml needs id and name \(text\)/);
});

test('folders starting with _ or . (template) are not loaded as projects', () => {
  const root = one(p => {}); mkdirSync(join(root, '_template')); mkdirSync(join(root, '.draft'));
  assert.equal(carregar(root).length, 1);
});

test('the template is valid and loads like any project', () => {
  const root = mkdtempSync(join(tmpdir(), 'coder-tpl-'));
  cpSync(join(__dirname, '..', 'projects', '_template'), join(root, 'template'), { recursive: true });
  const [p] = carregar(root);
  assert.ok(p.stacks.length >= 1 && p.stacks[0].steps.length >= 2);
  assert.ok(p.base.length >= 1);
  assert.equal(typeof p.stacks[0].steps[0].files[0].code, 'string');
});

test('a file listed in etapa.yml that does not exist is refused', () => {
  const root = one(p => {});
  writeFileSync(join(root, 'a', 'p', '01-s', '01-e', 'etapa.yml'), stringify({ ...step(1), files: ['api/A.cs', 'api/Missing.cs'] }));
  assert.throws(() => carregar(root), /missing the file files\/api\/Missing\.cs\.txt/);
});

test('a file in files/ that is not in the list is refused, so no lesson is forgotten', () => {
  const root = one(p => {});
  writeFileSync(join(root, 'a', 'p', '01-s', '01-e', 'files', 'api', 'Loose.cs.txt'), 'x');
  assert.throws(() => carregar(root), /files\/api\/Loose\.cs\.txt is not in the "files" list/);
});

test('a file without .txt at the end (real code) in files/ is refused', () => {
  const root = one(p => {});
  writeFileSync(join(root, 'a', 'p', '01-s', '01-e', 'files', 'api', 'Code.cs'), 'class X {}');
  assert.throws(() => carregar(root), /files\/api\/Code\.cs is not in the "files" list .*"\.txt" at the end/);
});

test('a file path that leaves the folder or is absolute is refused', () => {
  for (const c of ['../etapa.yml', '/etc/passwd', 'api/../../etapa.yml']) {
    const root = one(p => {});
    writeFileSync(join(root, 'a', 'p', '01-s', '01-e', 'etapa.yml'), stringify({ ...step(1), files: [c] }));
    assert.throws(() => carregar(root), /invalid file path/, c);
  }
});

test('repeated step titles are refused: progress and drafts use the title', () => {
  assert.throws(() => carregar(one(p => { p.stacks[0].steps[1].title = 'Step 1'; })), /repeated step titles/);
});

test('a track id repeated inside the project is refused', () => {
  assert.throws(() => carregar(one(p => p.stacks.push(JSON.parse(JSON.stringify(p.stacks[0]))))), /the track id "s" is repeated/);
});

test('import: takes the template, also inside a root folder, and refuses a repeated id or a zip without a project', () => {
  const zip = templateZip();
  const list = [];
  const folder1 = mkdtempSync(join(tmpdir(), 'coder-imp-'));
  assert.equal(importar(zip, folder1, list).id, 'meu-desafio');
  assert.equal(list.length, 1);
  assert.throws(() => importar(zip, folder1, list), /already exists/);

  const withRoot = criarZip(lerZip(zip).map(e => ({ ...e, path: 'my-project/' + e.path })));
  assert.equal(importar(withRoot, mkdtempSync(join(tmpdir(), 'coder-imp-')), []).id, 'meu-desafio');

  const fromFinder = criarZip([...lerZip(withRoot), { path: '__MACOSX/my-project/._desafio.yml', conteudo: 'x' }, { path: 'my-project/.DS_Store', conteudo: 'x' }]);
  assert.equal(importar(fromFinder, mkdtempSync(join(tmpdir(), 'coder-imp-')), []).id, 'meu-desafio');

  assert.throws(() => importar(criarZip([{ path: 'hi.txt', conteudo: 'x' }]), folder1, list), /no desafio\.yml/);
  assert.equal(carregar(folder1).length, 1); // nothing left from the temporary folder (.importando- is ignored)
});

test('import: takes a project in a single YAML and refuses a path with ..', () => {
  const syntax = [1, 2, 3].map(i => ({ term: 't' + i, text: 'x' }));
  const step = (title, code) => ({ title, why: 'w', explain: 'e', checkpoint: 'c', syntax: syntax, files: { 'src/a.py': code } });
  const y = { id: 'one-yaml', name: 'One YAML', resumo: 'r', base: { 'README.md': '# hi' },
    trilhas: [{ id: 't', name: 'T', area: 'A', etapas: Array.from({ length: 11 }, (_, i) => step('E' + i, 'print(' + i + ')\n')) }] };
  const list = [];
  const p = importar(Buffer.from(stringify(y)), mkdtempSync(join(tmpdir(), 'coder-imp-')), list);
  assert.equal(p.id, 'one-yaml');
  assert.deepEqual(p.stacks[0].steps.map(s => s.title), y.trilhas[0].etapas.map(e => e.title)); // the order is kept after the 10th
  assert.deepEqual(p.stacks[0].steps[0].files, [{ path: 'src/a.py', code: 'print(0)' }]);
  assert.deepEqual(p.base, [{ path: 'README.md', code: '# hi' }]);
  y.trilhas[0].etapas[0].files = { '../x': 'a' };
  assert.throws(() => importar(Buffer.from(stringify({ ...y, id: 'other' })), mkdtempSync(join(tmpdir(), 'coder-imp-')), []), /invalid path/);
  y.trilhas[0].etapas[0].files = { 'src/a.py': 'x' };
  y.trilhas[0].etapas[1].syntax = syntax.slice(0, 2);
  assert.throws(() => importar(Buffer.from(stringify({ ...y, id: 'other2' })), mkdtempSync(join(tmpdir(), 'coder-imp-')), []), /^Error: yaml\/trilhas\[0\]\.etapas\[1\]: the step needs at least 3 items in syntax/);
  assert.throws(() => importar(Buffer.from('id: x\nname: [broken'), mkdtempSync(join(tmpdir(), 'coder-imp-')), []), /invalid YAML/);
});

test('errors in two languages: English by default, pt-BR on request; and { en, pt-BR } texts in lessons', () => {
  const { LessonError, langFrom } = require('../dist/domain/messages');
  const syntax = [1, 2, 3].map(i => ({ term: 't' + i, text: { en: 'x', 'pt-BR': 'y' } }));
  const step = { title: { en: 'First', 'pt-BR': 'Primeira' }, why: 'w', explain: { en: 'e' }, checkpoint: { 'pt-BR': 'c' }, syntax: syntax, files: { 'src/a.py': 'x' } };
  const y = { id: 'bi', name: { en: 'Bilingual', 'pt-BR': 'Bilíngue' }, trilhas: [{ id: 't', name: 'T', area: { en: 'A', 'pt-BR': 'Á' }, etapas: [step] }] };
  const p = importar(Buffer.from(stringify(y)), mkdtempSync(join(tmpdir(), 'coder-imp-')), []);
  assert.deepEqual(p.stacks[0].steps[0].title, { en: 'First', 'pt-BR': 'Primeira' });
  const bad = { ...y, id: 'bi2', trilhas: [{ ...y.trilhas[0], etapas: [{ ...step, why: { en: '' } }] }] };
  let error;
  try { importar(Buffer.from(stringify(bad)), mkdtempSync(join(tmpdir(), 'coder-imp-')), []); } catch (e) { error = e; }
  assert.ok(error instanceof LessonError);
  assert.equal(error.message, 'yaml/trilhas[0].etapas[0]: the step needs title, why, explain and checkpoint (text)');
  assert.equal(error.in('pt-BR'), 'yaml/trilhas[0].etapas[0]: a etapa precisa de title, why, explain e checkpoint (texto)');
  assert.equal(langFrom('pt-BR,pt;q=0.9'), 'pt-BR');
  assert.equal(langFrom('en-US'), 'en');
  assert.equal(langFrom(undefined), 'en');
});

test('typed files lose what cannot be typed: BOM, tabs and trailing spaces (#2)', () => {
  const [p] = carregar(one(p => {
    p.stacks[0].steps[0].files = { 'api/A.cs': '\uFEFFif (x) {  \r\n\ty();\t\r\n}\r\n', 'build/Makefile': 'run: \n\techo ok\n' };
  }));
  const [cs, make] = p.stacks[0].steps[0].files;
  assert.equal(cs.code, 'if (x) {\n    y();\n}');
  assert.equal(make.code, 'run:\n\techo ok', 'make needs its tabs');
});

test('a long run of spaces does not freeze the loader (#2)', () => {
  const line = ' '.repeat(80_000) + 'x';
  const root = one(p => { p.stacks[0].steps[0].files = { 'api/A.cs': line + '  \n' }; });
  const start = Date.now();
  const [p] = carregar(root);
  assert.ok(Date.now() - start < 2000, 'took ' + (Date.now() - start) + ' ms');
  assert.equal(p.stacks[0].steps[0].files[0].code, line);
});

test('at boot, an invalid project is reported and left out; the others still load (#7)', () => {
  const root = one(() => {});
  mkdirSync(join(root, 'broken'));
  const skipped = [];
  const ps = carregar(root, (folder, error) => skipped.push([folder, error.message]));
  assert.equal(ps.length, 1);
  assert.deepEqual(skipped.map(i => i[0]), ['broken']);
  assert.throws(() => carregar(root), 'without the callback (import) it still refuses');
});

test('imported projects live apart, and a copy of a built-in one there does not replace it (#6)', () => {
  const builtIn = one(() => {});
  const imported = one(p => { p.name = 'Old copy'; }); // same id, as left in an existing volume
  const fresh = one(p => { p.id = 'fresh'; });
  for (const d of readdirSync(fresh)) cpSync(join(fresh, d), join(imported, 'fresh'), { recursive: true });
  const ps = carregarTodos(builtIn, imported);
  assert.deepEqual(ps.map(p => p.id), ['p', 'fresh']);
  assert.equal(ps[0].name, 'P', 'the built-in version wins');
  assert.deepEqual(carregarTodos(builtIn, join(imported, 'missing')).map(p => p.id), ['p']);
});

const oneYaml = (extra = {}, stepExtra = {}) => ({ id: 'y', name: 'Y', trilhas: [{ id: 't', name: 'T', area: 'A',
  etapas: [{ title: 'a', why: 'w', explain: 'e', checkpoint: 'c', syntax: [1, 2, 3].map(i => ({ term: 't' + i, text: 'x' })), files: { 'src/a.py': 'x' }, ...stepExtra }] }], ...extra });

test('a small YAML that grows through aliases is refused, and nothing is left on disk or in the list', () => {
  const folder = mkdtempSync(join(tmpdir(), 'coder-imp-')), list = [];
  const refuses = (text, re) => assert.throws(() => importar(Buffer.from(text), folder, list), e => (assert.match(e.message, re), true));
  const many = (n, value) => Object.fromEntries(Array.from({ length: n }, (_, i) => ['src/' + i + '.txt', value]));
  const withAlias = field => stringify(oneYaml(field)).replace(/BIG/, '&x "' + 'a'.repeat(1_000_000) + '"').replaceAll('BIG', '*x');
  refuses(withAlias({ base: many(12, 'BIG') }), /^yaml: .*10 MB/);
  refuses(stringify(oneYaml({}, { files: many(501, 'x') })), /^yaml: .*500/);
  // the same object repeated: small on disk, huge in the list the site downloads
  const items = Array.from({ length: 90 }, () => 'ITEM');
  refuses(stringify(oneYaml({}, { syntax: items })).replace(/ITEM/, '&i {term: a, text: "' + 'a'.repeat(1_000_000) + '"}').replaceAll('ITEM', '*i'), /MB/);
  assert.deepEqual([list, readdirSync(folder)], [[], []]);
});

test('a broken imported project can be replaced by importing it again; its files are kept aside', () => {
  const folder = mkdtempSync(join(tmpdir(), 'coder-imp-')), file = Buffer.from(stringify(oneYaml()));
  mkdirSync(join(folder, 'y'));
  writeFileSync(join(folder, 'y', 'desafio.yml'), 'id: y');
  assert.equal(importar(file, folder, []).id, 'y');
  assert.deepEqual(carregar(folder).map(p => p.id), ['y']);
  assert.equal(readdirSync(folder).filter(n => n.startsWith('.y-')).length, 1);
  assert.throws(() => importar(file, folder, []), /already exists/, 'a valid one is never replaced');
});

test('accents stored in two pieces become the single letter a keyboard types', () => {
  const [p] = carregar(one(p => { p.stacks[0].steps[0].files['api/A.cs'] = 'voce\u0302'; }));
  assert.equal(p.stacks[0].steps[0].files[0].code, 'voc\u00ea');
});

test('an unsafe path is refused the same way from a folder, a YAML and a ZIP', () => {
  for (const c of ['../x', '/x', 'a\\b', 'a\0b']) {
    const root = one(() => {});
    writeFileSync(join(root, 'a', 'p', '01-s', '01-e', 'etapa.yml'), stringify({ ...step(1), files: [c] }));
    assert.throws(() => carregar(root), /invalid file path/, c);
    assert.throws(() => importar(Buffer.from(stringify(oneYaml({}, { files: { [c]: 'x' } }))), root, []), /invalid path/, c);
    assert.throws(() => lerZip(criarZip([{ path: c, conteudo: 'x' }])), /invalid path/, c);
  }
});
