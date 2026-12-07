// Processo do Espiao: liga as 3 pecas.
//   chat TCP (usuarios) -> filtro (palavras suspeitas) -> cliente RPC (MOM) + tela web
import { ESPIAO_PORTA_CHAT, ESPIAO_PORTA_WEB } from '../shared/contratos.ts';
import type { Notificacao } from '../shared/contratos.ts';
import { iniciarChat } from './chat.ts';
import { palavrasSuspeitas } from './filtro.ts';
import { criarClienteMom } from './clienteMom.ts';
import { iniciarPainel } from './painel.ts';

let palavras = ['bomba', 'ataque', 'senha', 'hack']; // lista inicial, editavel na tela
let online: string[] = [];
let rpcConectado = false;

const painel = iniciarPainel(
  ESPIAO_PORTA_WEB,
  () => ({ tipo: 'estado', palavras, online, rpc: rpcConectado }),
  (novas) => {
    // limpa: minusculo, sem vazios, sem repetidas
    palavras = [...new Set(novas.map((p) => p.trim().toLowerCase()).filter(Boolean))];
    console.log(`[espiao] palavras suspeitas: ${palavras.join(', ')}`);
    painel.enviar({ tipo: 'palavras', palavras });
  },
);

const mom = criarClienteMom((conectado) => {
  rpcConectado = conectado;
  painel.enviar({ tipo: 'rpc', conectado });
});

iniciarChat(ESPIAO_PORTA_CHAT, {
  aoMudarOnline(lista) {
    online = lista;
    painel.enviar({ tipo: 'online', online });
  },

  aoMensagem(de, texto, em) {
    const achadas = palavrasSuspeitas(texto, palavras);
    painel.enviar({ tipo: 'mensagem', de, texto, em, palavras: achadas });
    if (achadas.length === 0) return;

    // suspeita: notifica o MOM por RPC, sem travar o chat (resultado chega depois)
    const n: Notificacao = { id: crypto.randomUUID(), de, texto, palavras: achadas, em };
    console.log(`[espiao] SUSPEITA de ${de}: ${achadas.join(', ')}`);
    mom
      .publicarSuspeita(n)
      .then(() => painel.enviar({ tipo: 'notificacao', id: n.id, de, palavras: achadas, em, status: 'enviada' }))
      .catch((err: Error) => {
        console.log(`[espiao] falha ao notificar o MOM: ${err.message}`);
        painel.enviar({ tipo: 'notificacao', id: n.id, de, palavras: achadas, em, status: 'falhou', erro: err.message });
      });
  },
});
