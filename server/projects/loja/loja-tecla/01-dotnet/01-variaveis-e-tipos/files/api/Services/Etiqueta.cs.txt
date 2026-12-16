public static class Etiqueta
{
    public static string Montar()
    {
        string nome = "Teclado Mecanico";
        decimal preco = 199.90m;
        int estoque = 12;
        bool ativo = true;
        var marca = "Tecla";

        return $"{marca} {nome} - R$ {preco} ({estoque} em estoque, ativo: {ativo})";
    }
}
