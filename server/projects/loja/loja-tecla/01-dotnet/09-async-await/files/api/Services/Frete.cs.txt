public static class Frete
{
    public static async Task<decimal> CalcularAsync(string cep)
    {
        await Task.Delay(300);
        return cep.StartsWith("5") ? 15m : 25m;
    }

    public static async Task<decimal[]> CalcularVariosAsync(string[] ceps)
    {
        var tarefas = ceps.Select(CalcularAsync);
        return await Task.WhenAll(tarefas);
    }
}
