import { describe, expect, it } from 'vitest';
import { validarNotificacao } from './validar.ts';

const ok = { id: 'a1', de: 'ana', texto: 'vamos atacar', palavras: ['atacar'], em: 1700000000000 };

describe('validarNotificacao', () => {
  it('aceita uma notificacao valida', () => {
    expect(validarNotificacao(ok)).toEqual(ok);
  });

  it('descarta campos extras', () => {
    expect(validarNotificacao({ ...ok, lixo: 1 })).toEqual(ok);
  });

  it('rejeita o que nao e objeto', () => {
    expect(() => validarNotificacao(null)).toThrow();
    expect(() => validarNotificacao('oi')).toThrow();
  });

  it('rejeita campos ausentes ou com tipo errado', () => {
    expect(() => validarNotificacao({ ...ok, id: '' })).toThrow("'id'");
    expect(() => validarNotificacao({ ...ok, de: 3 })).toThrow("'de'");
    expect(() => validarNotificacao({ ...ok, texto: undefined })).toThrow("'texto'");
    expect(() => validarNotificacao({ ...ok, em: 'agora' })).toThrow("'em'");
  });

  it('rejeita lista de palavras vazia ou mista', () => {
    expect(() => validarNotificacao({ ...ok, palavras: [] })).toThrow("'palavras'");
    expect(() => validarNotificacao({ ...ok, palavras: ['a', 1] })).toThrow("'palavras'");
  });
});
