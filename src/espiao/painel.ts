// Tela web do Espiao: serve web/espiao/ e fala com o navegador por WebSocket (/ws).
// Tudo que o navegador mostra chega aqui como JSON {tipo, ...}; o navegador so manda {tipo:'palavras'}.
import { fileURLToPath } from 'node:url';
import { servirPasta } from '../shared/web.ts';

export type ParaPainel =
  | { tipo: 'estado'; palavras: string[]; online: string[]; rpc: boolean }
  | { tipo: 'mensagem'; de: string; texto: string; em: number; palavras: string[] } // palavras = suspeitas achadas
  | { tipo: 'palavras'; palavras: string[] }
  | { tipo: 'online'; online: string[] }
  | { tipo: 'rpc'; conectado: boolean }
  | { tipo: 'notificacao'; id: string; de: string; palavras: string[]; em: number; status: 'enviada' | 'falhou'; erro?: string };

export function iniciarPainel(porta: number, estadoAtual: () => Extract<ParaPainel, { tipo: 'estado' }>, aoEditarPalavras: (p: string[]) => void) {
  const { wss } = servirPasta(fileURLToPath(new URL('../../web/espiao', import.meta.url)), porta);
  // Mensagens e notificacoes ja vistas, para uma tela aberta depois (ou recarregada) nao comecar vazia.
  const historico: ParaPainel[] = [];

  wss.on('connection', (ws) => {
    ws.send(JSON.stringify(estadoAtual())); // quem abre a tela ja recebe o estado atual
    for (const msg of historico) ws.send(JSON.stringify(msg));
    ws.on('message', (dados) => {
      try {
        const msg = JSON.parse(String(dados));
        if (msg.tipo === 'palavras' && Array.isArray(msg.palavras)) aoEditarPalavras(msg.palavras.map(String));
      } catch {
        // mensagem invalida do navegador: ignora
      }
    });
  });

  console.log(`[espiao] tela web em http://localhost:${porta}`);
  return {
    /** Manda para todas as telas abertas. */
    enviar(msg: ParaPainel): void {
      if (msg.tipo === 'mensagem' || msg.tipo === 'notificacao') {
        historico.push(msg);
        if (historico.length > 200) historico.shift();
      }
      const json = JSON.stringify(msg);
      wss.clients.forEach((c) => c.readyState === c.OPEN && c.send(json));
    },
  };
}
