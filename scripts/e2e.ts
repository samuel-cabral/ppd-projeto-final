// Teste ponta a ponta com o sistema ja rodando (`pnpm start` em outro terminal):
// Ana manda uma mensagem suspeita pela tela dela; Bruno recebe pelo chat,
// e o mediador recebe a notificacao que passou por espiao -> RPC -> MOM -> topico.
import WebSocket from 'ws';

function abrir(url: string): Promise<WebSocket> {
  return new Promise((ok, erro) => {
    const ws = new WebSocket(url);
    ws.once('open', () => ok(ws));
    ws.once('error', erro);
  });
}

function esperar(ws: WebSocket, condicao: (m: any) => boolean, nome: string): Promise<any> {
  return new Promise((ok, erro) => {
    const t = setTimeout(() => erro(new Error(`timeout esperando: ${nome}`)), 15000);
    ws.on('message', (d) => {
      const m = JSON.parse(String(d));
      if (condicao(m)) { clearTimeout(t); ok(m); }
    });
  });
}

const marca = `e2e-${Date.now()}`;
const texto = `teste ${marca}: vou levar a bomba amanha`;

const [ana, bruno, mediador] = await Promise.all([
  abrir('ws://localhost:3001/ws'),
  abrir('ws://localhost:3002/ws'),
  abrir('ws://localhost:3200/ws'),
]);
const noBruno = esperar(bruno, (m) => m.tipo === 'mensagem' && m.texto === texto, 'Bruno receber');
const noMediador = esperar(mediador, (m) => m.tipo === 'notificacao' && m.item.texto === texto, 'mediador receber');

ana.send(JSON.stringify({ tipo: 'mensagem', texto }));

console.log('ok: Bruno recebeu pelo socket:', (await noBruno).de, '->', texto);
const n = (await noMediador).item;
console.log('ok: mediador recebeu do topico:', n.de, n.palavras);
for (const ws of [ana, bruno, mediador]) ws.close();
console.log('E2E OK');
