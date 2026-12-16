using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

public class CategoriaConfig : IEntityTypeConfiguration<Categoria>
{
    public void Configure(EntityTypeBuilder<Categoria> e)
    {
        e.HasData(
            new Categoria { Id = 1, Nome = "Teclados" },
            new Categoria { Id = 2, Nome = "Mouses" });
    }
}

public class ProdutoInicial : IEntityTypeConfiguration<Produto>
{
    public void Configure(EntityTypeBuilder<Produto> e)
    {
        e.HasData(
            new Produto { Id = 1, Nome = "Teclado Mecanico", Preco = 199.90m, Estoque = 12, CategoriaId = 1, CriadoEm = new DateTime(2026, 1, 1) },
            new Produto { Id = 2, Nome = "Mouse Sem Fio", Preco = 89.90m, Estoque = 3, CategoriaId = 2, CriadoEm = new DateTime(2026, 1, 1) });
    }
}
