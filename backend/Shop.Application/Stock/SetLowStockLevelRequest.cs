using System.ComponentModel.DataAnnotations;
using System.Text.Json.Serialization;
using Shop.Domain.Products;

namespace Shop.Application.Stock;

public sealed record SetLowStockLevelRequest(
    [property: JsonRequired][Range(0, Product.MaxStock)] int? LowStockLevel);
