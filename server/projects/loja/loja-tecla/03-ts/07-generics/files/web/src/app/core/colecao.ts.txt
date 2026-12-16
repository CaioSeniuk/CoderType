export interface Resposta<T> {
  dados: T;
  total: number;
}

export class Colecao<T extends { id: number }> {
  private itens: T[] = [];

  adicionar(item: T): void {
    this.itens.push(item);
  }

  buscar(id: number): T | undefined {
    return this.itens.find(i => i.id === id);
  }

  remover(id: number): void {
    this.itens = this.itens.filter(i => i.id !== id);
  }

  todos(): Resposta<T[]> {
    return { dados: [...this.itens], total: this.itens.length };
  }
}

export function primeiro<T>(itens: T[]): T | undefined {
  return itens[0];
}
