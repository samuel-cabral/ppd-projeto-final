// Tela do usuario. Fala com o processo Node por WebSocket (/ws):
//   recebe {tipo:'conexao', conectado, nome} e as mensagens do espiao (bem-vindo, mensagem, sistema, erro)
//   envia  {tipo:'mensagem', texto}
const $ = (id) => document.getElementById(id);
const ws = new WebSocket(`ws://${location.host}/ws`);
let meuNome = '';

const hora = (ms) => new Date(ms).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' });

function adicionar(el) {
  const caixa = $('mensagens');
  caixa.querySelector('.vazio')?.remove();
  caixa.appendChild(el);
  caixa.scrollTop = caixa.scrollHeight;
}

function criar(classe, texto) {
  const el = document.createElement('div');
  el.className = classe;
  el.textContent = texto; // textContent evita injetar HTML vindo de outro usuario
  return el;
}

function mostrarMensagem(m) {
  const bolha = criar('bolha' + (m.de === meuNome ? ' minha' : ''), '');
  if (m.de !== meuNome) bolha.appendChild(criar('autor', m.de));
  bolha.appendChild(criar('texto', m.texto));
  bolha.appendChild(criar('hora', hora(m.em)));
  adicionar(bolha);
}

function mostrarOnline(lista) {
  $('qtd').textContent = lista.length;
  $('online').replaceChildren(...lista.map((nome) => {
    const li = document.createElement('li');
    li.className = nome === meuNome ? 'eu' : '';
    li.textContent = nome === meuNome ? `${nome} (voce)` : nome;
    return li;
  }));
}

function mostrarStatus(conectado) {
  $('status').textContent = conectado ? 'Conectado ao espiao' : 'Desconectado, reconectando...';
  $('status').className = 'badge' + (conectado ? ' ok' : '');
  $('enviar').disabled = !conectado;
}

ws.onmessage = (ev) => {
  const m = JSON.parse(ev.data);
  if (m.tipo === 'conexao') {
    meuNome = m.nome;
    document.title = `Chat - ${m.nome}`;
    $('titulo').firstChild.textContent = `Chat de ${m.nome}`;
    mostrarStatus(m.conectado);
  } else if (m.tipo === 'bem-vindo') mostrarOnline(m.online);
  else if (m.tipo === 'mensagem') mostrarMensagem(m);
  else if (m.tipo === 'sistema') { adicionar(criar('aviso', m.texto)); mostrarOnline(m.online); }
  else if (m.tipo === 'erro') adicionar(criar('aviso erro', m.texto));
};
ws.onclose = () => mostrarStatus(false);

$('form').onsubmit = (e) => {
  e.preventDefault(); // Enter dentro do input dispara o submit
  const texto = $('texto').value.trim();
  if (!texto || ws.readyState !== WebSocket.OPEN) return;
  ws.send(JSON.stringify({ tipo: 'mensagem', texto }));
  $('texto').value = '';
};
