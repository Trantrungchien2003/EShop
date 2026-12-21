using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Orders;

/// <summary>Order code and phone number submitted by a customer to check order status.</summary>
public sealed record LookUpOrderRequest(
    [Required, MaxLength(40)] string Code,
    [Required, MaxLength(50)] string Phone);
