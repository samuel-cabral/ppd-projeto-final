import { describe, it, expect } from 'vitest';
import { palavrasSuspeitas } from './filtro.ts';

const lista = ['bomba', 'ataque', 'senha'];

describe('palavrasSuspeitas', () => {
  it('acha palavra presente', () => {
    expect(palavrasSuspeitas('vou plantar uma bomba', lista)).toEqual(['bomba']);
  });
  it('ignora maiusculas', () => {
    expect(palavrasSuspeitas('BOMBA!', lista)).toEqual(['bomba']);
  });
  it('ignora acentos nos dois lados', () => {
    expect(palavrasSuspeitas('minha SÊNHA', ['sênha'])).toEqual(['sênha']);
    expect(palavrasSuspeitas('a senha', ['SÉNHA'])).toEqual(['SÉNHA']);
  });
  it('so casa palavra inteira', () => {
    expect(palavrasSuspeitas('bombardeio e ataques', lista)).toEqual([]);
  });
  it('acha varias palavras', () => {
    expect(palavrasSuspeitas('ataque com bomba, senha: 123', lista)).toEqual(['bomba', 'ataque', 'senha']);
  });
  it('texto limpo ou lista vazia nao casa nada', () => {
    expect(palavrasSuspeitas('bom dia', lista)).toEqual([]);
    expect(palavrasSuspeitas('bomba', [])).toEqual([]);
    expect(palavrasSuspeitas('bomba', ['', '  '])).toEqual([]);
  });
});
