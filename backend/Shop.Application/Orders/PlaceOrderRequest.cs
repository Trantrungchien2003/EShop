using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Shop.Application.Carts;
using Shop.Domain.Common;
using Shop.Domain.Orders;

namespace Shop.Application.Orders;

/// <summary>What a customer submits to place an order.</summary>
public sealed record PlaceOrderRequest(
    [property: JsonRequired] Guid RequestId,
    [Required, EnumDataType(typeof(Language))] Language? Language,
    [Required, MaxLength(100)] string CustomerName,
    [Required, MaxLength(50)] string Phone,
    [MaxLength(254)] string? Email,
    [Required, MaxLength(10)] string CountryCode,
    [Required, MaxLength(100)] string Province,
    [Required, MaxLength(400)] string Address,
    [MaxLength(1000)] string? Note,
    [Required, EnumDataType(typeof(PaymentMethod))] PaymentMethod? PaymentMethod,
    [property: JsonRequired] bool HasConsented,
    [Required, MaxLength(CartService.MaxItems)] CartItemRequest[] Items,
    [property: JsonRequired] decimal ExpectedTotal,
    [MaxLength(30)] string? DiscountCode = null);
