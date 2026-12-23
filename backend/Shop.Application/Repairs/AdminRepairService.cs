using Shop.Application.Common;
using Shop.Domain.Repairs;

namespace Shop.Application.Repairs;

public class AdminRepairService(IRepairRepository repairs, TimeProvider timeProvider)
{
    public Task<AdminRepairListDto> SearchAsync(AdminRepairQuery query, CancellationToken cancellationToken) =>
        repairs.SearchAsync(query, VietnamTime.Today(timeProvider), cancellationToken);

    public Task<AdminRepairDetailDto?> GetDetailAsync(int id, CancellationToken cancellationToken) =>
        repairs.GetDetailAsync(id, VietnamTime.Today(timeProvider), cancellationToken);

    public async Task<bool> ChangeStatusAsync(
        int id, ChangeRepairStatusRequest request, int userId, CancellationToken cancellationToken)
    {
        var ticket = await FindAsync(id, request.Version, cancellationToken);
        if (ticket is null)
        {
            return false;
        }

        if (request.Status is not { } status || !ticket.AllowedStatuses().Contains(status))
        {
            throw Invalid("status", "This status change is not allowed.");
        }

        var note = ValidateNote(request.Note, "note");
        if (RepairTicket.RequiresNote(status) && note is null)
        {
            throw Invalid("note", "A reason is required.");
        }

        ticket.ChangeStatus(status, note, userId, timeProvider.GetUtcNow());
        await repairs.SaveChangesAsync(cancellationToken);
        return true;
    }

    public async Task<bool> UpdateNoteAsync(int id, UpdateRepairNoteRequest request, CancellationToken cancellationToken)
    {
        var ticket = await FindAsync(id, request.Version, cancellationToken);
        if (ticket is null)
        {
            return false;
        }

        ticket.UpdateNote(ValidateNote(request.StaffNote, "staffNote"), timeProvider.GetUtcNow());
        await repairs.SaveChangesAsync(cancellationToken);
        return true;
    }

    private async Task<RepairTicket?> FindAsync(int id, byte[]? version, CancellationToken cancellationToken)
    {
        if (version is not { Length: > 0 })
        {
            throw Invalid("version", "The version is required.");
        }

        var ticket = await repairs.FindForUpdateAsync(id, cancellationToken);
        if (ticket is not null && !ticket.Version.SequenceEqual(version))
        {
            throw new OutdatedVersionException("The repair ticket was changed after it was opened.");
        }

        return ticket;
    }

    private static string? ValidateNote(string? value, string field)
    {
        var note = value?.Trim();
        if (note is { Length: > RepairTicket.MaxNoteLength })
        {
            throw Invalid(field, $"Note must be at most {RepairTicket.MaxNoteLength} characters.");
        }

        return string.IsNullOrEmpty(note) ? null : note;
    }

    private static InvalidValueException Invalid(string field, string message) =>
        new(new Dictionary<string, string[]> { [field] = [message] });
}
