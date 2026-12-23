using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Domain.Stock;

namespace Shop.Domain.Repairs;

public class RepairTicket
{
    public const int MaxNoteLength = 2000;

    private readonly List<RepairTicketLog> _logs = [];

    private RepairTicket() { }

    public RepairTicket(DateTimeOffset now)
    {
        Code = TrackingCode.Create("RP", now);
        CreatedAt = UpdatedAt = ConsentAt = now;
        _logs.Add(new RepairTicketLog { Status = Status, CreatedAt = now });
    }

    public int Id { get; private set; }
    public byte[] Version { get; private set; } = [];
    public string Code { get; private init; } = null!;
    public required Guid RequestId { get; init; }
    public required Language Language { get; init; }
    public string? SerialNumber { get; init; }
    public int? SerialId { get; init; }
    public Serial? Serial { get; private set; }
    public int? ProductId { get; init; }
    public Product? Product { get; private set; }
    public string? ProductText { get; init; }
    public required string Problem { get; init; }
    public required string CustomerName { get; init; }
    public required string Phone { get; init; }
    public string? Email { get; init; }
    public DateTimeOffset ConsentAt { get; private init; }
    public RepairStatus Status { get; private set; } = RepairStatus.Received;
    public string? StaffNote { get; private set; }
    public Guid? ChatSessionId { get; init; }
    public DateTimeOffset CreatedAt { get; private init; }
    public DateTimeOffset UpdatedAt { get; private set; }
    public IReadOnlyCollection<RepairTicketLog> Logs => _logs;

    public IReadOnlyList<RepairStatus> AllowedStatuses() => Status switch
    {
        RepairStatus.Received => [RepairStatus.Checking, RepairStatus.Rejected, RepairStatus.Cancelled],
        RepairStatus.Checking => [RepairStatus.Repairing, RepairStatus.Rejected, RepairStatus.Cancelled],
        RepairStatus.Repairing => [RepairStatus.Ready, RepairStatus.Rejected, RepairStatus.Cancelled],
        RepairStatus.Ready => [RepairStatus.Returned, RepairStatus.Rejected, RepairStatus.Cancelled],
        _ => [],
    };

    public static bool RequiresNote(RepairStatus status) => status is RepairStatus.Rejected or RepairStatus.Cancelled;

    public void ChangeStatus(RepairStatus status, string? note, int userId, DateTimeOffset now)
    {
        if (!AllowedStatuses().Contains(status) || (RequiresNote(status) && string.IsNullOrWhiteSpace(note)))
        {
            throw new InvalidOperationException("Invalid repair status change.");
        }

        Status = status;
        UpdatedAt = now;
        _logs.Add(new RepairTicketLog { Status = status, Note = note, UserId = userId, CreatedAt = now });
    }

    public void UpdateNote(string? note, DateTimeOffset now)
    {
        StaffNote = note;
        UpdatedAt = now;
    }
}
