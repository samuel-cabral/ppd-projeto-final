// Filtro de palavras suspeitas: funcao pura, sem rede e sem estado.
// Ignora maiusculas e acentos e so casa palavra inteira ("bomba" nao casa em "bombardeio").

/** Minusculo e sem acento: "Ação" vira "acao". */
function normalizar(s: string): string {
  return s.normalize('NFD').replace(/\p{Diacritic}/gu, '').toLowerCase();
}

/** Devolve as palavras suspeitas (como cadastradas) que aparecem no texto. */
export function palavrasSuspeitas(texto: string, suspeitas: string[]): string[] {
  // quebra o texto em palavras: tudo que nao for letra ou numero separa
  const palavrasDoTexto = new Set(normalizar(texto).split(/[^\p{L}\p{N}]+/u));
  return suspeitas.filter((p) => {
    const n = normalizar(p).trim();
    return n !== '' && palavrasDoTexto.has(n);
  });
}
