// Historico em memoria das ultimas notificacoes, para o navegador que conecta depois.
import type { Notificacao } from '../shared/contratos.ts';

export const LIMITE = 100;

export function criarHistorico() {
  const itens: Notificacao[] = [];
  return {
    adicionar(n: Notificacao): void {
      itens.push(n);
      if (itens.length > LIMITE) itens.shift(); // descarta a mais antiga
    },
    todos: (): Notificacao[] => [...itens],
  };
}
