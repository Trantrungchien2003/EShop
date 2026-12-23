using System.ComponentModel.DataAnnotations;
using Shop.Domain.Reviews;

namespace Shop.Application.Reviews;

public sealed record ReviewVisibilityRequest([Required] bool? IsHidden, [MaxLength(ProductReview.MaxNoteLength)] string? Note, [Required, MinLength(1)] byte[] Version);
