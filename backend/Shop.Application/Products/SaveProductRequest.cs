using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Shop.Domain.Products;

namespace Shop.Application.Products;

/// <summary>A whole product. <see cref="ProductValidator"/> checks the rules that depend on several fields.</summary>
/// <param name="PriceVnd">Entered by staff, never converted from <paramref name="PriceUsd"/> or the other way.</param>
/// <param name="PriceUsd">Both prices are required for a fixed price, and neither is allowed when quote-only.</param>
/// <param name="Specs">Values by key; see <see cref="Domain.Products.SpecKeys"/>.</param>
/// <param name="Version">The version that was opened for editing. Not used when adding.</param>
/// <param name="VideoUrl">Optional YouTube video URL; blank removes the video.</param>
public sealed record SaveProductRequest(
    [Required, MaxLength(50), RegularExpression("^[A-Za-z0-9]+([._-][A-Za-z0-9]+)*$")] string Sku,
    [property: JsonRequired] int CategoryId,
    [property: JsonRequired] int BrandId,
    [property: JsonRequired][Range(0, Product.MaxStock)] int Stock,
    [property: JsonRequired][Range(0, 120)] int WarrantyMonths,
    [property: JsonRequired] bool IsQuoteOnly,
    [property: JsonRequired] bool IsActive,
    decimal? PriceVnd,
    decimal? PriceUsd,
    [Required] Dictionary<string, string[]> Specs,
    [Required] ProductText Vi,
    [Required] ProductText En,
    byte[]? Version = null,
    [MaxLength(200)] string? VideoUrl = null,
    bool? TracksSerials = null,
    ProductPriceTierDto[]? PriceTiers = null,
    ProductResellerPriceDto[]? ResellerPrices = null);
