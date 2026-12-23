using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Orders;
using Shop.Application.Users;
using Shop.Domain.Leads;
using Shop.Domain.Orders;
using Shop.Domain.Products;

namespace Shop.Infrastructure.Persistence.Repositories;

public class OrderRepository(ShopDbContext context, IUserLookupRepository users) : IOrderRepository
{
    public Task<Order?> FindByRequestIdAsync(Guid requestId, CancellationToken cancellationToken) =>
        QueryWithDetails()
            .SingleOrDefaultAsync(order => order.RequestId == requestId, cancellationToken);

    public Task<Order?> FindByCodeAndPhoneAsync(string code, string phone, CancellationToken cancellationToken) =>
        QueryWithDetails()
            .SingleOrDefaultAsync(order => order.Code == code && order.Phone == phone, cancellationToken);

    public Task<Order?> FindByCodeForCustomerAsync(
        string code, int customerId, CancellationToken cancellationToken) =>
        QueryWithDetails()
            .SingleOrDefaultAsync(order => order.Code == code && order.UserId == customerId, cancellationToken);

    public async Task<IReadOnlyList<CustomerOrderSummaryDto>> ListForCustomerAsync(
        int customerId, int limit, CancellationToken cancellationToken)
    {
        var orders = await context.Orders
            .AsNoTracking()
            .Where(order => order.UserId == customerId)
            .OrderByDescending(order => order.CreatedAt)
            .ThenByDescending(order => order.Id)
            .Take(limit)
            .Select(order => new
            {
                order.Code,
                order.CreatedAt,
                order.Status,
                order.PaymentStatus,
                order.CurrencyCode,
                order.Total,
                order.DiscountCode,
                order.DiscountAmount,
                Items = order.Items
                    .OrderBy(item => item.Id)
                    .Select(item => new { item.ProductName, item.Quantity })
                    .ToList(),
            })
            .AsSplitQuery()
            .ToListAsync(cancellationToken);

        return
        [
            .. orders.Select(order => new CustomerOrderSummaryDto(
                order.Code,
                order.CreatedAt,
                order.Status,
                order.PaymentStatus,
                order.CurrencyCode,
                order.Total,
                order.Items.Sum(item => item.Quantity),
                [.. order.Items.Select(item => item.ProductName)],
                order.DiscountCode,
                order.DiscountAmount)),
        ];
    }

    public async Task<bool> TryAddAsync(Order order, CancellationToken cancellationToken)
    {
        context.Orders.Add(order);
        try
        {
            await context.SaveUniqueChangesAsync(cancellationToken);
            return true;
        }
        catch (Exception exception) when (exception is DuplicateValueException or DbUpdateConcurrencyException)
        {
            // Discard the pending use too. The next attempt checks the latest code and prices.
            context.ChangeTracker.Clear();
            return false;
        }
    }

    public async Task<bool> TryAddFromLeadAsync(
        Order order, Lead lead, byte[] leadVersion, CancellationToken cancellationToken)
    {
        context.Orders.Add(order);
        var leadEntry = context.Entry(lead);
        leadEntry.Property(item => item.Version).OriginalValue = leadVersion;
        leadEntry.Property(item => item.Status).IsModified = true;

        try
        {
            await context.SaveUniqueChangesAsync(cancellationToken);
            return true;
        }
        catch (DbUpdateConcurrencyException exception)
        {
            throw new OutdatedVersionException("The lead was changed after it was opened.", exception);
        }
        catch (DuplicateValueException)
        {
            DetachOrder(order);
            return false;
        }
    }

    public Task<bool> HasActiveOrderForLeadAsync(int leadId, CancellationToken cancellationToken) =>
        context.Orders
            .AsNoTracking()
            .AnyAsync(order => order.LeadId == leadId && order.Status != OrderStatus.Cancelled, cancellationToken);

