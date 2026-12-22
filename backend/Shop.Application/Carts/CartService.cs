using Shop.Application.Common;
using Shop.Application.Products;

namespace Shop.Application.Carts;

/// <summary>Validates a customer's cart items and calculates current prices and availability.</summary>
public class CartService(ICatalogRepository catalog)
{
    public const int MaxItems = 50;

    public const int MaxQuantity = 99;

    public async Task<CartSummaryDto> GetSummaryAsync(
        CartSummaryRequest request, CancellationToken cancellationToken)
    {
        Validate(request);

        var language = request.Language!.Value;
        var currency = request.Currency!.Value;

        if (request.Items.Length == 0)
        {
            return CartCalculator.Calculate(currency, request.Items, new Dictionary<int, ProductCardWithStockDto>());
        }

        var productIds = request.Items.Select(item => item.ProductId).ToArray();
        var productsById = await catalog.GetCardsWithStockAsync(productIds, language, cancellationToken);
        return CartCalculator.Calculate(currency, request.Items, productsById);
    }

    private static void Validate(CartSummaryRequest request)
    {
        Dictionary<string, string[]> errors = [];

        if (request.Language is not { } language || !Enum.IsDefined(language))
        {
            errors["language"] = ["A valid language is required."];
        }

        if (request.Currency is not { } currency || !Enum.IsDefined(currency))
        {
            errors["currency"] = ["A valid currency is required."];
        }

        ValidateItems(request.Items, errors);

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }
    }

    /// <summary>Checks the items of a cart or a quote: count, quantities and no product twice.</summary>
    internal static void ValidateItems(CartItemRequest[]? items, Dictionary<string, string[]> errors)
    {
        if (items is null)
        {
            errors["items"] = ["Cart items are required."];
        }
        else if (items.Length > MaxItems)
        {
            errors["items"] = [$"A cart may contain at most {MaxItems} items."];
        }
        else if (items.Any(item => item is null))
        {
            errors["items"] = ["Each cart item must be an object."];
        }
        else
        {
            HashSet<int> seenIds = [];
            for (var index = 0; index < items.Length; index++)
            {
                var item = items[index];
                if (item.Quantity is < 1 or > MaxQuantity)
                {
                    errors[$"items[{index}].quantity"] = [$"Quantity must be between 1 and {MaxQuantity}."];
                }

                if (!seenIds.Add(item.ProductId))
                {
                    errors["items"] = ["Each product may appear only once in the cart."];
                }
            }
        }
    }
}
