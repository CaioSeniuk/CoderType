public interface IDesconto
{
    decimal Aplicar(decimal total);
}

public abstract class DescontoBase : IDesconto
{
    public string Nome { get; init; } = "";

    public abstract decimal Aplicar(decimal total);
}

public class DescontoPercentual : DescontoBase
{
    public decimal Percentual { get; init; }

    public override decimal Aplicar(decimal total) =>
        Precos.ComDesconto(total, Percentual);
}
