public class ProdutoService
{
    private readonly IProdutoRepository _repositorio;

    public ProdutoService(IProdutoRepository repositorio)
    {
        _repositorio = repositorio;
    }

    public Task<Produto> CriarAsync(string nome, decimal preco, int estoque, int categoriaId)
    {
        var produto = new Produto
        {
            Nome = nome,
            Preco = preco,
            Estoque = estoque,
            CategoriaId = categoriaId
        };

        return _repositorio.AdicionarAsync(produto);
    }

    public Task<List<Produto>> ListarAsync(decimal? precoMax = null) =>
        _repositorio.ListarAsync(precoMax);

    public Task<Produto?> BuscarPorNomeAsync(string nome) =>
        _repositorio.BuscarPorNomeAsync(nome);

    public Task<int> ContarAsync() => _repositorio.ContarAsync();
}
