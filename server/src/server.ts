import { createServer } from 'node:http';
import { createReadStream, existsSync, statSync } from 'node:fs';
import { extname, join, sep } from 'node:path';
import { projects } from './projetos';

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
const licoes = JSON.stringify(projects); // as lições não mudam enquanto o servidor roda

function ehArquivo(caminho: string): boolean {
  return existsSync(caminho) && statSync(caminho).isFile();
}

createServer((req, res) => {
  const url = (req.url ?? '/').split('?')[0];

  if (url === '/api/projects') {
    res.setHeader('Content-Type', 'application/json; charset=utf-8');
    return res.end(licoes);
  }

  let arquivo = join(pasta, url);
  // startsWith impede sair da pasta public (ex.: /../server.js)
  const dentro = arquivo === pasta || arquivo.startsWith(pasta + sep);

  // Rotas do Angular (ex.: /projeto/loja) caem no index.html
  if (!dentro || !ehArquivo(arquivo)) {
    if (url.startsWith('/api/') || extname(url)) {
      res.statusCode = 404;
      return res.end('Not found');
    }
    arquivo = join(pasta, 'index.html');
  }

  res.setHeader('Content-Type', tipos[extname(arquivo)] ?? 'application/octet-stream');
  // Sem este tratamento, um arquivo ilegível derruba o servidor inteiro
  createReadStream(arquivo)
    .on('error', () => (res.headersSent ? res.destroy() : res.writeHead(500).end()))
    .pipe(res);
}).listen(porta, () => console.log('CoderType em http://localhost:' + porta));
