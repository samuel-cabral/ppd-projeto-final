// Cliente RPC do Espiao: conecta por TCP no servidor do MOM e chama publicarSuspeita().
// Se o MOM estiver fora do ar, tenta de novo a cada 2s. Falha ao notificar nunca derruba o chat.
import net from 'node:net';
import { aoReceberLinha } from '../shared/linhas.ts';
import { RpcPeer } from '../shared/rpc.ts';
import { MOM_HOST, MOM_PORTA_RPC } from '../shared/contratos.ts';
import type { ApiMom, Notificacao } from '../shared/contratos.ts';

export function criarClienteMom(aoMudarStatus: (conectado: boolean) => void) {
  let peer: RpcPeer<ApiMom> | null = null; // so existe enquanto conectado

  function conectar(): void {
    const socket = net.connect(MOM_PORTA_RPC, MOM_HOST);
    const rpc = new RpcPeer<ApiMom>((linha) => void socket.write(linha + '\n'));
    aoReceberLinha(socket, (linha) => void rpc.receive(linha));

    socket.on('connect', () => {
      peer = rpc;
      console.log(`[espiao] RPC conectado ao MOM ${MOM_HOST}:${MOM_PORTA_RPC}`);
      aoMudarStatus(true);
    });
    socket.on('error', () => {}); // o 'close' vem logo depois e trata
    socket.on('close', () => {
      if (peer === rpc) aoMudarStatus(false);
      peer = null;
      rpc.close(); // chamadas pendentes falham em vez de ficar penduradas
      setTimeout(conectar, 2000); // tenta de novo
    });
  }
  conectar();

  return {
    /** Chamada remota. Lanca erro se o MOM estiver fora do ar (quem chama trata). */
    async publicarSuspeita(n: Notificacao): Promise<void> {
      if (!peer) throw new Error('MOM indisponivel');
      await peer.stub.publicarSuspeita(n);
    },
  };
}
