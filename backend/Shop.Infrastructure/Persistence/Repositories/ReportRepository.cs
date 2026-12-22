using Microsoft.EntityFrameworkCore;
using Shop.Application.Reports;
using Shop.Domain.Common;
using Shop.Domain.Orders;

namespace Shop.Infrastructure.Persistence.Repositories;

public class ReportRepository(ShopDbContext context) : IReportRepository
{
    public async Task<IReadOnlyList<ReportOrderRow>> GetOrdersAsync(
        DateTimeOffset startAt, DateTimeOffset endAt, CancellationToken cancellationToken) =>
        await context.Orders
            .AsNoTracking()
            .Where(order => order.CreatedAt >= startAt && order.CreatedAt < endAt)
            .Select(order => new ReportOrderRow(
                order.CreatedAt,
                order.Status,
                order.CurrencyCode,
                order.Total,
                order.ShippingFee,
                order.PaidAmount))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<ReportItemRow>> GetItemsOfOrdersNotCancelledAsync(
        DateTimeOffset startAt, DateTimeOffset endAt, CancellationToken cancellationToken) =>
        await context.OrderItems
            .AsNoTracking()
            .Join(
                context.Orders.Where(order =>
                    order.CreatedAt >= startAt && order.CreatedAt < endAt && order.Status != OrderStatus.Cancelled),
                item => item.OrderId,
                order => order.Id,
                (item, order) => new { Item = item, order.CurrencyCode })
            .Select(row => new ReportItemRow(
                row.Item.OrderId,
                row.Item.ProductId,
                row.Item.Sku,
                context.ProductTranslations
                    .Where(translation =>
                        translation.ProductId == row.Item.ProductId && translation.Language == Language.Vi)
                    .Select(translation => translation.Name)
                    .FirstOrDefault() ?? row.Item.ProductName,
                row.CurrencyCode,
                row.Item.Quantity,
                row.Item.UnitPrice * row.Item.Quantity))
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<ReportLeadRow>> GetLeadsAsync(
        DateTimeOffset startAt, DateTimeOffset endAt, CancellationToken cancellationToken) =>
        await context.Leads
            .AsNoTracking()
            .Where(lead => lead.CreatedAt >= startAt && lead.CreatedAt < endAt)
            .Select(lead => new ReportLeadRow(
                lead.Source,
                context.Orders.Any(order => order.LeadId == lead.Id && order.Status != OrderStatus.Cancelled)))
            .ToListAsync(cancellationToken);
}
