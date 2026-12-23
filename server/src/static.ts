import { createReadStream, existsSync, statSync } from 'node:fs';
import type { IncomingMessage, ServerResponse } from 'node:http';
import { extname, join, sep } from 'node:path';

// The built front end, with the SPA fallback. Everything under /api/ goes on to the controllers.
const pasta = join(__dirname, '..', 'public');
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

const ehArquivo = (caminho: string): boolean => existsSync(caminho) && statSync(caminho).isFile();

export function staticFiles(req: IncomingMessage, res: ServerResponse, next: () => void): void {
  const url = (req.url ?? '/').split('?')[0];
  if (url.startsWith('/api/')) return next();

  let arquivo = join(pasta, url);
  const dentro = arquivo === pasta || arquivo.startsWith(pasta + sep);

  if (!dentro || !ehArquivo(arquivo)) {
    // lesson addresses are pages even when a project id has a dot ("node.js")
    if (extname(url) && !url.startsWith('/projeto/')) {
      res.writeHead(404).end('Not found');
      return;
    }
    arquivo = join(pasta, 'index.html');
  }

  res.setHeader('Content-Type', tipos[extname(arquivo)] ?? 'application/octet-stream');
  createReadStream(arquivo)
    .on('error', () => (res.headersSent ? res.destroy() : res.writeHead(500).end()))
    .pipe(res);
}
