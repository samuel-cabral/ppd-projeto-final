// Tela do espiao. Recebe do processo Node (WebSocket /ws):
//   estado {palavras, online, rpc} | mensagem {de, texto, em, palavras} | palavras | online | rpc {conectado}
//   | notificacao {id, de, palavras, em, status:'enviada'|'falhou', erro}
// Envia {tipo:'palavras', palavras:[...]} quando a lista de palavras suspeitas e editada.
const $ = (id) => document.getElementById(id);
const ws = new WebSocket(`ws://${location.host}/ws`);
const cont = { total: 0, susp: 0, env: 0, falha: 0 };
let palavras = [];

const hora = (ms) => new Date(ms).toLocaleTimeString('pt-BR');
const norm = (s) => s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();

function el(tag, classe, texto) {
  const e = document.createElement(tag);
  if (classe) e.className = classe;
  if (texto !== undefined) e.textContent = texto;
  return e;
}

function atualizarContadores() {
  $('c-total').textContent = cont.total;
  $('c-susp').textContent = cont.susp;
  $('c-env').textContent = cont.env;
  $('c-falha').textContent = cont.falha;
}

// ---- palavras suspeitas (chips) ----
function enviarPalavras(lista) {
  ws.send(JSON.stringify({ tipo: 'palavras', palavras: lista }));
}

function mostrarPalavras(lista) {
  palavras = lista;
  $('palavras').replaceChildren(...lista.map((p) => {
    const chip = el('span', 'chip', p);
    const x = el('button', '', '×');
    x.title = 'Remover';
    x.onclick = () => enviarPalavras(palavras.filter((q) => q !== p));
    chip.appendChild(x);
    return chip;
  }));
  if (!lista.length) $('palavras').appendChild(el('span', 'vazio', 'Nenhuma palavra: nada sera notificado.'));
}

$('form-palavra').onsubmit = (e) => {
  e.preventDefault();
  const nova = $('nova').value.trim().toLowerCase();
  $('nova').value = '';
  if (nova && !palavras.includes(nova)) enviarPalavras([...palavras, nova]);
};

// ---- feed ao vivo ----
// Monta o texto marcando (<mark>) as palavras suspeitas, ignorando acento e maiuscula.
function textoMarcado(texto, achadas) {
  const p = el('div');
  const alvo = achadas.map(norm);
  // o NFD pode mudar o tamanho da string, entao comparamos palavra a palavra
  for (const parte of texto.split(/([^\p{L}\p{N}]+)/u)) {
    if (alvo.includes(norm(parte))) p.appendChild(el('mark', '', parte));
    else p.appendChild(document.createTextNode(parte));
  }
  return p;
}

function mostrarMensagem(m) {
  const suspeita = m.palavras.length > 0;
  const caixa = el('div', 'msg' + (suspeita ? ' suspeita' : ''));
  const cab = el('div', 'cab');
  cab.append(el('b', '', m.de), el('span', '', hora(m.em)));
  caixa.append(cab, textoMarcado(m.texto, m.palavras));
  if (suspeita) caixa.appendChild(el('div', 'selo', `SUSPEITA: ${m.palavras.join(', ')}`));

  const feed = $('feed');
  feed.querySelector('.vazio')?.remove();
  feed.appendChild(caixa);
  feed.scrollTop = feed.scrollHeight;

  cont.total++;
  if (suspeita) cont.susp++;
  atualizarContadores();
}

// ---- online, status do RPC e notificacoes ----
function mostrarOnline(lista) {
  $('qtd').textContent = lista.length;
  $('online').replaceChildren(...(lista.length ? lista.map((n) => el('span', 'chip', n)) : [el('span', 'vazio', 'Ninguem conectado.')]));
}

function mostrarRpc(conectado) {
  $('rpc').textContent = conectado ? 'Conectado' : 'Desconectado';
  $('rpc').className = 'badge' + (conectado ? ' ok' : '');
}

function mostrarNotificacao(n) {
  const lista = $('notificacoes');
  lista.querySelector('.vazio')?.remove();
  const info = el('div');
  info.append(el('b', '', n.de), el('small', '', `${n.palavras.join(', ')} · ${hora(n.em)}${n.erro ? ' · ' + n.erro : ''}`));
  const li = el('li');
  li.append(info, el('span', 'estado ' + n.status, n.status === 'enviada' ? 'ENVIADA' : 'FALHOU'));
  lista.prepend(li);
  if (n.status === 'enviada') cont.env++;
  else cont.falha++;
  atualizarContadores();
}

ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.tipo === 'estado') { mostrarPalavras(m.palavras); mostrarOnline(m.online); mostrarRpc(m.rpc); }
  else if (m.tipo === 'mensagem') mostrarMensagem(m);
  else if (m.tipo === 'palavras') mostrarPalavras(m.palavras);
  else if (m.tipo === 'online') mostrarOnline(m.online);
  else if (m.tipo === 'rpc') mostrarRpc(m.conectado);
  else if (m.tipo === 'notificacao') mostrarNotificacao(m);
};
ws.onclose = () => mostrarRpc(false);
