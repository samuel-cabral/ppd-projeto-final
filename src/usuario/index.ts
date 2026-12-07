// Processo de um usuario do chat. Uso: NOME=Ana PORTA=3001 pnpm usuario
//   navegador <--WebSocket--> este processo <--TCP--> Espiao
// Navegador -> processo: {tipo:'mensagem', texto}
// Processo -> navegador: {tipo:'conexao', conectado, nome}  e  as mensagens do espiao (ParaUsuario) como chegam
import { fileURLToPath } from 'node:url';
import { USUARIO_PORTA_WEB } from '../shared/contratos.ts';
import { servirPasta } from '../shared/web.ts';
import { conectarAoEspiao } from './conexao.ts';

const nome = process.env.NOME ?? `Usuario${USUARIO_PORTA_WEB}`;
const { wss } = servirPasta(fileURLToPath(new URL('../../web/usuario', import.meta.url)), USUARIO_PORTA_WEB);

let conectado = false;
// Guarda o que chegou do espiao para uma aba aberta depois (ou recarregada) ver a conversa e quem esta online.
const historico: unknown[] = [];
const paraNavegador = (obj: unknown) => {
  const json = JSON.stringify(obj);
  wss.clients.forEach((c) => c.readyState === c.OPEN && c.send(json));
};

const espiao = conectarAoEspiao(
  nome,
  (msg) => {
    historico.push(msg);
    if (historico.length > 200) historico.shift();
    paraNavegador(msg); // o que o espiao manda vai direto para a tela
  },
  (status) => {
    conectado = status;
    console.log(`[${nome}] ${status ? 'conectado ao espiao' : 'desconectado do espiao, tentando de novo...'}`);
    paraNavegador({ tipo: 'conexao', conectado, nome });
  },
);

wss.on('connection', (ws) => {
  ws.send(JSON.stringify({ tipo: 'conexao', conectado, nome }));
  for (const msg of historico) ws.send(JSON.stringify(msg));
  ws.on('message', (dados) => {
    try {
      const msg = JSON.parse(String(dados));
      if (msg.tipo === 'mensagem' && typeof msg.texto === 'string') espiao.enviar(msg.texto);
    } catch {
      // mensagem invalida do navegador: ignora
    }
  });
});

console.log(`[${nome}] tela web em http://localhost:${USUARIO_PORTA_WEB}`);
