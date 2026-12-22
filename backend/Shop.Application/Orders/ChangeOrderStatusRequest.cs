using System.ComponentModel.DataAnnotations;
using Shop.Domain.Orders;

namespace Shop.Application.Orders;

public sealed record ChangeOrderStatusRequest(
    [Required, EnumDataType(typeof(OrderStatus))] OrderStatus? Status,
    [Required] byte[]? Version,
    decimal? ShippingFee,
    [MaxLength(Order.MaxNoteLength)] string? Note);
