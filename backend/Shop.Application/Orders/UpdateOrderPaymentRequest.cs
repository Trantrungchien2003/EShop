using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Shop.Application.Orders;

public sealed record UpdateOrderPaymentRequest(
    [property: JsonRequired] bool IsPaid,
    [Required] byte[]? Version);
