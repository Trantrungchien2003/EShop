using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Customers;
using Shop.Domain.Common;
using Shop.Domain.Customers;
using Shop.Infrastructure.Users;

namespace Shop.Infrastructure.Persistence.Repositories;

public class CustomerRepository(ShopDbContext context) : ICustomerRepository
{
    private IQueryable<User> Accounts => context.Users.AsNoTracking().Where(u => !context.UserRoles.Any(r => r.UserId == u.Id));

    // A phone and an email are separate keys, even when both occur on the same record.
    private IQueryable<Activity> Activities()
    {
        var orders = context.Orders.Select(o => new Activity { Phone = o.Phone, Email = o.Email, Name = o.CustomerName, At = o.CreatedAt, Kind = "order" });
        var leads = context.Leads.Select(l => new Activity { Phone = l.Phone, Email = l.Email, Name = l.Name, At = l.CreatedAt, Kind = "lead" });
        var users = Accounts.Select(u => new Activity { Phone = u.PhoneNumber, Email = u.Email, Name = u.FullName, At = u.ConsentAt ?? DateTimeOffset.MinValue, Kind = "account" });
        return orders.Concat(leads).Concat(users);
    }

    public async Task<PagedResult<CustomerContactDto>> SearchAsync(string search, string? phone, int page, int pageSize, CancellationToken ct)
    {
        var activity = Activities();
        var emailOnly = search.Contains('@');
        var matches = phone != null ? activity.Where(a => a.Phone != null && a.Phone.StartsWith(phone))
          : activity.Where(a => (a.Email != null && a.Email.Contains(search)) || (!emailOnly && a.Name != null && a.Name.Contains(search)));
        // Use matching keys only to select contacts. Include every activity on each key in the totals.
        var phones = matches.Where(a => a.Phone != null).Select(a => a.Phone);
        var emails = matches.Where(a => a.Email != null && (a.Phone == null || a.Kind == "account")).Select(a => a.Email);
        var rows = activity.Where(a => a.Phone != null && phones.Contains(a.Phone)).Select(a => new { Key = a.Phone!, a.Kind, a.At })
          .Concat(activity.Where(a => a.Email != null && emails.Contains(a.Email)).Select(a => new { Key = a.Email!, a.Kind, a.At }));
        var grouped = rows.GroupBy(a => a.Key).Select(g => new
        {
            Key = g.Key,
            Last = g.Max(a => a.At),
            Orders = g.Count(a => a.Kind == "order"),
            Leads = g.Count(a => a.Kind == "lead"),
            Accounts = g.Count(a => a.Kind == "account")
        });
        var count = await grouped.CountAsync(ct);
        var items = await grouped.OrderByDescending(a => a.Last).ThenBy(a => a.Key).Skip((page - 1) * pageSize).Take(pageSize).ToListAsync(ct);
        var names = await NamesAsync(items.Select(i => i.Key).ToArray(), ct);
        return new(items.Select(i => new CustomerContactDto(i.Key.Contains('@') ? null : i.Key, i.Key.Contains('@') ? i.Key.Trim().ToLowerInvariant() : null,
          names[i.Key].Distinct(StringComparer.OrdinalIgnoreCase).Take(3).ToArray(), i.Accounts > 0, i.Orders, i.Leads, i.Last)).ToList(), count, page, pageSize);
    }

    private async Task<ILookup<string, string>> NamesAsync(string[] keys, CancellationToken ct)
    {
        if (keys.Length == 0) return Enumerable.Empty<string>().ToLookup(key => key);
        var rows = await Activities().Where(a => a.Name != null && (keys.Contains(a.Phone!) || keys.Contains(a.Email!)))
          .OrderByDescending(a => a.At).Select(a => new { a.Phone, a.Email, a.Name }).ToListAsync(ct);
        return rows.SelectMany(a => new[] { a.Phone, a.Email }.OfType<string>().Select(key => (key, a.Name)))
          .ToLookup(a => a.key, a => a.Name!, StringComparer.OrdinalIgnoreCase);
    }

