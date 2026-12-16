public static class LojaEndpoints
{
    public static void MapLoja(this IEndpointRouteBuilder app)
    {
        var api = app.MapGroup("/api").RequireRateLimiting("por-ip");

        api.MapGet("/produtos", (ProdutoService produtos, decimal? precoMax) =>
            produtos.ListarAsync(precoMax));

        api.MapGet("/catalogo", (CatalogoService catalogo) => catalogo.ListarAsync());

        api.MapPost("/produtos", async (NovoProduto dados, ProdutoService produtos) =>
        {
            var erros = Validar(dados.Nome, dados.Preco, dados.Estoque);

            if (erros.Count > 0)
            {
                return Results.ValidationProblem(erros);
            }

            var (produto, regras) = await produtos.CriarAsync(dados.Nome, dados.Preco, dados.Estoque, dados.CategoriaId);

            return produto is null
                ? Results.ValidationProblem(regras)
                : Results.Created("/api/produtos/" + produto.Id, produto);
        });

        api.MapPut("/produtos/{id}/preco", async (int id, decimal preco, ProdutoService produtos) =>
        {
            if (preco <= 0)
            {
                return Results.ValidationProblem(new Dictionary<string, string[]>
                {
                    ["preco"] = ["O preço deve ser maior que zero."]
                });
            }

            return await produtos.AtualizarPrecoAsync(id, preco) ? Results.NoContent() : Results.NotFound();
        });

        api.MapDelete("/produtos/{id}", async (int id, ProdutoService produtos) =>
            await produtos.RemoverAsync(id) ? Results.NoContent() : Results.NotFound());

        api.MapGet("/frete/{cep}", async (string cep) =>
            new { cep, valor = await Frete.CalcularAsync(cep) });
    }

    private static Dictionary<string, string[]> Validar(string? nome, decimal preco, int estoque)
    {
        var erros = new Dictionary<string, string[]>();

        if (string.IsNullOrWhiteSpace(nome) || nome.Trim().Length > 100)
        {
            erros["nome"] = ["O nome é obrigatório e tem no máximo 100 caracteres."];
        }

        if (preco <= 0)
        {
            erros["preco"] = ["O preço deve ser maior que zero."];
        }

        if (estoque < 0)
        {
            erros["estoque"] = ["O estoque não pode ser negativo."];
        }

        return erros;
    }
}
