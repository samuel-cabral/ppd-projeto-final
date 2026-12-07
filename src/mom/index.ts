// Servidor do MOM (`pnpm mom`): roda na maquina do RabbitMQ.
// Transporte: servidor TCP onde cada conexao e um RpcPeer (JSON-RPC, uma linha por mensagem).
// O espiao conecta aqui e chama publicarSuspeita; o servant publica no topico.
import net from 'node:net';
import { MOM_PORTA_RPC, type ApiMom } from '../shared/contratos.ts';
import { aoReceberLinha } from '../shared/linhas.ts';
import { RpcPeer } from '../shared/rpc.ts';
import { criarPublicador } from './publicador.ts';
import { criarServant } from './servant.ts';

const servant = criarServant(await criarPublicador());

const servidor = net.createServer((socket) => {
  const origem = `${socket.remoteAddress}:${socket.remotePort}`;
  console.log(`[mom] cliente RPC conectado: ${origem}`);
  const peer = new RpcPeer<unknown, ApiMom>((linha) => socket.write(linha + '\n'), servant);
  aoReceberLinha(socket, (linha) => void peer.receive(linha));
  socket.on('error', () => {});
  socket.on('close', () => {
    peer.close();
    console.log(`[mom] cliente RPC saiu: ${origem}`);
  });
});

servidor.listen(MOM_PORTA_RPC, () => console.log(`[mom] RPC escutando na porta ${MOM_PORTA_RPC}`));
