// Servidor web minimo: serve arquivos estaticos de uma pasta e abre um WebSocket em /ws.
// Cada processo (espiao, usuario, mediador) usa isso para ter a sua propria tela no navegador.
// Tambem serve a pasta web/comum em /comum/ (CSS compartilhado entre as telas).
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { WebSocketServer } from 'ws';

const PASTA_COMUM = fileURLToPath(new URL('../../web/comum', import.meta.url));

const TIPOS: Record<string, string> = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
};

/** Cria o servidor HTTP (arquivos estaticos) + WebSocket em /ws na porta indicada. */
export function servirPasta(pasta: string, porta: number) {
  const server = http.createServer(async (req, res) => {
    const url = new URL(req.url ?? '/', 'http://localhost');
    let rota = decodeURIComponent(url.pathname);
    if (rota === '/') rota = '/index.html';

    // /comum/* vem da pasta compartilhada; o resto vem da pasta da tela
    const base = rota.startsWith('/comum/') ? PASTA_COMUM : pasta;
    const relativo = rota.startsWith('/comum/') ? rota.slice('/comum/'.length) : rota;
    const arquivo = path.join(base, path.normalize(relativo));
    if (!arquivo.startsWith(base)) {
      res.writeHead(403).end('proibido'); // impede ../ para sair da pasta
      return;
    }
    try {
      const conteudo = await readFile(arquivo);
      res.writeHead(200, { 'Content-Type': TIPOS[path.extname(arquivo)] ?? 'application/octet-stream' });
      res.end(conteudo);
    } catch {
      res.writeHead(404).end('nao encontrado');
    }
  });
  const wss = new WebSocketServer({ server, path: '/ws' });
  server.listen(porta);
  return { server, wss };
}
