import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, sep } from 'node:path';
import { importar, projects, templateZip } from './projects';
import { arquivosDoProjeto, criarZip } from './download';
import { LessonError, langFrom } from './messages';

const pasta = join(__dirname, '..', 'public');
const porta = Number(process.env.PORT) || 3000;
const tipos: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.ico': 'image/x-icon',
  '.woff2': 'font/woff2',
  '.woff': 'font/woff'
};
let licoes = JSON.stringify(projects);
const MAX_ZIP = 5_000_000;
const zips = new Map<string, Buffer>();

function ehArquivo(caminho: string): boolean {
  return existsSync(caminho) && statSync(caminho).isFile();
}

createServer((req, res) => {
  const url = (req.url ?? '/').split('?')[0];

  if (req.method === 'POST' && url === '/api/projects') {
    const partes: Buffer[] = [];
    let tam = 0;
    req.on('data', c => { tam += c.length; if (tam <= MAX_ZIP) partes.push(c); });
    req.on('end', () => {
      try {
        if (tam > MAX_ZIP) throw new LessonError('', 'tooBig', { mb: MAX_ZIP / 1_000_000 });
        importar(Buffer.concat(partes));
        licoes = JSON.stringify(projects);
        res.setHeader('Content-Type', 'application/json; charset=utf-8');
        res.end(licoes);
      } catch (e) {
        res.statusCode = 400;
        res.setHeader('Content-Type', 'text/plain; charset=utf-8');
        res.end(e instanceof LessonError ? e.in(langFrom(req.headers['accept-language'])) : (e as Error).message);
      }
    });
    return;
  }

  if (url === '/api/template') {
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="template-desafio.zip"');
    return res.end(templateZip());
  }

  if (url === '/api/projects') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.end(licoes);
  }

  const baixar = url.match(/^\/api\/projects\/([^/]+)\/download$/);
  if (baixar) {
    const p = projects.find(x => encodeURIComponent(x.id) === baixar[1]);
    if (!p) {
      res.statusCode = 404;
      return res.end('Not found');
    }
    if (!zips.has(p.id)) zips.set(p.id, criarZip(arquivosDoProjeto(p)));
    res.setHeader('Content-Type', 'application/zip');
    res.setHeader('Content-Disposition', 'attachment; filename="' + p.id.replace(/[^\w.-]+/g, '-') + '.zip"');
    return res.end(zips.get(p.id));
  }

  let arquivo = join(pasta, url);
  const dentro = arquivo === pasta || arquivo.startsWith(pasta + sep);

  if (!dentro || !ehArquivo(arquivo)) {
    if (url.startsWith('/api/') || extname(url)) {
      res.statusCode = 404;
      return res.end('Not found');
    }
    arquivo = join(pasta, 'index.html');
  }

  res.setHeader('Content-Type', tipos[extname(arquivo)] ?? 'application/octet-stream');
  createReadStream(arquivo)
    .on('error', () => (res.headersSent ? res.destroy() : res.writeHead(500).end()))
    .pipe(res);
}).listen(porta, () => console.log('CoderType on http://localhost:' + porta));
