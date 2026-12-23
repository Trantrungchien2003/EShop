using Microsoft.EntityFrameworkCore;
using Shop.Application.Stock;
using Shop.Application.Warranties;
using Shop.Domain.Common;
using Shop.Domain.Orders;
using Shop.Domain.Stock;

namespace Shop.Infrastructure.Persistence.Repositories;

public class SerialRepository(ShopDbContext context) : ISerialRepository
{
    public async Task<StockOrderListDto> GetPendingAsync(StockPageQuery query, CancellationToken cancellationToken)
    {
        var pending = context.Orders.Where(order => order.Status == OrderStatus.Confirmed
            && order.Items.Any(item => item.Product!.TracksSerials && item.Serials.Count < item.Quantity));
        var total = await pending.CountAsync(cancellationToken);
        var offset = (int)Math.Min((query.Page - 1L) * query.PageSize, total);
        var orders = await pending.OrderBy(order => order.CreatedAt).ThenBy(order => order.Id)
            .Skip(offset).Take(query.PageSize)
            .Select(order => new StockOrderDto(
                order.Id, order.Code, order.Version, order.CreatedAt,
                order.Items.Where(item => item.Product!.TracksSerials).OrderBy(item => item.Id)
                    .Select(item => new StockOrderItemDto(
                        item.Id, item.ProductId, item.Sku, item.ProductName, item.Quantity,
                        item.Serials.OrderBy(serial => serial.SerialNumber).Select(serial => serial.SerialNumber).ToList()))
                    .ToList()))
            .AsSingleQuery()
            .ToListAsync(cancellationToken);
        return new(orders, total, query.Page, query.PageSize);
    }

    public Task<SerialLookupDto?> LookupAsync(string serialNumber, DateOnly today, CancellationToken cancellationToken) =>
        (from serial in context.Serials.AsNoTracking()
         where serial.SerialNumber == serialNumber
         join product in context.Products on serial.ProductId equals product.Id
         join item in context.OrderItems on serial.OrderItemId equals item.Id into items
         from item in items.DefaultIfEmpty()
         join order in context.Orders on item.OrderId equals order.Id into orders
         from order in orders.DefaultIfEmpty()
         select new SerialLookupDto(
             serial.SerialNumber, product.Id, product.Sku,
             product.Translations.Single(text => text.Language == Language.Vi).Name,
             serial.Status, (int?)order.Id, order.Code, serial.CreatedAt,
             WarrantyDto.From(serial.Warranty, today)))
        .SingleOrDefaultAsync(cancellationToken);

    public Task<WarrantyLookupDto?> LookUpWarrantyAsync(
        string serialNumber, Language language, DateOnly today, CancellationToken cancellationToken) =>
        (from serial in context.Serials.AsNoTracking()
         where serial.SerialNumber == serialNumber && serial.Status == SerialStatus.Sold
         join warranty in context.Warranties on serial.Id equals warranty.SerialId
         join product in context.Products on serial.ProductId equals product.Id
         join translation in context.ProductTranslations on product.Id equals translation.ProductId
         where translation.Language == language
         select new WarrantyLookupDto(
             serial.SerialNumber, product.Sku, translation.Name,
             warranty.StartDate, warranty.EndDate, warranty.IsCovered(today)))
        .SingleOrDefaultAsync(cancellationToken);
}
