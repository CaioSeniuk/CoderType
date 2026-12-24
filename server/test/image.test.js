// The production image, used the way the README says. Needs Docker and IMAGE=<tag> already built.
const test = require('node:test');
const assert = require('node:assert');
const { execFileSync } = require('node:child_process');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');

const docker = (...args) => execFileSync('docker', args, { encoding: 'utf8' }).trim();
const readme = readFileSync(join(__dirname, '..', '..', 'README.md'), 'utf8');

test('the image serves the app, and imported projects survive a new container', { timeout: 60_000 }, async t => {
  assert.ok(process.env.IMAGE, 'set IMAGE to the tag to check');
  const [, mountPath] = readme.match(/docker run .* -v codertype-projects:(\S+) /);
  const name = 'codertype-check-' + process.pid;
  t.after(() => { docker('rm', '-f', name); docker('volume', 'rm', '-f', name); });

  const start = async () => {
    docker('run', '-d', '--name', name, '-p', '127.0.0.1::3000', '-v', `${name}:${mountPath}`, process.env.IMAGE);
    const url = 'http://' + docker('port', name, '3000');
    for (let i = 0; i < 100; i++) {
      try { await fetch(url); return url; } catch { await new Promise(r => setTimeout(r, 100)); }
    }
    throw new Error('the container did not answer\n' + docker('logs', name));
  };
  const ids = async url => (await (await fetch(url + '/api/projects')).json()).map(p => p.id);

  let url = await start();
  for (const path of ['/', '/projeto/loja/dotnet/1', '/api/projects', '/api/projects/loja/download']) {
    assert.equal((await fetch(url + path)).status, 200, path);
  }
  const template = await fetch(url + '/api/template');
  assert.equal(template.status, 200);
  const before = await ids(url);
  const sent = await fetch(url + '/api/projects', { method: 'POST', body: await template.arrayBuffer(), headers: { 'Content-Type': 'application/octet-stream' } });
  assert.equal(sent.status, 200, 'import');
  const after = await ids(url);
  assert.equal(after.length, before.length + 1);

  docker('rm', '-f', name);
  url = await start();
  assert.deepEqual(await ids(url), after, 'the volume path in the README keeps imported projects');
});
