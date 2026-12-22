using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Shop.Application.Leads;

namespace Shop.Application.Orders;

public sealed record CreateOrderFromLeadItemRequest(
    [property: JsonRequired] int ProductId,
    [property: JsonRequired][Range(1, LeadService.MaxQuantity)] int Quantity,
    decimal? UnitPrice);
