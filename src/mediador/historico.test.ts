import { describe, expect, it } from 'vitest';
import { criarHistorico, LIMITE } from './historico.ts';

const nova = (i: number) => ({ id: String(i), de: 'x', texto: 't', palavras: ['p'], em: i });

describe('historico', () => {
  it('guarda na ordem de chegada', () => {
    const h = criarHistorico();
    h.adicionar(nova(1));
    h.adicionar(nova(2));
    expect(h.todos().map((n) => n.id)).toEqual(['1', '2']);
  });

  it('mantem so as ultimas LIMITE', () => {
    const h = criarHistorico();
    for (let i = 0; i < LIMITE + 5; i++) h.adicionar(nova(i));
    expect(h.todos()).toHaveLength(LIMITE);
    expect(h.todos()[0].id).toBe('5');
  });
});
