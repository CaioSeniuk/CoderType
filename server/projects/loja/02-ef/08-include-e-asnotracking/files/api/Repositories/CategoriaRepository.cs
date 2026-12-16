using Microsoft.EntityFrameworkCore;

public class CategoriaRepository : ICategoriaRepository
{
    private readonly LojaContext _context;

    public CategoriaRepository(LojaContext context)
    {
        _context = context;
    }

    public Task<List<Categoria>> ListarComProdutosAsync() =>
        _context.Categorias
            .Include(c => c.Produtos)
            .AsNoTracking()
            .ToListAsync();

    public Task<bool> ExisteAsync(int id) =>
        _context.Categorias.AnyAsync(c => c.Id == id);
}
