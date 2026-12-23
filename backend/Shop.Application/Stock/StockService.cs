using Shop.Application.Common;
using Shop.Domain.Products;
using Shop.Domain.Stock;

namespace Shop.Application.Stock;

public class StockService(IStockRepository stock, TimeProvider timeProvider)
{
    private const int MaxAttempts = 5;

    public Task<StockListDto> SearchAsync(StockQuery query, CancellationToken cancellationToken) =>
        stock.SearchAsync(query, cancellationToken);

    public Task<StockHistoryDto?> GetHistoryAsync(int productId, StockPageQuery query, CancellationToken cancellationToken) =>
        stock.GetHistoryAsync(productId, query, cancellationToken);

    public Task<StockChangeResult?> ReceiveAsync(
        ReceiveStockRequest request, int userId, CancellationToken cancellationToken) =>
        ChangeAsync(request.ProductId, request.Quantity, null, request.Note, userId, cancellationToken);

    public Task<StockChangeResult?> RemoveAsync(
        RemoveStockRequest request, int userId, CancellationToken cancellationToken)
    {
        var reason = request.Reason switch
        {
            "damaged" => RemovalReason.Damaged,
            "lost" => RemovalReason.Lost,
            "returnedToSupplier" => RemovalReason.ReturnedToSupplier,
            "other" => RemovalReason.Other,
            _ => throw Invalid("reason", "Choose a valid removal reason."),
        };
        if (reason == RemovalReason.Other && string.IsNullOrWhiteSpace(request.Note))
        {
            throw Invalid("note", "Enter a note for other removals.");
        }

        return ChangeAsync(request.ProductId, request.Quantity, reason, request.Note, userId, cancellationToken);
    }

    private async Task<StockChangeResult?> ChangeAsync(
        int productId, int quantity, RemovalReason? reason, string? note, int userId, CancellationToken cancellationToken)
    {
        for (var attempt = 0; attempt < MaxAttempts; attempt++)
        {
            var product = await stock.FindForUpdateAsync(productId, cancellationToken);
            if (product is null)
            {
                return null;
            }

            if (reason is { } removalReason)
            {
                if (quantity > product.Stock)
                {
                    return new(productId, product.Stock, NotEnoughStock: true);
                }

                product.RemoveStock(quantity, removalReason, note, userId, timeProvider.GetUtcNow());
            }
            else
            {
                if (quantity > Product.MaxStock - product.Stock)
                {
                    throw Invalid("quantity", $"Stock after a receipt cannot exceed {Product.MaxStock}.");
                }

                product.ReceiveStock(quantity, note, userId, timeProvider.GetUtcNow());
            }

            if (await stock.TrySaveAsync(cancellationToken))
            {
                return new(productId, product.Stock);
            }
        }

        throw new OutdatedVersionException("Stock changed concurrently too many times. Please try again.");
    }

    private static InvalidValueException Invalid(string field, string message) =>
        new(new Dictionary<string, string[]> { [field] = [message] });
}
