using Shop.Application.Common;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Application.Discounts;

/// <summary>Lets administrators schedule, edit, end and delete percentage sales.</summary>
public class DiscountService(IDiscountRepository discounts, TimeProvider timeProvider)
{
    public Task<PagedResult<DiscountDto>> SearchAsync(DiscountQuery query, CancellationToken cancellationToken) =>
        discounts.SearchAsync(query, timeProvider.GetUtcNow(), cancellationToken);

    public Task<DiscountDto?> GetAsync(int id, CancellationToken cancellationToken) =>
        discounts.GetAsync(id, timeProvider.GetUtcNow(), cancellationToken);

    /// <returns>The created discount ids, in the order of the distinct product ids.</returns>
    /// <exception cref="InvalidValueException">The dates or one or more products break a sale rule.</exception>
    /// <exception cref="OutdatedVersionException">A product changed while the sale was being saved.</exception>
    public async Task<int[]> CreateAsync(CreateDiscountsRequest request, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var startAt = request.StartAt ?? now;
        var productIds = request.ProductIds.Distinct().ToArray();

        Dictionary<string, string[]> errors = [];
        if (productIds.Length is 0 or > 100)
        {
            errors["productIds"] = ["Select between 1 and 100 products."];
        }

        if (startAt < now)
        {
            errors["startAt"] = ["The start time must not be in the past."];
        }

        if (request.EndAt <= startAt)
        {
            errors["endAt"] = ["The end time must be after the start time."];
        }

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        // Load tracked products before checking overlaps so saving catches concurrent edits to them.
        var products = await discounts.FindProductsAsync(productIds, cancellationToken);
        var productsById = products.ToDictionary(product => product.Id);
        var overlappingIds = await discounts.FindOverlappingProductIdsAsync(
            productsById.Keys, startAt, request.EndAt, exceptDiscountId: null, cancellationToken);

        foreach (var productId in productIds)
        {
            if (!productsById.TryGetValue(productId, out var product))
            {
                errors[$"products.{productId}"] = [FormatCode(DiscountErrorCode.NotFound)];
            }
            else if (FindProductError(product, request.Percent, overlappingIds) is { } code)
            {
                errors[$"products.{productId}"] = [FormatCode(code)];
            }
        }

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        List<ProductDiscount> created = [];
        foreach (var productId in productIds)
        {
            var product = productsById[productId];
            var discount = new ProductDiscount
            {
                Percent = request.Percent,
                StartAt = startAt,
                EndAt = request.EndAt,
            };
            product.Discounts.Add(discount);
            discounts.TouchProduct(product);
            created.Add(discount);
        }

        await discounts.SaveChangesAsync(cancellationToken);
        return [.. created.Select(discount => discount.Id)];
    }

    /// <returns>False when the discount does not exist.</returns>
    /// <exception cref="InvalidValueException">The change breaks a sale rule.</exception>
    /// <exception cref="OutdatedVersionException">The product changed while the sale was being saved.</exception>
    public async Task<bool> UpdateAsync(int id, UpdateDiscountRequest request, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var found = await discounts.FindWithProductAsync(id, cancellationToken);
        if (found is null)
        {
            return false;
        }

        var (discount, product) = found.Value;
        switch (discount.StatusAt(now))
        {
            case DiscountStatus.Ended:
                throw new InvalidValueException(new Dictionary<string, string[]>
                {
                    ["endAt"] = ["An ended sale cannot be changed."],
                });

            case DiscountStatus.Running:
                await UpdateRunningAsync(discount, product, request, now, cancellationToken);
                break;

            case DiscountStatus.Upcoming:
                await UpdateUpcomingAsync(discount, product, request, now, cancellationToken);
                break;
        }

        discounts.TouchProduct(product);
        await discounts.SaveChangesAsync(cancellationToken);
        return true;
    }

