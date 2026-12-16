public static class LojaEndpoints
{
    public static void MapLoja(this IEndpointRouteBuilder app)
    {
        app.MapGet("/api/produtos", (ProdutoService produtos, decimal? precoMax) =>
            produtos.ListarAsync(precoMax));

        app.MapGet("/api/catalogo", (CatalogoService catalogo) => catalogo.ListarAsync());

        app.MapPost("/api/produtos", async (NovoProduto dados, ProdutoService produtos) =>
        {
            var produto = await produtos.CriarAsync(dados.Nome, dados.Preco, dados.Estoque, dados.CategoriaId);
            return Results.Created("/api/produtos/" + produto.Id, produto);
        });

        app.MapPut("/api/produtos/{id}/preco", async (int id, decimal preco, ProdutoService produtos) =>
            await produtos.AtualizarPrecoAsync(id, preco) ? Results.NoContent() : Results.NotFound());

        app.MapDelete("/api/produtos/{id}", async (int id, ProdutoService produtos) =>
            await produtos.RemoverAsync(id) ? Results.NoContent() : Results.NotFound());

        app.MapGet("/api/frete/{cep}", async (string cep) =>
            new { cep, valor = await Frete.CalcularAsync(cep) });
    }
}
