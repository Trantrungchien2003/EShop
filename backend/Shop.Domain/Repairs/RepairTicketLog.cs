namespace Shop.Domain.Repairs;

public class RepairTicketLog
{
    public int Id { get; private set; }
    public int TicketId { get; private set; }
    public required RepairStatus Status { get; init; }
    public string? Note { get; init; }
    public int? UserId { get; init; }
    public required DateTimeOffset CreatedAt { get; init; }
}