    /// <returns>False when the discount does not exist.</returns>
    /// <exception cref="InvalidValueException">The sale is not running.</exception>
    /// <exception cref="OutdatedVersionException">The product changed while the sale was being ended.</exception>
    public async Task<bool> EndAsync(int id, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var found = await discounts.FindWithProductAsync(id, cancellationToken);
        if (found is null)
        {
            return false;
        }

        var (discount, product) = found.Value;
        if (discount.StatusAt(now) != DiscountStatus.Running)
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                ["status"] = ["Only a running sale can be ended."],
            });
        }

        discount.EndAt = now;
        discounts.TouchProduct(product);
        await discounts.SaveChangesAsync(cancellationToken);
        return true;
    }

    /// <returns>False when the discount does not exist.</returns>
    /// <exception cref="InvalidValueException">The sale is not upcoming.</exception>
    /// <exception cref="OutdatedVersionException">The product changed while the sale was being deleted.</exception>
    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken)
    {
        var now = timeProvider.GetUtcNow();
        var found = await discounts.FindWithProductAsync(id, cancellationToken);
        if (found is null)
        {
            return false;
        }

        var (discount, product) = found.Value;
        if (discount.StatusAt(now) != DiscountStatus.Upcoming)
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                ["status"] = ["Only an upcoming sale can be deleted."],
            });
        }

        discounts.Remove(discount);
        discounts.TouchProduct(product);
        await discounts.SaveChangesAsync(cancellationToken);
        return true;
    }

    private async Task UpdateRunningAsync(
        ProductDiscount discount,
        Product product,
        UpdateDiscountRequest request,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        Dictionary<string, string[]> errors = [];
        if (request.Percent != discount.Percent)
        {
            errors["percent"] = ["The percent of a running sale cannot be changed."];
        }

        if (request.StartAt != discount.StartAt)
        {
            errors["startAt"] = ["The start time of a running sale cannot be changed."];
        }

        if (request.EndAt <= now)
        {
            errors["endAt"] = ["The end time must be in the future."];
        }

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        var overlappingIds = await discounts.FindOverlappingProductIdsAsync(
            [product.Id], discount.StartAt, request.EndAt, discount.Id, cancellationToken);
        if (overlappingIds.Contains(product.Id))
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                [$"products.{product.Id}"] = [FormatCode(DiscountErrorCode.Overlap)],
            });
        }

        discount.EndAt = request.EndAt;
    }

    private async Task UpdateUpcomingAsync(
        ProductDiscount discount,
        Product product,
        UpdateDiscountRequest request,
        DateTimeOffset now,
        CancellationToken cancellationToken)
    {
        Dictionary<string, string[]> errors = [];
        if (request.StartAt < now)
        {
            errors["startAt"] = ["The start time must not be in the past."];
        }

        if (request.EndAt <= request.StartAt)
        {
            errors["endAt"] = ["The end time must be after the start time."];
        }

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        var overlappingIds = await discounts.FindOverlappingProductIdsAsync(
            [product.Id], request.StartAt, request.EndAt, discount.Id, cancellationToken);
        if (FindProductError(product, request.Percent, overlappingIds) is { } code)
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                [$"products.{product.Id}"] = [FormatCode(code)],
            });
        }

        discount.Percent = request.Percent;
        discount.StartAt = request.StartAt;
        discount.EndAt = request.EndAt;
    }

    private static DiscountErrorCode? FindProductError(
        Product product, int percent, HashSet<int> overlappingIds)
    {
        if (product.IsQuoteOnly)
        {
            return DiscountErrorCode.QuoteOnly;
        }

        if (overlappingIds.Contains(product.Id))
        {
            return DiscountErrorCode.Overlap;
        }

        if (!ReducesBothPrices(product, percent))
        {
            return DiscountErrorCode.PriceTooLow;
        }

        return null;
    }

    private static bool ReducesBothPrices(Product product, int percent)
    {
        var vnd = product.Prices.SingleOrDefault(price => price.CurrencyCode == CurrencyCode.Vnd)?.Price;
        var usd = product.Prices.SingleOrDefault(price => price.CurrencyCode == CurrencyCode.Usd)?.Price;
        return vnd is not null
            && usd is not null
            && SalePrice.Calculate(CurrencyCode.Vnd, vnd.Value, percent) < vnd.Value
            && SalePrice.Calculate(CurrencyCode.Usd, usd.Value, percent) < usd.Value;
    }

    private static string FormatCode(DiscountErrorCode code) => code switch
    {
        DiscountErrorCode.NotFound => "notFound",
        DiscountErrorCode.QuoteOnly => "quoteOnly",
        DiscountErrorCode.Overlap => "overlap",
        DiscountErrorCode.PriceTooLow => "priceTooLow",
        _ => throw new ArgumentOutOfRangeException(nameof(code), code, null),
    };
}
