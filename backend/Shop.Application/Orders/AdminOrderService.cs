using Shop.Application.Common;
using Shop.Application.DiscountCodes;
using Shop.Domain.Common;
using Shop.Domain.Orders;

namespace Shop.Application.Orders;

/// <summary>Handles staff order queries, status transitions with atomic stock updates, fees, payments and notes.</summary>
public class AdminOrderService(IOrderRepository orders, IDiscountCodeRepository codes, TimeProvider timeProvider)
{
    private const int MaxStockConflictAttempts = 5;

    public Task<PagedResult<AdminOrderSummaryDto>> SearchAsync(
        AdminOrderQuery query, CancellationToken cancellationToken) =>
        orders.SearchAsync(query, cancellationToken);

    public Task<OrderCountsDto> GetCountsAsync(CancellationToken cancellationToken) =>
        orders.GetCountsAsync(cancellationToken);

    public Task<AdminOrderDetailDto?> GetDetailAsync(int id, CancellationToken cancellationToken) =>
        orders.GetDetailAsync(id, cancellationToken);

    /// <returns>False when the order does not exist.</returns>
    public async Task<bool> ChangeStatusAsync(
        int id, ChangeOrderStatusRequest request, int userId, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        Dictionary<string, string[]> requestErrors = [];
        if (request.Version is null || request.Version.Length == 0)
        {
            requestErrors["version"] = ["The version is required."];
        }

        if (request.Status is not { } nextStatus || !Enum.IsDefined(nextStatus))
        {
            requestErrors["status"] = ["A valid order status is required."];
            nextStatus = OrderStatus.New;
        }

        var trimmedNote = TrimToNull(request.Note);
        if (trimmedNote is not null && trimmedNote.Length > Order.MaxNoteLength)
        {
            requestErrors["note"] = [$"Note must be at most {Order.MaxNoteLength} characters."];
        }

        if (requestErrors.Count > 0)
        {
            throw new InvalidValueException(requestErrors);
        }

        for (var attempt = 0; attempt < MaxStockConflictAttempts; attempt++)
        {
            if (attempt > 0)
            {
                orders.ClearTrackedChanges();
            }

            var order = nextStatus is OrderStatus.Shipping or OrderStatus.Cancelled or OrderStatus.Completed
                ? await orders.FindForSerialUpdateAsync(id, cancellationToken)
                : await orders.FindForUpdateAsync(id, cancellationToken);
            if (order is null)
            {
                return false;
            }

            if (!order.Version.SequenceEqual(request.Version!))
            {
                throw new OutdatedVersionException("The order was changed after it was opened.");
            }

            ValidateStatusChange(order, nextStatus, request.ShippingFee, trimmedNote);

            var previousStatus = order.Status;
            var deductsStock = previousStatus == OrderStatus.New && nextStatus == OrderStatus.Confirmed;
            var restoresStock = previousStatus == OrderStatus.Confirmed && nextStatus == OrderStatus.Cancelled;

            if (nextStatus == OrderStatus.Shipping)
            {
                var missing = order.Items
                    .Where(item => item.Product!.TracksSerials && item.Serials.Count < item.Quantity)
                    .OrderBy(item => item.Id)
                    .Select(item => new MissingSerialsItemDto(
                        item.Id, item.Sku, item.ProductName, item.Quantity, item.Serials.Count))
                    .ToArray();
                if (missing.Length > 0)
                {
                    throw new MissingSerialsException(missing);
                }
            }

            if (deductsStock || restoresStock)
            {
                var lineTotals = order.Items
                    .GroupBy(item => item.ProductId)
                    .Select(group => new
                    {
                        ProductId = group.Key,
                        Quantity = group.Sum(item => item.Quantity),
                        FirstItem = group.OrderBy(item => item.Id).First(),
                    })
                    .OrderBy(item => item.ProductId)
                    .ToArray();

                var productIds = lineTotals.Select(item => item.ProductId).ToArray();
                var productsById = restoresStock
                    ? lineTotals.ToDictionary(line => line.ProductId, line => line.FirstItem.Product!)
                    : (await orders.FindProductsForUpdateAsync(productIds, cancellationToken)).ToDictionary(product => product.Id);

                if (deductsStock)
                {
                    List<InsufficientStockItemDto> shortages = [];
                    foreach (var line in lineTotals)
                    {
                        var currentStock = productsById.TryGetValue(line.ProductId, out var product)
                            ? product.Stock
                            : 0;
                        if (currentStock < line.Quantity)
                        {
                            shortages.Add(new(
                                line.ProductId,
                                line.FirstItem.Sku,
                                line.FirstItem.ProductName,
                                line.Quantity,
                                currentStock));
                        }
                    }

                    if (shortages.Count > 0)
                    {
                        throw new InsufficientStockException(shortages);
                    }
                }

                var now = timeProvider.GetUtcNow();
                foreach (var line in order.Items.OrderBy(item => item.ProductId).ThenBy(item => item.Id))
                {
                    var product = productsById[line.ProductId];
                    if (deductsStock)
                    {
                        product.DeductStock(line.Quantity, order.Id, userId, now);
                    }
                    else
                    {
                        product.RestoreStock(line.Quantity, order.Id, userId, now);
                        foreach (var serial in line.Serials)
                        {
                            serial.ReturnToStock();
                        }
                    }
                }
            }

            var changedAt = timeProvider.GetUtcNow();
            order.ChangeStatus(nextStatus, request.ShippingFee, trimmedNote, userId, changedAt);
            if (nextStatus == OrderStatus.Cancelled && order.DiscountCodeId is int codeId)
            {
                var code = await codes.FindAsync(codeId, cancellationToken);
                code?.ReturnUse();
            }

            if (nextStatus == OrderStatus.Completed)
            {
                var startDate = VietnamTime.DateOf(changedAt);
                foreach (var item in order.Items.Where(item => item.WarrantyMonths > 0))
                {
                    foreach (var serial in item.Serials)
                    {
                        serial.StartWarranty(item.WarrantyMonths, startDate, changedAt);
                    }
                }
            }

            orders.RequireVersion(order, request.Version!);

            try
            {
                await orders.SaveOrderChangesAsync(cancellationToken);
                return true;
            }
            catch (ProductConcurrencyException)
            {
                // A product row version changed concurrently; reload order and products and retry.
            }
        }

        throw new OutdatedVersionException("Stock changed concurrently too many times. Please try again.");
    }

