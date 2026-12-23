using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Application.Products;

/// <summary>Copies the fields that administrators edit between a product and a request.</summary>
internal static class ProductMapper
{
    public static void Apply(SaveProductRequest request, Product product, int userId, DateTimeOffset now)
    {
        product.Sku = request.Sku;
        product.CategoryId = request.CategoryId;
        product.BrandId = request.BrandId;
        product.CorrectStock(request.Stock, userId, now);
        product.TracksSerials = request.TracksSerials ?? product.TracksSerials;
        product.WarrantyMonths = request.WarrantyMonths;
        product.IsQuoteOnly = request.IsQuoteOnly;
        product.IsActive = request.IsActive;
        product.YouTubeVideoId = string.IsNullOrWhiteSpace(request.VideoUrl)
            ? null
            : YouTubeVideo.FindId(request.VideoUrl);
        product.Specs = request.Specs.ToDictionary(
            spec => spec.Key,
            spec => spec.Value.Select(value => value.Trim()).Distinct(StringComparer.OrdinalIgnoreCase).ToArray());
        ApplyText(Language.Vi, request.Vi);
        ApplyText(Language.En, request.En);
        ApplyPrice(CurrencyCode.Vnd, request.PriceVnd);
        ApplyPrice(CurrencyCode.Usd, request.PriceUsd);
        var tiers = (request.PriceTiers ?? []).ToDictionary(t => (t.CurrencyCode, t.MinQuantity));
        foreach (var current in product.PriceTiers.ToArray())
        {
            if (tiers.Remove((current.CurrencyCode, current.MinQuantity), out var tier))
            {
                current.Price = tier.Price;
            }
            else
            {
                product.PriceTiers.Remove(current);
            }
        }
        foreach (var tier in tiers.Values)
        {
            product.PriceTiers.Add(new ProductPriceTier
            {
                CurrencyCode = tier.CurrencyCode,
                MinQuantity = tier.MinQuantity,
                Price = tier.Price
            });
        }

        var resellerPrices = (request.ResellerPrices ?? []).ToDictionary(t => (t.CurrencyCode, t.Level));
        foreach (var current in product.ResellerPrices.ToArray())
        {
            if (resellerPrices.Remove((current.CurrencyCode, current.Level), out var resellerPrice))
            {
                current.Price = resellerPrice.Price;
            }
            else
            {
                product.ResellerPrices.Remove(current);
            }
        }
        foreach (var resellerPrice in resellerPrices.Values)
        {
            product.ResellerPrices.Add(new ProductResellerPrice
            {
                CurrencyCode = resellerPrice.CurrencyCode,
                Level = resellerPrice.Level,
                Price = resellerPrice.Price
            });
        }

        void ApplyText(Language language, ProductText text)
        {
            var name = text.Name.Trim();
            var translation = product.Translations.SingleOrDefault(item => item.Language == language);
            if (translation is null)
            {
                translation = new ProductTranslation { Language = language, Name = name, Slug = text.Slug };
                product.Translations.Add(translation);
            }

            translation.Name = name;
            translation.Slug = text.Slug;
            translation.Description = text.Description.Trim();
            translation.Compatibility = text.Compatibility.Trim();
        }

        void ApplyPrice(CurrencyCode currency, decimal? amount)
        {
            var price = product.Prices.SingleOrDefault(item => item.CurrencyCode == currency);
            if (amount is null)
            {
                if (price is not null)
                {
                    product.Prices.Remove(price);
                }
            }
            else if (price is null)
            {
                product.Prices.Add(new ProductPrice { CurrencyCode = currency, Price = amount.Value });
            }
            else
            {
                price.Price = amount.Value;
            }
        }
    }

    /// <summary>The request that would save the product as it is.</summary>
    public static SaveProductRequest ToRequest(Product product)
    {
        return new(
            product.Sku,
            product.CategoryId,
            product.BrandId,
            product.Stock,
            product.WarrantyMonths,
            product.IsQuoteOnly,
            product.IsActive,
            PriceIn(CurrencyCode.Vnd),
            PriceIn(CurrencyCode.Usd),
            new(product.Specs),
            TextIn(Language.Vi),
            TextIn(Language.En),
            product.Version,
            product.YouTubeVideoId is { } videoId ? YouTubeVideo.ToUrl(videoId) : null,
            PriceTiers: ProductPriceTierDto.FromProduct(product),
            ResellerPrices: ProductResellerPriceDto.FromProduct(product));

        decimal? PriceIn(CurrencyCode currency) =>
            product.Prices.SingleOrDefault(item => item.CurrencyCode == currency)?.Price;

        ProductText TextIn(Language language)
        {
            var translation = product.Translations.Single(item => item.Language == language);
            return new(translation.Name, translation.Slug, translation.Description, translation.Compatibility);
        }
    }
}
