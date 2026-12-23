using Shop.Application.Common;
using Shop.Domain.Common;
using Shop.Domain.Customers;

namespace Shop.Application.Customers;

public class CustomerService(ICustomerRepository repository, TimeProvider clock)
{
    public Task<PagedResult<CustomerContactDto>> SearchAsync(string? search, int page, int pageSize, CancellationToken ct)
    {
        var term = search?.Trim();
        if (term is not { Length: >= 2 }) throw Invalid("search");
        return repository.SearchAsync(term.ToLowerInvariant(), PhoneNumber.Normalize(term), page, pageSize, ct);
    }

    public Task<CustomerProfileDto?> ProfileAsync(string? phone, string? email, CancellationToken ct)
    {
        var contact = Contact(phone, email);
        return repository.ProfileAsync(contact.Phone, contact.Email, ct);
    }

    public Task<IReadOnlyList<CustomerFollowUpDto>> FollowUpsAsync(string due, CancellationToken ct)
    {
        if (due is not ("today" or "upcoming")) throw Invalid("due");
        return repository.FollowUpsAsync(VietnamTime.Today(clock), due == "upcoming", ct);
    }

    public Task<CustomerNoteDto> CreateAsync(CreateCustomerNoteRequest request, int userId, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(request);
        var contact = Contact(request.Phone, request.Email);
        return repository.SaveAsync(new CustomerNote(contact.Phone, contact.Email, request.Text, request.FollowUpOn, userId, clock.GetUtcNow()), ct);
    }

    public async Task<CustomerNoteDto?> UpdateAsync(int id, UpdateCustomerNoteRequest request, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(request);
        if (request.Done && request.FollowUpOn == null) throw Invalid("followUpOn");
        var note = await repository.FindAsync(id, ct);
        if (note == null) return null;
        if (!note.Version.SequenceEqual(request.Version)) throw new OutdatedVersionException("The note has changed.");
        note.Update(request.Text, request.FollowUpOn, request.Done, clock.GetUtcNow());
        return await repository.SaveAsync(note, ct);
    }

    public Task<bool> DeleteAsync(int id, CancellationToken ct) => repository.DeleteAsync(id, ct);

    private static (string? Phone, string? Email) Contact(string? phone, string? email)
    {
        if ((phone == null) == (email == null)) throw new InvalidValueException(new Dictionary<string, string[]> { ["phone"] = ["invalid"], ["email"] = ["invalid"] });
        if (phone != null) return (PhoneNumber.Normalize(phone) ?? throw Invalid("phone"), null);
        var address = email!.Trim().ToLowerInvariant();
        if (!EmailValidation.IsValid(address)) throw Invalid("email");
        return (null, address);
    }

    private static InvalidValueException Invalid(string field) => new(new Dictionary<string, string[]> { [field] = ["invalid"] });
}
