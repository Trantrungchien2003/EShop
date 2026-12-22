using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Shop.Application.Orders;

public sealed record UpdateShippingFeeRequest(
    [property: JsonRequired] decimal ShippingFee,
    [Required] byte[]? Version);
