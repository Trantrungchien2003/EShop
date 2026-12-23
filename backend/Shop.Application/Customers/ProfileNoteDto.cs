namespace Shop.Application.Customers;

public sealed record ProfileNoteDto(int Id, string Text, DateOnly? FollowUpOn, DateTimeOffset? FollowUpDoneAt,
 string CreatedByEmail, DateTimeOffset CreatedAt, DateTimeOffset UpdatedAt, byte[] Version);
