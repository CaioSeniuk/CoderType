public interface IProdutoRepository
{
    Task<Produto> AdicionarAsync(Produto produto);
    Task<List<Produto>> ListarAsync(decimal? precoMax = null);
    Task<Produto?> BuscarPorNomeAsync(string nome);
    Task<int> ContarAsync();
    Task<bool> AtualizarPrecoAsync(int id, decimal preco);
    Task<bool> RemoverAsync(int id);
    Task<int> RemoverCarosAsync(decimal limite);
}
