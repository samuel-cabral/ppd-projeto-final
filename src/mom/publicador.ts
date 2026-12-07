// Publicador AMQP: deposita cada notificacao no TOPICO do MOM (RabbitMQ).
//  - persistent:true  -> a mensagem vai para o disco do broker.
//  - canal com confirm -> o broker confirma o recebimento; so entao respondemos "publicado".
import type { Channel, ConfirmChannel } from 'amqplib';
import { conectar, declararTopologia } from '../shared/amqp.ts';
import { EXCHANGE_SUSPEITAS, RK_SUSPEITA, type Notificacao } from '../shared/contratos.ts';

export interface Publicador {
  publicar(n: Notificacao): Promise<void>;
}

export async function criarPublicador(): Promise<Publicador> {
  const conexao = await conectar();
  const canal: ConfirmChannel = await conexao.createConfirmChannel();
  await declararTopologia(canal as Channel);
  console.log(`[mom] conectado ao RabbitMQ, topico ${EXCHANGE_SUSPEITAS}/${RK_SUSPEITA}`);

  return {
    async publicar(n) {
      canal.publish(EXCHANGE_SUSPEITAS, RK_SUSPEITA, Buffer.from(JSON.stringify(n)), {
        persistent: true,
        contentType: 'application/json',
      });
      await canal.waitForConfirms(); // so segue quando o broker aceitou
    },
  };
}
