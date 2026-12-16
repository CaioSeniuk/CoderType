public class ItemCarrinho
{
    public Produto Produto { get; }
    public int Quantidade { get; private set; }

    public ItemCarrinho(Produto produto, int quantidade)
    {
        Produto = produto;
        Quantidade = quantidade;
    }

    public decimal Subtotal => Produto.Preco * Quantidade;

    public void Somar(int quantidade)
    {
        Quantidade += quantidade;
    }
}
