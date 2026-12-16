public static class Relatorio
{
    public static IEnumerable<Produto> EmFalta(IEnumerable<Produto> produtos) =>
        produtos.Where(p => p.Estoque == 0);

    public static IEnumerable<string> NomesOrdenados(IEnumerable<Produto> produtos) =>
        produtos.OrderBy(p => p.Nome).Select(p => p.Nome);

    public static decimal ValorEmEstoque(IEnumerable<Produto> produtos) =>
        produtos.Sum(p => p.Preco * p.Estoque);

    public static bool TemCaro(IEnumerable<Produto> produtos) =>
        produtos.Any(p => p.Preco > 500);
}
