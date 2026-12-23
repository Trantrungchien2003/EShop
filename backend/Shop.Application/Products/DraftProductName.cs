using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Products;

public sealed record DraftProductName([Required, MaxLength(200)] string Name);
