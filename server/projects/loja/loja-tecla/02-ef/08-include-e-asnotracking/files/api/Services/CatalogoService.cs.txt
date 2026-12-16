public class CatalogoService
{
    private readonly ICategoriaRepository _categorias;

    public CatalogoService(ICategoriaRepository categorias)
    {
        _categorias = categorias;
    }

    public Task<List<Categoria>> ListarAsync() => _categorias.ListarComProdutosAsync();
}
