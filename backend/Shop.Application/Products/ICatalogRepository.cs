using Shop.Application.Common;

namespace Shop.Application.Products;

/// <summary>Reads what customers may see. Hidden products are never returned.</summary>
public interface ICatalogRepository
{
    /// <summary>The newest first.</summary>
    Task<PagedResult<ProductCardDto>> SearchAsync(CatalogQuery query, CancellationToken cancellationToken);
}
