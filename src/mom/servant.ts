// "Servant" do RPC: a implementacao local da interface remota ApiMom.
// E o que o espiao enxerga como `stub.publicarSuspeita(...)`. Nao sabe de TCP nem de AMQP:
// valida o pedido e delega ao publicador.
import { EXCHANGE_SUSPEITAS, RK_SUSPEITA, type ApiMom } from '../shared/contratos.ts';
import { RPC, RpcError, type Handlers } from '../shared/rpc.ts';
import type { Publicador } from './publicador.ts';
import { validarNotificacao } from './validar.ts';

export function criarServant(publicador: Publicador): Handlers<ApiMom> {
  return {
    async publicarSuspeita(params) {
      let n;
      try {
        n = validarNotificacao(params);
      } catch (e) {
        throw new RpcError(RPC.INVALID_PARAMS, (e as Error).message);
      }
      await publicador.publicar(n);
      console.log(`[mom] publicada ${n.id} de ${n.de}: [${n.palavras.join(', ')}]`);
      return { publicado: true as const, topico: `${EXCHANGE_SUSPEITAS}/${RK_SUSPEITA}` };
    },
    ping: () => 'pong' as const,
  };
}
