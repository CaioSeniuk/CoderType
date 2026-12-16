public class Carrinho
{
    private readonly List<ItemCarrinho> _itens = new();
    private readonly Dictionary<int, ItemCarrinho> _porProduto = new();

    public IReadOnlyList<ItemCarrinho> Itens => _itens;

    public void Adicionar(Produto produto, int quantidade = 1)
    {
        if (_porProduto.TryGetValue(produto.Id, out var item))
        {
            item.Somar(quantidade);
            return;
        }

        var novo = new ItemCarrinho(produto, quantidade);
        _itens.Add(novo);
        _porProduto[produto.Id] = novo;
    }

    public decimal Total(IDesconto? desconto = null)
    {
        decimal total = 0;

        foreach (var item in _itens)
        {
            total += item.Subtotal;
        }

        return desconto?.Aplicar(total) ?? total;
    }
}
