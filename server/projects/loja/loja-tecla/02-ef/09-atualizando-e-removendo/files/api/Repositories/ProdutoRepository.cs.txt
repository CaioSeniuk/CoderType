using Microsoft.EntityFrameworkCore;

public class ProdutoRepository : IProdutoRepository
{
    private readonly LojaContext _context;

    public ProdutoRepository(LojaContext context)
    {
        _context = context;
    }

    public async Task<Produto> AdicionarAsync(Produto produto)
    {
        _context.Produtos.Add(produto);
        await _context.SaveChangesAsync();

        return produto;
    }

    public Task<List<Produto>> ListarAsync(decimal? precoMax = null)
    {
        var consulta = _context.Produtos.AsQueryable();

        if (precoMax is not null)
        {
            consulta = consulta.Where(p => p.Preco <= precoMax);
        }

        return consulta.OrderBy(p => p.Nome).ToListAsync();
    }

    public Task<Produto?> BuscarPorNomeAsync(string nome) =>
        _context.Produtos.FirstOrDefaultAsync(p => p.Nome == nome);

    public Task<int> ContarAsync() => _context.Produtos.CountAsync();

    public async Task<bool> AtualizarPrecoAsync(int id, decimal preco)
    {
        var produto = await _context.Produtos.FindAsync(id);

        if (produto is null)
        {
            return false;
        }

        produto.Preco = preco;
        await _context.SaveChangesAsync();
        return true;
    }

    public async Task<bool> RemoverAsync(int id)
    {
        var produto = await _context.Produtos.FindAsync(id);

        if (produto is null)
        {
            return false;
        }

        _context.Produtos.Remove(produto);
        await _context.SaveChangesAsync();
        return true;
    }

    public Task<int> RemoverCarosAsync(decimal limite) =>
        _context.Produtos.Where(p => p.Preco > limite).ExecuteDeleteAsync();
}
