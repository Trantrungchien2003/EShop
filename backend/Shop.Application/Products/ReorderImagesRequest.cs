using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Products;

/// <param name="ImageIds">Every image of the product, in the new order.</param>
public sealed record ReorderImagesRequest([Required] int[] ImageIds);
