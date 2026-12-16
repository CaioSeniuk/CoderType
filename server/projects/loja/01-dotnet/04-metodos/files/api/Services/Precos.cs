public static class Precos
{
    public static decimal Somar(decimal a, decimal b)
    {
        return a + b;
    }

    public static decimal Media(params decimal[] valores)
    {
        return valores.Sum() / valores.Length;
    }

    public static decimal ComDesconto(decimal preco, decimal percentual) =>
        Math.Round(preco - preco * percentual / 100, 2);
}
