using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Shop.Application.Carts;
using Shop.Domain.Orders;

namespace Shop.Application.Orders;

/// <summary>What staff submit to create an order from a quote or consultation lead.</summary>
public sealed record CreateOrderFromLeadRequest(
    [property: JsonRequired] Guid RequestId,
    [Required] byte[]? Version,
    [Required, MaxLength(100)] string CustomerName,
    [Required, MaxLength(50)] string Phone,
    [MaxLength(254)] string? Email,
    [Required, MaxLength(10)] string CountryCode,
    [Required, MaxLength(100)] string Province,
    [Required, MaxLength(400)] string Address,
    [MaxLength(Order.MaxNoteLength)] string? Note,
    [Required, EnumDataType(typeof(PaymentMethod))] PaymentMethod? PaymentMethod,
    [Required, MaxLength(CartService.MaxItems)] CreateOrderFromLeadItemRequest[] Items);
