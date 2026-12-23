namespace Shop.Application.Products;

public interface IProductDescriptionModel
{
    bool Available { get; }

    Task<DraftNames?> GenerateAsync(ProductDescriptionFacts facts, CancellationToken ct);
}
