import { Produto } from './produto';
import { Situacao } from './situacao';

export type NovoProduto = Pick<Produto, 'nome' | 'preco' | 'estoque' | 'categoriaId'>;
export type AtualizaProduto = Partial<NovoProduto>;
export type ProdutoResumo = Omit<Produto, 'criadoEm' | 'categoria'>;
export type ProdutoFixo = Readonly<Produto>;

export const ROTULOS: Record<Situacao, string> = {
  disponivel: 'Disponivel',
  ultimas: 'Ultimas unidades',
  esgotado: 'Esgotado'
};
