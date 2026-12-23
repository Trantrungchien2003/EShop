using Shop.Application.Common;
using Shop.Application.Orders;
using Shop.Domain.Orders;
using Shop.Domain.Stock;

namespace Shop.Application.Stock;

public class SerialAssignmentService(
    IOrderRepository orders, IStockRepository stock, ISerialRepository serials, TimeProvider timeProvider)
{
    public Task<StockOrderListDto> GetPendingAsync(StockPageQuery query, CancellationToken cancellationToken) =>
        serials.GetPendingAsync(query, cancellationToken);

    public Task<SerialLookupDto?> LookupAsync(string serialNumber, CancellationToken cancellationToken) =>
        Serial.Normalize(serialNumber) is { } number
            ? serials.LookupAsync(number, VietnamTime.Today(timeProvider), cancellationToken)
            : Task.FromResult<SerialLookupDto?>(null);

    public async Task<SerialAssignmentDto?> AssignAsync(
        int orderId, int itemId, AssignSerialsRequest request, int userId, CancellationToken cancellationToken)
    {
        if (request.Version is not { Length: > 0 })
        {
            throw new InvalidValueException(new Dictionary<string, string[]> { ["version"] = ["The version is required."] });
        }

        for (var attempt = 0; ; attempt++)
        {
            var order = await orders.FindForSerialUpdateAsync(orderId, cancellationToken);
            if (order is null || order.Items.SingleOrDefault(line => line.Id == itemId) is not { } item)
            {
                return null;
            }

            if (!order.Version.SequenceEqual(request.Version))
            {
                throw new OutdatedVersionException("The order was changed after it was opened.");
            }

            if (order.Status != OrderStatus.Confirmed)
            {
                throw new OrderNotConfirmedException();
            }

            if (!item.Product!.TracksSerials)
            {
                throw SerialNumbers.Invalid("This product does not track serials.");
            }

            var numbers = SerialNumbers.ValidateAssignment(request.SerialNumbers, item.Quantity);
            var requested = await stock.FindSerialsAsync(numbers, cancellationToken);
            SerialNumbers.RequireAvailable(numbers, requested, item.ProductId, item.Id);

            foreach (var serial in item.Serials.Except(requested))
            {
                serial.ReturnToStock();
            }

            foreach (var serial in requested.Where(serial => serial.Status == SerialStatus.InStock))
            {
                serial.Assign(item);
            }

            order.Logs.Add(new OrderLog
            {
                Kind = OrderLogKind.Serials,
                Status = order.Status,
                UserId = userId,
                Note = $"{item.Sku}: [{string.Join(", ", numbers)}]",
                CreatedAt = timeProvider.GetUtcNow(),
            });
            orders.RequireVersion(order, request.Version);
            try
            {
                await orders.SaveOrderChangesAsync(cancellationToken);
                return new(item.Id, numbers, order.Version);
            }
            catch (OutdatedVersionException) when (attempt == 0)
            {
                // Recheck both row versions after rollback. A changed order is stale (412),
                // while a serial taken by another order is no longer available (409).
                orders.ClearTrackedChanges();
            }
        }
    }
}
