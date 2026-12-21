using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Products;

/// <param name="AccessoryIds">The accessory product IDs, in display order.</param>
public sealed record SetAccessoriesRequest([Required] int[] AccessoryIds);
