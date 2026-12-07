// Contratos do sistema: portas, nomes no broker e o formato de cada mensagem.
// Todo processo importa daqui, para que quem envia e quem recebe nunca divirjam.
//
//   Usuario --TCP (socket)--> Espiao --RPC (JSON-RPC 2.0 sobre TCP)--> Servidor do MOM --AMQP--> topico
//                                                                                       Mediador <--assina--

const env = process.env;

// ---- Sockets: chat entre usuarios, com o Espiao no meio ----
export const ESPIAO_HOST = env.ESPIAO_HOST ?? 'localhost';
export const ESPIAO_PORTA_CHAT = Number(env.ESPIAO_PORTA_CHAT ?? 4000); // TCP cru
export const ESPIAO_PORTA_WEB = Number(env.ESPIAO_PORTA_WEB ?? 3100); // tela do espiao
export const USUARIO_PORTA_WEB = Number(env.PORTA ?? 3001); // tela de cada usuario (3001, 3002...)

// ---- RPC: espiao -> servidor do MOM ----
export const MOM_HOST = env.MOM_HOST ?? 'localhost';
export const MOM_PORTA_RPC = Number(env.MOM_PORTA_RPC ?? 5100);

// ---- MOM (RabbitMQ) ----
export const AMQP_URL = env.AMQP_URL ?? 'amqp://localhost';
export const EXCHANGE_SUSPEITAS = 'ppd.suspeitas'; // exchange do tipo topic
export const RK_SUSPEITA = 'chat.suspeita'; // routing key de cada notificacao
export const BINDING_MEDIADOR = 'chat.#';
// Fila duravel do mediador: se ele estiver desligado, as notificacoes ficam ARMAZENADAS no MOM.
export const FILA_MEDIADOR = 'ppd.mediador';
export const MEDIADOR_PORTA_WEB = Number(env.MEDIADOR_PORTA_WEB ?? 3200);

// ---- Protocolo do chat (TCP, uma mensagem JSON por linha) ----

/** Usuario -> Espiao */
export type DoUsuario =
  | { tipo: 'entrar'; nome: string }
  | { tipo: 'mensagem'; texto: string };

/** Espiao -> Usuario */
export type ParaUsuario =
  | { tipo: 'bem-vindo'; nome: string; online: string[] }
  | { tipo: 'mensagem'; de: string; texto: string; em: number }
  | { tipo: 'sistema'; texto: string; online: string[]; em: number }
  | { tipo: 'erro'; texto: string };

// ---- Interface remota do servidor do MOM (RPC) ----

export interface Notificacao {
  id: string; // uuid gerado pelo espiao
  de: string; // remetente da mensagem suspeita
  texto: string; // mensagem completa
  palavras: string[]; // quais palavras suspeitas casaram
  em: number; // Date.now() de quando o espiao interceptou
}

/** O que o espiao pode chamar no servidor do MOM. */
export interface ApiMom {
  /** Deposita a notificacao no topico. Devolve a routing key usada. */
  publicarSuspeita(n: Notificacao): { publicado: true; topico: string };
  ping(): 'pong';
}
