public static class Regras
{
    public static string Situacao(int estoque)
    {
        if (estoque == 0)
        {
            return "Esgotado";
        }
        else if (estoque <= 5)
        {
            return "Ultimas unidades";
        }
        else
        {
            return "Disponivel";
        }
    }

    public static string Faixa(decimal preco) => preco switch
    {
        >= 500 => "Premium",
        >= 100 => "Intermediario",
        _ => "Basico"
    };
}