    public async Task<PagedResult<AdminOrderSummaryDto>> SearchAsync(
        AdminOrderQuery query, CancellationToken cancellationToken)
    {
        var matches = Filter(query);
        var totalCount = await matches.CountAsync(cancellationToken);

        var rows = await matches
            .OrderByDescending(order => order.CreatedAt)
            .ThenByDescending(order => order.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(order => new
            {
                order.Id,
                order.Code,
                order.CustomerName,
                order.Phone,
                order.Status,
                order.PaymentMethod,
                order.PaymentStatus,
                order.CurrencyCode,
                order.Total,
                order.PaidAmount,
                ItemCount = order.Items.Sum(item => item.Quantity),
                order.CreatedAt,
                order.LeadId,
            })
            .ToListAsync(cancellationToken);

        List<AdminOrderSummaryDto> items =
        [
            .. rows.Select(row => new AdminOrderSummaryDto(
                row.Id,
                row.Code,
                row.CustomerName,
                row.Phone,
                row.Status,
                row.PaymentMethod,
                row.PaymentStatus,
                row.CurrencyCode,
                row.Total,
                row.Status == OrderStatus.Cancelled ? 0m : Math.Max(0m, row.Total - row.PaidAmount),
                row.ItemCount,
                row.CreatedAt,
                row.LeadId)),
        ];

        return new(items, totalCount, query.Page, query.PageSize);
    }

    public async Task<OrderCountsDto> GetCountsAsync(CancellationToken cancellationToken)
    {
        var counts = await context.Orders
            .AsNoTracking()
            .GroupBy(order => order.Status)
            .Select(group => new { Status = group.Key, Count = group.Count() })
            .ToDictionaryAsync(item => item.Status, item => item.Count, cancellationToken);

        return new(
            counts.GetValueOrDefault(OrderStatus.New),
            counts.GetValueOrDefault(OrderStatus.Confirmed),
            counts.GetValueOrDefault(OrderStatus.Shipping),
            counts.GetValueOrDefault(OrderStatus.Completed),
            counts.GetValueOrDefault(OrderStatus.Cancelled));
    }

    public async Task<AdminOrderDetailDto?> GetDetailAsync(int id, CancellationToken cancellationToken)
    {
        var order = await QueryWithDetails()
            .Include(order => order.Items).ThenInclude(item => item.Serials)
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (order is null)
        {
            return null;
        }

        var productIds = order.Items.Select(item => item.ProductId).Distinct().ToArray();
        var productInfoById = productIds.Length == 0
            ? new Dictionary<int, ProductInfoRow>()
            : await context.Products
                .AsNoTracking()
                .Where(product => productIds.Contains(product.Id))
                .Select(product => new ProductInfoRow
                {
                    Id = product.Id,
                    Stock = product.Stock,
                    TracksSerials = product.TracksSerials,
                    ImageUrl = product.Images
                        .OrderBy(image => image.SortOrder)
                        .ThenBy(image => image.Id)
                        .Select(image => image.Url)
                        .FirstOrDefault(),
                })
                .ToDictionaryAsync(row => row.Id, cancellationToken);

        var userIds = order.Logs
            .Where(log => log.UserId is not null)
            .Select(log => log.UserId!.Value)
            .Distinct()
            .ToArray();
        var emailsById = await users.GetEmailsByIdsAsync(userIds, cancellationToken);

        List<AdminOrderItemDto> items =
        [
            .. order.Items
                .OrderBy(item => item.Id)
                .Select(item =>
                {
                    productInfoById.TryGetValue(item.ProductId, out var info);
                    return new AdminOrderItemDto(
                        item.ProductId,
                        item.Sku,
                        item.ProductName,
                        info?.ImageUrl,
                        item.Quantity,
                        item.WarrantyMonths,
                        item.OriginalUnitPrice,
                        item.DiscountPercent,
                        item.UnitPrice,
                        item.LineTotal,
                        info?.Stock ?? 0,
                        item.Id,
                        info?.TracksSerials ?? false,
                        [.. item.Serials.Select(serial => serial.SerialNumber).Order(StringComparer.Ordinal)], item.CodeDiscount, item.TierMinQuantity, item.ResellerLevel);
                }),
        ];

        List<AdminOrderLogDto> history =
        [
            .. order.Logs
                .OrderByDescending(log => log.CreatedAt)
                .ThenByDescending(log => log.Id)
                .Select(log => new AdminOrderLogDto(
                    log.Kind,
                    log.Status,
                    log.Note,
                    log.Amount,
                    log.UserId is { } uid && emailsById.TryGetValue(uid, out var email) ? email : null,
                    log.CreatedAt)),
        ];

        return new AdminOrderDetailDto(
            order.Id,
            order.Version,
            order.Code,
            order.Status,
            order.CreatedAt,
            order.Language,
            order.CustomerName,
            order.Phone,
            order.Email,
            order.CountryCode,
            order.Province,
            order.Address,
            order.Note,
            order.CurrencyCode,
            order.PaymentMethod,
            order.PaymentStatus,
            items,
            order.ItemsTotal,
            order.ShippingFee,
            order.Total,
            order.PaidAmount,
            order.AmountDue,
            order.LeadId,
            order.AllowedStatuses,
            history, order.DiscountCode, order.DiscountAmount);
    }

    public Task<Order?> FindForUpdateAsync(int id, CancellationToken cancellationToken) =>
        context.Orders
            .Include(order => order.Items)
            .SingleOrDefaultAsync(order => order.Id == id, cancellationToken);

    public Task<Order?> FindForSerialUpdateAsync(int id, CancellationToken cancellationToken) =>
        context.Orders
            .Include(order => order.Items).ThenInclude(item => item.Product)
            .Include(order => order.Items).ThenInclude(item => item.Serials)
            .AsSingleQuery()
            .SingleOrDefaultAsync(order => order.Id == id, cancellationToken);

    public async Task<IReadOnlyList<Product>> FindProductsForUpdateAsync(
        IReadOnlyCollection<int> productIds, CancellationToken cancellationToken)
    {
        var ids = productIds.Distinct().Order().ToArray();
        if (ids.Length == 0)
        {
            return [];
        }

        return await context.Products
            .Where(product => ids.Contains(product.Id))
            .OrderBy(product => product.Id)
            .ToListAsync(cancellationToken);
    }

    public void RequireVersion(Order order, byte[] version)
    {
        var entry = context.Entry(order);
        entry.Property(item => item.Version).OriginalValue = version;
        entry.Property(item => item.Status).IsModified = true;
    }

    public async Task SaveOrderChangesAsync(CancellationToken cancellationToken)
    {
        try
        {
            await context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException exception)
        {
            if (exception.Entries.Any(entry => entry.Entity is Order))
            {
                throw new OutdatedVersionException("The order was changed after it was opened.", exception);
            }

            if (exception.Entries.Any(entry => entry.Entity is Product))
            {
                throw new ProductConcurrencyException("A product changed while updating order stock.", exception);
            }

            throw new OutdatedVersionException("The order was changed after it was opened.", exception);
        }
    }

    public void ClearTrackedChanges() => context.ChangeTracker.Clear();

    private void DetachOrder(Order order)
    {
        foreach (var item in order.Items.ToArray())
        {
            context.Entry(item).State = EntityState.Detached;
        }

        foreach (var log in order.Logs.ToArray())
        {
            context.Entry(log).State = EntityState.Detached;
        }

        context.Entry(order).State = EntityState.Detached;
    }

    private IQueryable<Order> Filter(AdminOrderQuery query)
    {
        var orders = context.Orders.AsNoTracking();

        if (query.Status is { } status)
        {
            orders = orders.Where(order => order.Status == status);
        }

        if (query.PaymentStatus is { } paymentStatus)
        {
            orders = orders.Where(order => order.PaymentStatus == paymentStatus);
        }

        var trimmed = query.Search?.Trim();
        if (string.IsNullOrEmpty(trimmed))
        {
            return orders;
        }

        Expression<Func<Order, bool>>? predicate = null;

        var normalizedCode = OrderCode.Normalize(trimmed);
        if (normalizedCode.Length > 0)
        {
            predicate = order => order.Code.Contains(normalizedCode);
        }

        foreach (var fragment in SearchPredicateBuilder.ExtractPhoneFragments(trimmed))
        {
            var localFragment = fragment;
            Expression<Func<Order, bool>> phoneMatch = order => order.Phone.Contains(localFragment);
            predicate = predicate is null ? phoneMatch : SearchPredicateBuilder.OrElse(predicate, phoneMatch);
        }

        var words = SearchPredicateBuilder.SplitNormalizedWords(trimmed);
        if (words.Length > 0)
        {
            var nameMatch = SearchPredicateBuilder.BuildNameMatchesAllWords<Order>(
                order => order.CustomerName, words);
            predicate = predicate is null ? nameMatch : SearchPredicateBuilder.OrElse(predicate, nameMatch);
        }

        return predicate is null ? orders : orders.Where(predicate);
    }

    private IQueryable<Order> QueryWithDetails() =>
        context.Orders
            .AsNoTracking()
            .Include(order => order.Items)
            .Include(order => order.Logs)
            .AsSplitQuery();

    private sealed class ProductInfoRow
    {
        public int Id { get; init; }

        public int Stock { get; init; }

        public bool TracksSerials { get; init; }

        public string? ImageUrl { get; init; }
    }
}
