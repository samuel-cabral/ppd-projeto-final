import type { Socket } from 'node:net';

/**
 * TCP e um fluxo de bytes, nao de mensagens: um `data` pode trazer meia mensagem
 * ou tres de uma vez. Aqui cada mensagem e uma linha de JSON terminada em '\n'.
 * `aoReceberLinha` junta os pedacos e entrega uma linha completa por vez.
 */
export function aoReceberLinha(socket: Socket, cb: (linha: string) => void): void {
  let buffer = '';
  socket.setEncoding('utf8');
  socket.on('data', (pedaco: string) => {
    buffer += pedaco;
    let i: number;
    while ((i = buffer.indexOf('\n')) >= 0) {
      const linha = buffer.slice(0, i).trim();
      buffer = buffer.slice(i + 1);
      if (linha) cb(linha);
    }
  });
}

/** Envia um objeto como uma linha JSON. */
export function enviarLinha(socket: Socket, obj: unknown): void {
  if (!socket.destroyed) socket.write(JSON.stringify(obj) + '\n');
}
