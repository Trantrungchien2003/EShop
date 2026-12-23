namespace Shop.Application.Customers;

public sealed record CustomerFollowUpDto(int Id, string? Phone, string? Email, string? Name, string Text, DateOnly FollowUpOn, bool IsOverdue, byte[] Version);
