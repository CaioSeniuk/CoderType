using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

public class ProdutoConfig : IEntityTypeConfiguration<Produto>
{
    public void Configure(EntityTypeBuilder<Produto> e)
    {
        e.ToTable("produtos");
        e.HasKey(p => p.Id);
        e.Property(p => p.Nome).IsRequired().HasMaxLength(100);
        e.Property(p => p.Preco).HasPrecision(10, 2);
        e.HasIndex(p => p.Nome).IsUnique();
    }
}
