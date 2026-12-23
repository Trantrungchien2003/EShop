namespace Shop.Application.Customers;

public sealed record CustomerNoteDto(int Id, string? Phone, string? Email, string Text, DateOnly? FollowUpOn, DateTimeOffset? FollowUpDoneAt,
 string CreatedByEmail, DateTimeOffset CreatedAt, DateTimeOffset UpdatedAt, byte[] Version);
