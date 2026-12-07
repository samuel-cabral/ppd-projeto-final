// Mediador (`pnpm mediador`): assina o topico do MOM e mostra cada notificacao na tela.
//   RabbitMQ (fila ligada ao topico) --> assinar() --> WebSocket --> navegador (web/mediador)
// Mensagem do servidor para a pagina (JSON):
//   { tipo: 'historico', itens: Notificacao[] }   ao conectar (ultimas 100)
//   { tipo: 'notificacao', item: Notificacao }    a cada notificacao nova
import { fileURLToPath } from 'node:url';
import { WebSocket } from 'ws';
import { MEDIADOR_PORTA_WEB } from '../shared/contratos.ts';
import { servirPasta } from '../shared/web.ts';
import { assinar } from './consumidor.ts';
import { criarHistorico } from './historico.ts';

const historico = criarHistorico();
const { wss } = servirPasta(fileURLToPath(new URL('../../web/mediador', import.meta.url)), MEDIADOR_PORTA_WEB);

// Navegador novo recebe o que ja chegou.
wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ tipo: 'historico', itens: historico.todos() }));
});

await assinar((n) => {
  historico.adicionar(n);
  const msg = JSON.stringify({ tipo: 'notificacao', item: n });
  for (const ws of wss.clients) if (ws.readyState === WebSocket.OPEN) ws.send(msg);
  console.log(`[mediador] notificacao ${n.id} de ${n.de}: [${n.palavras.join(', ')}]`);
});

console.log(`[mediador] tela em http://localhost:${MEDIADOR_PORTA_WEB}`);