    /// <returns>False when the order does not exist.</returns>
    public async Task<bool> UpdateShippingFeeAsync(
        int id, UpdateShippingFeeRequest request, int userId, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        if (request.Version is null || request.Version.Length == 0)
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                ["version"] = ["The version is required."],
            });
        }

        var order = await orders.FindForUpdateAsync(id, cancellationToken);
        if (order is null)
        {
            return false;
        }

        if (!order.Version.SequenceEqual(request.Version))
        {
            throw new OutdatedVersionException("The order was changed after it was opened.");
        }

        if (order.Status != OrderStatus.Confirmed)
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                ["shippingFee"] = ["Shipping fee can only be changed while the order is confirmed."],
            });
        }

        if (!Money.IsValidAmount(order.CurrencyCode, request.ShippingFee))
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                ["shippingFee"] = ["Enter a valid shipping fee of zero or more."],
            });
        }

        order.SetShippingFee(request.ShippingFee, userId, timeProvider.GetUtcNow());
        orders.RequireVersion(order, request.Version);
        await orders.SaveOrderChangesAsync(cancellationToken);
        return true;
    }

    /// <returns>False when the order does not exist.</returns>
    public async Task<bool> UpdatePaymentAsync(
        int id, UpdateOrderPaymentRequest request, int userId, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        if (request.Version is null || request.Version.Length == 0)
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                ["version"] = ["The version is required."],
            });
        }

        var order = await orders.FindForUpdateAsync(id, cancellationToken);
        if (order is null)
        {
            return false;
        }

        if (!order.Version.SequenceEqual(request.Version))
        {
            throw new OutdatedVersionException("The order was changed after it was opened.");
        }

        if (request.IsPaid && order.Status == OrderStatus.Cancelled)
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                ["isPaid"] = ["A cancelled order cannot be marked as paid."],
            });
        }

        var now = timeProvider.GetUtcNow();
        if (request.IsPaid)
        {
            order.MarkPaid(userId, now);
        }
        else
        {
            order.MarkUnpaid(userId, now);
        }

        orders.RequireVersion(order, request.Version);
        await orders.SaveOrderChangesAsync(cancellationToken);
        return true;
    }

    /// <returns>False when the order does not exist.</returns>
    public async Task<bool> AddNoteAsync(
        int id, AddOrderNoteRequest request, int userId, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        var trimmed = TrimToNull(request.Note);
        if (trimmed is null || trimmed.Length > Order.MaxNoteLength)
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                ["note"] = [$"Note must be between 1 and {Order.MaxNoteLength} characters."],
            });
        }

        var order = await orders.FindForUpdateAsync(id, cancellationToken);
        if (order is null)
        {
            return false;
        }

        order.AddNote(trimmed, userId, timeProvider.GetUtcNow());
        await orders.SaveOrderChangesAsync(cancellationToken);
        return true;
    }

    private static void ValidateStatusChange(
        Order order, OrderStatus nextStatus, decimal? shippingFee, string? trimmedNote)
    {
        Dictionary<string, string[]> errors = [];

        if (!order.CanChangeTo(nextStatus))
        {
            errors["status"] = [$"Order status cannot change from {order.Status} to {nextStatus}."];
            throw new InvalidValueException(errors);
        }

        if (nextStatus == OrderStatus.Confirmed
            && (shippingFee is not { } fee || !Money.IsValidAmount(order.CurrencyCode, fee)))
        {
            errors["shippingFee"] = ["Confirming an order requires a valid shipping fee of zero or more."];
        }

        if (nextStatus == OrderStatus.Cancelled && trimmedNote is null)
        {
            errors["note"] = ["A cancellation reason is required."];
        }

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }
    }

    private static string? TrimToNull(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
