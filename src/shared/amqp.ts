// Ajudantes do RabbitMQ (o MOM): conectar e declarar a topologia.
// Usado pelo servidor do MOM (publica) e pelo mediador (assina).
import amqp from 'amqplib';
import { AMQP_URL, BINDING_MEDIADOR, EXCHANGE_SUSPEITAS, FILA_MEDIADOR } from './contratos.ts';

/** O broker demora a subir; tentar de novo evita exigir uma ordem de inicializacao. */
export async function conectar(url = AMQP_URL, tentativas = 30): Promise<amqp.ChannelModel> {
  for (let i = 1; ; i++) {
    try {
      return await amqp.connect(url);
    } catch (e) {
      if (i >= tentativas) throw e;
      console.log('[amqp] aguardando broker...');
      await new Promise((r) => setTimeout(r, 1000));
    }
  }
}

/**
 * Topologia: exchange do tipo topic + fila duravel do mediador ligada ao topico.
 * Idempotente: todo processo chama, entao nao importa quem sobe primeiro.
 * Como a fila existe desde o primeiro start, nada se perde com o mediador desligado.
 */
export async function declararTopologia(ch: amqp.Channel): Promise<void> {
  await ch.assertExchange(EXCHANGE_SUSPEITAS, 'topic', { durable: true });
  await ch.assertQueue(FILA_MEDIADOR, { durable: true });
  await ch.bindQueue(FILA_MEDIADOR, EXCHANGE_SUSPEITAS, BINDING_MEDIADOR);
}
