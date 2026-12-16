public class ProdutoService
{
    private readonly IProdutoRepository _repositorio;
    private readonly ICategoriaRepository _categorias;

    public ProdutoService(IProdutoRepository repositorio, ICategoriaRepository categorias)
    {
        _repositorio = repositorio;
        _categorias = categorias;
    }

    public async Task<(Produto? Produto, Dictionary<string, string[]> Erros)> CriarAsync(
        string nome, decimal preco, int estoque, int categoriaId)
    {
        var erros = new Dictionary<string, string[]>();

        if (!await _categorias.ExisteAsync(categoriaId))
        {
            erros["categoriaId"] = ["A categoria não existe."];
        }

        if (await _repositorio.BuscarPorNomeAsync(nome.Trim()) is not null)
        {
            erros["nome"] = ["Já existe um produto com esse nome."];
        }

        if (erros.Count > 0)
        {
            return (null, erros);
        }

        var produto = new Produto
        {
            Nome = nome.Trim(),
            Preco = preco,
            Estoque = estoque,
            CategoriaId = categoriaId
        };

        return (await _repositorio.AdicionarAsync(produto), erros);
    }

    public Task<List<Produto>> ListarAsync(decimal? precoMax = null) =>
        _repositorio.ListarAsync(precoMax);

    public Task<Produto?> BuscarPorNomeAsync(string nome) =>
        _repositorio.BuscarPorNomeAsync(nome);

    public Task<int> ContarAsync() => _repositorio.ContarAsync();

    public Task<bool> AtualizarPrecoAsync(int id, decimal preco) =>
        _repositorio.AtualizarPrecoAsync(id, preco);

    public Task<bool> RemoverAsync(int id) => _repositorio.RemoverAsync(id);

    public Task<int> RemoverCarosAsync(decimal limite) => _repositorio.RemoverCarosAsync(limite);
}
