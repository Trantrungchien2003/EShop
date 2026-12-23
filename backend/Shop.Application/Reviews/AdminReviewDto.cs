using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Reviews;

public sealed record AdminReviewDto(int Id, int ProductId, string ProductSku, string ProductName, string CustomerEmail, string DisplayName, byte Rating, string? Comment, DateTimeOffset CreatedAt, bool IsHidden, string? HiddenNote, DateTimeOffset? HiddenAt, byte[] Version);
