// Assinante do topico: consome a fila duravel do mediador no RabbitMQ (publish/subscribe).
// A fila esta ligada ao topico (chat.#), entao toda notificacao publicada chega aqui.
// Se o mediador estava desligado, as mensagens esperam na fila (persistentes, em disco)
// e sao entregues assim que ele sobe: e o "armazenamento" do MOM.
// Ack manual: so confirmamos depois de repassar a notificacao; se o mediador cair no meio,
// o broker reentrega.
import { conectar, declararTopologia } from '../shared/amqp.ts';
import { FILA_MEDIADOR, type Notificacao } from '../shared/contratos.ts';

export async function assinar(aoReceber: (n: Notificacao) => void): Promise<void> {
  const conexao = await conectar();
  const canal = await conexao.createChannel();
  await declararTopologia(canal);
  await canal.prefetch(5); // no maximo 5 mensagens sem ack por vez

  await canal.consume(FILA_MEDIADOR, (msg) => {
    if (!msg) return;
    try {
      aoReceber(JSON.parse(msg.content.toString()) as Notificacao);
      canal.ack(msg);
    } catch (e) {
      console.error('[mediador] mensagem invalida descartada:', (e as Error).message);
      canal.nack(msg, false, false); // nao reenfileira lixo
    }
  });
  console.log(`[mediador] assinando a fila ${FILA_MEDIADOR}`);
}
