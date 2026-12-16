public static class Vitrine
{
    public static List<string> Numerar(string[] nomes)
    {
        var linhas = new List<string>();

        for (int i = 0; i < nomes.Length; i++)
        {
            linhas.Add($"{i + 1}. {nomes[i]}");
        }

        return linhas;
    }

    public static int ContarLetras(string[] nomes)
    {
        int total = 0;

        foreach (var nome in nomes)
        {
            total += nome.Length;
        }

        return total;
    }
}
