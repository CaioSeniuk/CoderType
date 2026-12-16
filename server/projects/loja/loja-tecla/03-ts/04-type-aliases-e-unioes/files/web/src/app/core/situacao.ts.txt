export type Situacao = 'disponivel' | 'ultimas' | 'esgotado';
export type Ordenacao = 'nome' | 'preco';
export type IdProduto = number | string;

export type ResultadoBusca =
  | { ok: true; quantidade: number }
  | { ok: false; mensagem: string };

export function descrever(r: ResultadoBusca): string {
  if (r.ok) {
    return r.quantidade + ' produtos encontrados';
  }
  return r.mensagem;
}
