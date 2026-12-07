// Validacao pura de uma Notificacao recebida por RPC. Sem rede, facil de testar.
import type { Notificacao } from '../shared/contratos.ts';

/** Devolve a notificacao tipada ou lanca Error com o motivo. */
export function validarNotificacao(x: unknown): Notificacao {
  if (typeof x !== 'object' || x === null) throw new Error('notificacao deve ser um objeto');
  const n = x as Record<string, unknown>;
  if (typeof n.id !== 'string' || !n.id) throw new Error("campo 'id' invalido");
  if (typeof n.de !== 'string' || !n.de) throw new Error("campo 'de' invalido");
  if (typeof n.texto !== 'string' || !n.texto) throw new Error("campo 'texto' invalido");
  if (!Array.isArray(n.palavras) || n.palavras.length === 0 || !n.palavras.every((p) => typeof p === 'string')) {
    throw new Error("campo 'palavras' deve ser uma lista nao vazia de textos");
  }
  if (typeof n.em !== 'number' || !Number.isFinite(n.em)) throw new Error("campo 'em' invalido");
  return { id: n.id, de: n.de, texto: n.texto, palavras: n.palavras as string[], em: n.em };
}
