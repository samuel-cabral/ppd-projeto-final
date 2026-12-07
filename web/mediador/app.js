// Tela do mediador: recebe alertas pelo WebSocket e desenha um cartao por alerta.
const lista = document.getElementById('lista');
const vazio = document.getElementById('vazio');
const contador = document.getElementById('contador');
const conexao = document.getElementById('conexao');
const btnNotif = document.getElementById('btn-notif');

let total = 0;

// ---- Desenho ----

/** Texto com as palavras suspeitas dentro de <mark>. Usa DOM (nao innerHTML): sem risco de injecao. */
function textoComDestaque(texto, palavras) {
  const p = document.createElement('p');
  p.className = 'texto';
  const escapadas = palavras.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
  const partes = texto.split(new RegExp(`(${escapadas.join('|')})`, 'gi'));
  for (const parte of partes) {
    if (palavras.some((w) => w.toLowerCase() === parte.toLowerCase())) {
      const m = document.createElement('mark');
      m.textContent = parte;
      p.append(m);
    } else {
      p.append(parte);
    }
  }
  return p;
}

function criarCartao(n, novo) {
  const li = document.createElement('li');
  li.className = 'cartao' + (novo ? ' novo' : '');

  const cab = document.createElement('div');
  cab.className = 'cabecalho';
  const quem = document.createElement('span');
  quem.className = 'quem';
  quem.textContent = n.de;
  const hora = document.createElement('span');
  hora.className = 'hora';
  hora.textContent = new Date(n.em).toLocaleTimeString('pt-BR');
  cab.append(quem, hora);

  const chips = document.createElement('div');
  chips.className = 'chips';
  for (const w of n.palavras) {
    const c = document.createElement('span');
    c.className = 'chip';
    c.textContent = w;
    chips.append(c);
  }

  li.append(cab, textoComDestaque(n.texto, n.palavras), chips);
  return li;
}

function mostrar(n, novo) {
  lista.prepend(criarCartao(n, novo)); // mais recente em cima
  total++;
  contador.textContent = total;
  vazio.hidden = true;
}

// ---- Notificacao do navegador (opcional) ----

function avisarNoNavegador(n) {
  if ('Notification' in window && Notification.permission === 'granted') {
    new Notification(`Alerta: ${n.de}`, { body: `${n.texto}\n[${n.palavras.join(', ')}]` });
  }
}

if (!('Notification' in window) || Notification.permission !== 'default') btnNotif.hidden = true;
btnNotif.onclick = async () => {
  await Notification.requestPermission();
  btnNotif.hidden = true;
};

// ---- WebSocket (reconecta sozinho) ----

function definirStatus(online) {
  conexao.className = 'pilula ' + (online ? 'online' : 'offline');
  conexao.lastElementChild.textContent = online ? 'conectado' : 'reconectando...';
}

function conectar() {
  const ws = new WebSocket(`ws://${location.host}/ws`);
  ws.onopen = () => definirStatus(true);
  ws.onclose = () => {
    definirStatus(false);
    setTimeout(conectar, 1500);
  };
  ws.onmessage = (ev) => {
    const msg = JSON.parse(ev.data);
    if (msg.tipo === 'historico') {
      // reconexao traz o historico de novo: limpa para nao duplicar
      lista.replaceChildren();
      total = 0;
      contador.textContent = 0;
      vazio.hidden = false;
      for (const n of msg.itens) mostrar(n, false);
    } else if (msg.tipo === 'notificacao') {
      mostrar(msg.item, true);
      avisarNoNavegador(msg.item);
    }
  };
}

conectar();
