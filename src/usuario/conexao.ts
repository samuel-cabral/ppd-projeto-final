// Conexao TCP do usuario com o Espiao (a parte de "Sockets" do projeto).
// Entra no chat com o nome, entrega cada mensagem recebida e reconecta se cair.
import net from 'node:net';
import { aoReceberLinha, enviarLinha } from '../shared/linhas.ts';
import { ESPIAO_HOST, ESPIAO_PORTA_CHAT } from '../shared/contratos.ts';
import type { DoUsuario, ParaUsuario } from '../shared/contratos.ts';

export function conectarAoEspiao(
  nome: string,
  aoReceber: (msg: ParaUsuario) => void,
  aoMudarStatus: (conectado: boolean) => void,
) {
  let socket: net.Socket | null = null;

  function conectar(): void {
    const s = net.connect(ESPIAO_PORTA_CHAT, ESPIAO_HOST);
    s.on('connect', () => {
      socket = s;
      enviarLinha(s, { tipo: 'entrar', nome } satisfies DoUsuario);
      aoMudarStatus(true);
    });
    aoReceberLinha(s, (linha) => {
      try {
        aoReceber(JSON.parse(linha));
      } catch {
        // linha invalida: ignora
      }
    });
    s.on('error', () => {}); // o 'close' vem logo depois e trata
    s.on('close', () => {
      if (socket === s) aoMudarStatus(false);
      socket = null;
      setTimeout(conectar, 2000); // reconecta
    });
  }
  conectar();

  return {
    /** Manda uma mensagem de chat. Devolve false se estiver desconectado. */
    enviar(texto: string): boolean {
      if (!socket) return false;
      enviarLinha(socket, { tipo: 'mensagem', texto } satisfies DoUsuario);
      return true;
    },
  };
}
