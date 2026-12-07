// Servidor de chat do Espiao: TCP cru (node:net). Os usuarios nunca falam entre si:
// toda mensagem passa pelo espiao, que a repassa para TODOS (inclusive quem enviou).
import net from 'node:net';
import { aoReceberLinha, enviarLinha } from '../shared/linhas.ts';
import type { DoUsuario, ParaUsuario } from '../shared/contratos.ts';

interface Ganchos {
  /** Chamado para cada mensagem de chat que passa pelo espiao (aqui entra o filtro). */
  aoMensagem(de: string, texto: string, em: number): void;
  /** Chamado quando alguem entra ou sai. */
  aoMudarOnline(online: string[]): void;
}

export function iniciarChat(porta: number, ganchos: Ganchos): void {
  const usuarios = new Map<string, net.Socket>(); // nome -> conexao

  const online = () => [...usuarios.keys()];
  const paraTodos = (msg: ParaUsuario) => usuarios.forEach((s) => enviarLinha(s, msg));

  const server = net.createServer((socket) => {
    let nome: string | null = null; // so e definido depois do 'entrar'

    aoReceberLinha(socket, (linha) => {
      let msg: DoUsuario;
      try {
        msg = JSON.parse(linha);
      } catch {
        return enviarLinha(socket, { tipo: 'erro', texto: 'JSON invalido' } satisfies ParaUsuario);
      }

      if (msg.tipo === 'entrar') {
        const pedido = String(msg.nome ?? '').trim();
        if (nome) return;
        if (!pedido) return enviarLinha(socket, { tipo: 'erro', texto: 'nome vazio' } satisfies ParaUsuario);
        if (usuarios.has(pedido)) {
          enviarLinha(socket, { tipo: 'erro', texto: `o nome '${pedido}' ja esta em uso` } satisfies ParaUsuario);
          return socket.end();
        }
        nome = pedido;
        usuarios.set(nome, socket);
        enviarLinha(socket, { tipo: 'bem-vindo', nome, online: online() } satisfies ParaUsuario);
        paraTodos({ tipo: 'sistema', texto: `${nome} entrou no chat`, online: online(), em: Date.now() });
        ganchos.aoMudarOnline(online());
      } else if (msg.tipo === 'mensagem') {
        const texto = String(msg.texto ?? '').trim();
        if (!nome || !texto) return; // precisa ter entrado antes
        const em = Date.now();
        paraTodos({ tipo: 'mensagem', de: nome, texto, em });
        ganchos.aoMensagem(nome, texto, em);
      }
    });

    socket.on('error', () => {}); // queda abrupta: o 'close' cuida da limpeza
    socket.on('close', () => {
      if (!nome || usuarios.get(nome) !== socket) return;
      usuarios.delete(nome);
      paraTodos({ tipo: 'sistema', texto: `${nome} saiu do chat`, online: online(), em: Date.now() });
      ganchos.aoMudarOnline(online());
    });
  });

  server.listen(porta, () => console.log(`[espiao] chat TCP na porta ${porta}`));
}
