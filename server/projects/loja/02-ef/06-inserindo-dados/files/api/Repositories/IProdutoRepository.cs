public interface IProdutoRepository
{
    Task<Produto> AdicionarAsync(Produto produto);
}
