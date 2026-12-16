import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, sep } from 'node:path';
import { projects } from './projetos';
import { arquivosDoProjeto, criarZip } from './download';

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
const licoes = JSON.stringify(projects);
const zips = new Map<string, Buffer>();

function ehArquivo(caminho: string): boolean {
  return existsSync(caminho) && statSync(caminho).isFile();
}

createServer((req, res) => {
  const url = (req.url ?? '/').split('?')[0];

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
}).listen(porta, () => console.log('CoderType em http://localhost:' + porta));
