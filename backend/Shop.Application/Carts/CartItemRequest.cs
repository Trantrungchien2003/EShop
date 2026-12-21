using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;

namespace Shop.Application.Carts;

/// <summary>One product and quantity sent from the customer's browser cart.</summary>
public sealed record CartItemRequest(
    [property: JsonRequired] int ProductId,
    [property: JsonRequired][Range(1, CartService.MaxQuantity)] int Quantity);
