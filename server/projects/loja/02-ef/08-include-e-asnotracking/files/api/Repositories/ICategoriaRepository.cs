public interface ICategoriaRepository
{
    Task<List<Categoria>> ListarComProdutosAsync();
    Task<bool> ExisteAsync(int id);
}
