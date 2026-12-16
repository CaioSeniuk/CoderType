import { API_URL } from './config';
import { NovoProduto } from './formularios';
import { Produto } from './produto';
import { lerProdutos } from './validacao';

async function pedir(caminho: string, opcoes?: RequestInit): Promise<unknown> {
  const resposta = await fetch(API_URL + caminho, opcoes);

  if (!resposta.ok) {
    throw new Error('Falha ' + resposta.status + ' em ' + caminho);
  }

  return resposta.status === 204 ? null : resposta.json();
}

export async function buscarProdutos(): Promise<Produto[]> {
  return lerProdutos(await pedir('/produtos'));
}

export async function criarProduto(dados: NovoProduto): Promise<Produto> {
  const criado = await pedir('/produtos', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(dados)
  });

  return criado as Produto;
}
