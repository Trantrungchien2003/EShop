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

    public async Task<bool> SetLowStockLevelAsync(int productId, int? lowStockLevel, CancellationToken cancellationToken)
    {
        for (var attempt = 0; attempt < MaxAttempts; attempt++)
        {
            var product = await stock.FindForUpdateAsync(productId, cancellationToken);
            if (product is null)
            {
                return false;
            }

            product.LowStockLevel = lowStockLevel;
            if (await stock.TrySaveAsync(cancellationToken))
            {
                return true;
            }
        }

        throw new OutdatedVersionException("Stock changed concurrently too many times. Please try again.");
    }

    public Task<StockChangeResult?> ReceiveAsync(
        ReceiveStockRequest request, int userId, CancellationToken cancellationToken) =>
        ChangeAsync(request.ProductId, request.Quantity, null, request.Note, request.SerialNumbers, userId, cancellationToken);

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

        return ChangeAsync(request.ProductId, request.Quantity, reason, request.Note, request.SerialNumbers, userId, cancellationToken);
    }

    private async Task<StockChangeResult?> ChangeAsync(
        int productId, int quantity, RemovalReason? reason, string? note, string[]? serialNumbers,
        int userId, CancellationToken cancellationToken)
    {
        for (var attempt = 0; attempt < MaxAttempts; attempt++)
        {
            var product = await stock.FindForUpdateAsync(productId, cancellationToken);
            if (product is null)
            {
                return null;
            }

            var numbers = SerialNumbers.ValidateStockChange(serialNumbers ?? [], product.TracksSerials ? quantity : 0);

            if (reason is { } removalReason)
            {
                if (quantity > product.Stock)
                {
                    return new(productId, product.Stock, NotEnoughStock: true);
                }

                List<Serial> serials = numbers.Length == 0 ? [] : await stock.FindSerialsAsync(numbers, cancellationToken);
                SerialNumbers.RequireAvailable(numbers, serials, productId);
                var removal = product.RemoveStock(quantity, removalReason, note, userId, timeProvider.GetUtcNow());
                foreach (var serial in serials)
                {
                    serial.Remove(removal);
                }
            }
            else
            {
                if (quantity > Product.MaxStock - product.Stock)
                {
                    throw Invalid("quantity", $"Stock after a receipt cannot exceed {Product.MaxStock}.");
                }

                if (numbers.Length > 0)
                {
                    var existing = await stock.FindSerialsAsync(numbers, cancellationToken);
                    if (existing.Count > 0)
                    {
                        throw new SerialConflictException("serialsTaken", [.. existing.Select(serial => serial.SerialNumber)]);
                    }
                }

                var receipt = product.ReceiveStock(quantity, note, userId, timeProvider.GetUtcNow());
                if (numbers.Length > 0)
                {
                    stock.AddSerials(numbers.Order(StringComparer.Ordinal).Select(number => Serial.Receive(number, receipt)));
                }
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
