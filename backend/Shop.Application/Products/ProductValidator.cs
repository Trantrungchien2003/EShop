using Shop.Application.Brands;
using Shop.Application.Categories;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Application.Products;

/// <summary>Checks the product rules that attributes on the request cannot check.</summary>
public class ProductValidator(
    IProductRepository products,
    ICategoryRepository categories,
    IBrandRepository brands,
    TimeProvider timeProvider)
{
    private const int MaxSpecValues = 20;

    private const int MaxSpecValueLength = 100;

    private const string ReservedSlugMessage = "This address is reserved for the shop. Choose another one.";

    /// <param name="product">Null when adding a product.</param>
    /// <returns>The messages by request field in JSON form. Empty when the request is valid.</returns>
    public async Task<Dictionary<string, string[]>> FindErrorsAsync(
        SaveProductRequest request, Product? product, CancellationToken cancellationToken)
    {
        var errors = FindPriceAndSpecErrors(request);

        if (ProductSlugs.Reserved.Contains(request.Vi.Slug))
        {
            errors["vi.slug"] = [ReservedSlugMessage];
        }

        if (ProductSlugs.Reserved.Contains(request.En.Slug))
        {
            errors["en.slug"] = [ReservedSlugMessage];
        }

        if (!IsValidVideoUrl(request.VideoUrl))
        {
            errors["videoUrl"] = ["Enter a valid YouTube link."];
        }

        if (await categories.FindAsync(request.CategoryId, cancellationToken) is null)
        {
            errors["categoryId"] = ["The category does not exist."];
        }

        if (await brands.FindAsync(request.BrandId, cancellationToken) is null)
        {
            errors["brandId"] = ["The brand does not exist."];
        }

        var changesTracking = request.TracksSerials is { } tracks && tracks != (product?.TracksSerials ?? false);
        if (changesTracking && (request.Stock != 0 || product is { Stock: not 0 }
            || (product is not null && await products.HasSerialTrackingDependenciesAsync(product.Id, cancellationToken))))
        {
            errors["tracksSerials"] = ["Changing serial tracking requires zero stock, no in-stock serials and no confirmed orders."];
        }

        if (product is not null)
        {
            if (!product.CanCorrectStock(request.Stock))
            {
                errors["stock"] = ["Use receipts and removals to change stock for a serial-tracked product."];
            }

            if (request.Version is null)
            {
                errors["version"] = ["The version is required when editing."];
            }

            if (request.IsQuoteOnly
                && await products.HasSaleEndingAfterAsync(product.Id, timeProvider.GetUtcNow(), cancellationToken))
            {
                errors["isQuoteOnly"] = ["The product has a running or upcoming sale. End the sale first."];
            }
        }

        return errors;
    }

    /// <summary>Blank removes the video; any other value must be a recognized YouTube link.</summary>
    public static bool IsValidVideoUrl(string? videoUrl) =>
        string.IsNullOrWhiteSpace(videoUrl) || YouTubeVideo.FindId(videoUrl) is not null;

    /// <summary>The rules that need nothing but the request.</summary>
    /// <returns>The messages by request field in JSON form.</returns>
    public static Dictionary<string, string[]> FindPriceAndSpecErrors(SaveProductRequest request)
    {
        Dictionary<string, string[]> errors = [];
        CheckPrice("priceVnd", CurrencyCode.Vnd, request.PriceVnd);
        CheckPrice("priceUsd", CurrencyCode.Usd, request.PriceUsd);
        CheckTiers(request, errors);
        CheckResellerPrices(request, errors);
        CheckSpecs(request.Specs, errors);
        return errors;

        void CheckPrice(string field, CurrencyCode currency, decimal? price)
        {
            if (request.IsQuoteOnly)
            {
                if (price is not null)
                {
                    errors[field] = ["A quote-only product has no price."];
                }
            }
            else if (price is null)
            {
                errors[field] = ["A fixed-price product needs a price in both currencies."];
            }
            else if (!Money.IsValidPrice(currency, price.Value))
            {
                errors[field] = ["The price must be above zero, with no decimals in VND and at most two in USD."];
            }
        }
    }

    private static void CheckResellerPrices(SaveProductRequest request, Dictionary<string, string[]> errors)
    {
        var prices = request.ResellerPrices ?? [];
        HashSet<(int, CurrencyCode)> seen = [];
        for (var index = 0; index < prices.Length; index++)
        {
            var price = prices[index];
            var field = $"resellerPrices[{index}]";
            if (price is null || !Enum.IsDefined(price.CurrencyCode))
            {
                errors[$"{field}.currencyCode"] = ["Choose VND or USD."];
                continue;
            }
            if (price.Level is < 1 or > 3 || !seen.Add((price.Level, price.CurrencyCode)))
            {
                errors[$"{field}.level"] = ["Choose a distinct level from 1 to 3 per currency."];
            }
            var original = price.CurrencyCode == CurrencyCode.Vnd ? request.PriceVnd : request.PriceUsd;
            if (request.IsQuoteOnly || original is null || price.Price >= original || !Money.IsValidPrice(price.CurrencyCode, price.Price))
            {
                errors[$"{field}.price"] = ["Enter a valid unit price below the product price."];
            }
        }
    }

    private static void CheckTiers(SaveProductRequest request, Dictionary<string, string[]> errors)
    {
        var tiers = request.PriceTiers ?? [];
        Dictionary<CurrencyCode, SortedDictionary<int, decimal>> prices = [];
        for (var index = 0; index < tiers.Length; index++)
        {
            var tier = tiers[index];
            var field = $"priceTiers[{index}]";
            if (tier is null || !Enum.IsDefined(tier.CurrencyCode))
            {
                errors[$"{field}.currencyCode"] = ["Choose VND or USD."];
                continue;
            }

            if (!prices.TryGetValue(tier.CurrencyCode, out var amounts))
            {
                amounts = [];
                prices.Add(tier.CurrencyCode, amounts);
            }
            if (amounts.Count >= 5 || tier.MinQuantity is < 2 or > 9999 || amounts.ContainsKey(tier.MinQuantity))
            {
                errors[$"{field}.minQuantity"] = ["Enter up to five distinct quantities from 2 to 9999 per currency."];
                continue;
            }

            var original = tier.CurrencyCode == CurrencyCode.Vnd ? request.PriceVnd : request.PriceUsd;
            if (request.IsQuoteOnly || original is null || tier.Price >= original
                || !Money.IsValidPrice(tier.CurrencyCode, tier.Price))
            {
                errors[$"{field}.price"] = ["Enter a valid unit price below the product price."];
            }
            amounts.Add(tier.MinQuantity, tier.Price);
        }

        for (var index = 0; index < tiers.Length; index++)
        {
            var tier = tiers[index];
            if (tier is not null && prices.TryGetValue(tier.CurrencyCode, out var amounts)
                && amounts.Any(pair => pair.Key < tier.MinQuantity && pair.Value <= tier.Price))
            {
                errors[$"priceTiers[{index}].price"] = ["A larger quantity needs a lower price."];
            }
        }
    }

    internal static void CheckSpecs(Dictionary<string, string[]> specs, Dictionary<string, string[]> errors)
    {
        // The values can be null here, because JSON may contain null anywhere.
        foreach (var (key, values) in specs)
        {
            if (!SpecKeys.All.Contains(key))
            {
                errors[$"specs.{key}"] = ["This spec is not supported."];
            }
            else if (values is not { Length: > 0 and <= MaxSpecValues }
                || values.Any(value => string.IsNullOrWhiteSpace(value) || value.Length > MaxSpecValueLength))
            {
                errors[$"specs.{key}"] =
                    [$"Enter 1 to {MaxSpecValues} values of at most {MaxSpecValueLength} characters."];
            }
        }
    }
}