    public async Task<CustomerProfileDto?> ProfileAsync(string? phone, string? email, CancellationToken ct)
    {
        var user = await Accounts.Where(u => phone != null ? u.PhoneNumber == phone : u.Email == email)
          .OrderByDescending(u => u.ConsentAt).ThenByDescending(u => u.Id)
            .Select(u => new { u.Id, u.FullName, u.Email, u.PhoneNumber, u.ConsentAt, u.ResellerLevel })
            .FirstOrDefaultAsync(ct);
        var userId = user?.Id;
        var orders = await context.Orders.Where(o => (phone != null ? o.Phone == phone : o.Email == email) || (userId != null && o.UserId == userId))
          .OrderByDescending(o => o.CreatedAt).Select(o => new
          {
              o.Phone,
              o.Email,
              Name = o.CustomerName,
              o.CreatedAt,
              Item = new CustomerOrderDto(o.Id, o.Code, o.CreatedAt, o.Status, o.Total, o.CurrencyCode)
          }).ToListAsync(ct);
        var requests = context.Leads.Where(l => phone != null ? l.Phone == phone : l.Email == email);
        var leads = await requests.OrderByDescending(l => l.CreatedAt).Select(l => new
        {
            l.Phone,
            l.Email,
            l.Name,
            l.CreatedAt,
            Item = new CustomerLeadDto(l.Id, l.CreatedAt, l.Status, l.Source, l.Product == null ? null :
            l.Product.Translations.Where(t => t.Language == Language.Vi).Select(t => t.Name).FirstOrDefault())
        }).ToListAsync(ct);
        var notes = await (from n in context.CustomerNotes
                           join author in context.Users on n.CreatedByUserId equals author.Id
                           where phone != null ? n.Phone == phone : n.Email == email
                           orderby n.CreatedAt descending, n.Id descending
                           select new ProfileNoteDto(n.Id, n.Text, n.FollowUpOn, n.FollowUpDoneAt, author.Email!, n.CreatedAt, n.UpdatedAt, n.Version)).ToListAsync(ct);
        if (user == null && orders.Count + leads.Count + notes.Count == 0) return null;
        var chats = await context.ChatSessions.Where(c => requests.Any(l => l.ChatSessionId == c.Id)).OrderByDescending(c => c.CreatedAt)
          .Select(c => new CustomerChatDto(c.Number, c.CreatedAt, c.HandoffReason)).ToListAsync(ct);
        var names = orders.Select(o => (o.Name, o.CreatedAt)).Concat(leads.Select(l => (l.Name, l.CreatedAt)))
          .OrderByDescending(x => x.CreatedAt).Select(x => x.Name).Append(user?.FullName).OfType<string>().Distinct(StringComparer.OrdinalIgnoreCase).ToList();
        var phones = orders.Select(o => (string?)o.Phone).Concat(leads.Select(l => l.Phone)).Append(user?.PhoneNumber)
          .Select(PhoneNumber.Normalize).OfType<string>().Where(p => p != phone).Distinct().ToList();
        var emails = orders.Select(o => o.Email).Concat(leads.Select(l => l.Email)).Append(user?.Email)
          .OfType<string>().Select(e => e.Trim().ToLowerInvariant()).Where(e => e != email).Distinct().ToList();
        var account = user == null ? null : new CustomerAccountDto(user.FullName, user.Email!.Trim().ToLowerInvariant(), PhoneNumber.Normalize(user.PhoneNumber), user.ConsentAt, user.ResellerLevel);
        return new(phone, email, names, account, orders.Select(o => o.Item).ToList(), leads.Select(l => l.Item).ToList(), chats, phones, emails, notes);
    }

    public async Task<IReadOnlyList<CustomerFollowUpDto>> FollowUpsAsync(DateOnly today, bool upcoming, CancellationToken ct)
    {
        var end = today.AddDays(7);
        var notes = await context.CustomerNotes.AsNoTracking().Where(n => n.FollowUpDoneAt == null &&
          (upcoming ? n.FollowUpOn > today && n.FollowUpOn <= end : n.FollowUpOn <= today))
          .OrderBy(n => n.FollowUpOn).ThenBy(n => n.Id).Take(100).ToListAsync(ct);
        var names = await NamesAsync(notes.Select(n => n.Phone ?? n.Email!).Distinct().ToArray(), ct);
        return notes.Select(n => new CustomerFollowUpDto(n.Id, n.Phone, n.Email, names[n.Phone ?? n.Email!].FirstOrDefault(), n.Text, n.FollowUpOn!.Value, n.FollowUpOn < today, n.Version)).ToList();
    }

    private IQueryable<CustomerNoteDto> Notes(int id) =>
      from n in context.CustomerNotes
      join author in context.Users on n.CreatedByUserId equals author.Id
      where n.Id == id
      select new CustomerNoteDto(n.Id, n.Phone, n.Email, n.Text, n.FollowUpOn, n.FollowUpDoneAt, author.Email!, n.CreatedAt, n.UpdatedAt, n.Version);

    public Task<CustomerNote?> FindAsync(int id, CancellationToken ct) => context.CustomerNotes.SingleOrDefaultAsync(n => n.Id == id, ct);

    public async Task<CustomerNoteDto> SaveAsync(CustomerNote note, CancellationToken ct)
    {
        ArgumentNullException.ThrowIfNull(note);
        if (note.Id == 0) context.CustomerNotes.Add(note);
        try
        {
            await context.SaveChangesAsync(ct);
        }
        catch (DbUpdateConcurrencyException ex)
        {
            throw new OutdatedVersionException("The note changed concurrently.", ex);
        }
        return await Notes(note.Id).SingleAsync(ct);
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken ct) =>
      await context.CustomerNotes.Where(n => n.Id == id).ExecuteDeleteAsync(ct) > 0;

    private sealed class Activity
    {
        public string? Phone { get; init; }
        public string? Email { get; init; }
        public string? Name { get; init; }
        public DateTimeOffset At { get; init; }
        public required string Kind { get; init; }
    }
}
