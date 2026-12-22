using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Leads;
using Shop.Application.Users;
using Shop.Domain.Common;
using Shop.Domain.Leads;
using Shop.Domain.Orders;

namespace Shop.Infrastructure.Persistence.Repositories;

public class LeadRepository(ShopDbContext context, IUserLookupRepository users) : ILeadRepository
{
    public Task<bool> ExistsByRequestIdAsync(Guid requestId, CancellationToken cancellationToken) =>
        context.Leads.AsNoTracking().AnyAsync(lead => lead.RequestId == requestId, cancellationToken);

    public Task<bool> IsProductVisibleAsync(int productId, CancellationToken cancellationToken) =>
        context.Products.AsNoTracking()
            .AnyAsync(product => product.Id == productId && product.IsActive, cancellationToken);

    public Task<bool> IsChatHandoffAsync(Guid chatSessionId, CancellationToken cancellationToken) =>
        context.ChatSessions.AsNoTracking()
            .AnyAsync(session => session.Id == chatSessionId && session.HandoffReason != null, cancellationToken);

    public async Task<bool> TryAddAsync(Lead lead, CancellationToken cancellationToken)
    {
        context.Leads.Add(lead);
        try
        {
            await context.SaveUniqueChangesAsync(cancellationToken);
            return true;
        }
        catch (DuplicateValueException)
        {
            context.Entry(lead).State = EntityState.Detached;
            return false;
        }
    }

    public async Task<PagedResult<AdminLeadSummaryDto>> SearchAsync(
        AdminLeadQuery query, CancellationToken cancellationToken)
    {
        var matches = Filter(query);
        var totalCount = await matches.CountAsync(cancellationToken);

        var rows = await matches
            .OrderByDescending(lead => lead.CreatedAt)
            .ThenByDescending(lead => lead.Id)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(lead => new LeadSummaryRow
            {
                Id = lead.Id,
                CreatedAt = lead.CreatedAt,
                Source = lead.Source,
                Status = lead.Status,
                Name = lead.Name,
                Phone = lead.Phone,
                Email = lead.Email,
                CountryCode = lead.CountryCode,
                ProductId = lead.ProductId,
                ProductName = lead.Product == null
                    ? null
                    : lead.Product.Translations
                        .Where(text => text.Language == Language.Vi)
                        .Select(text => text.Name)
                        .FirstOrDefault(),
                Quantity = lead.Quantity,
                AssignedToId = lead.AssignedToId,
                OrderId = context.Orders
                    .Where(order => order.LeadId == lead.Id)
                    .OrderBy(order => order.Status == OrderStatus.Cancelled ? 1 : 0)
                    .ThenByDescending(order => order.Id)
                    .Select(order => (int?)order.Id)
                    .FirstOrDefault(),
            })
            .ToListAsync(cancellationToken);

        var assigneeIds = rows
            .Where(row => row.AssignedToId is not null)
            .Select(row => row.AssignedToId!.Value)
            .ToArray();
        var emailsById = await users.GetEmailsByIdsAsync(assigneeIds, cancellationToken);

        List<AdminLeadSummaryDto> items =
        [
            .. rows.Select(row => new AdminLeadSummaryDto(
                row.Id,
                row.CreatedAt,
                row.Source,
                row.Status,
                row.Name,
                row.Phone,
                row.Email,
                row.CountryCode,
                row.ProductId is { } productId && row.ProductName is not null
                    ? new LeadProductSummaryDto(productId, row.ProductName)
                    : null,
                row.Quantity,
                row.AssignedToId is { } assigneeId && emailsById.TryGetValue(assigneeId, out var email)
                    ? new StaffUserDto(assigneeId, email)
                    : null,
                row.OrderId)),
        ];

        return new(items, totalCount, query.Page, query.PageSize);
    }

    public async Task<LeadCountsDto> GetCountsAsync(CancellationToken cancellationToken)
    {
        var counts = await context.Leads
            .AsNoTracking()
            .GroupBy(lead => lead.Status)
            .Select(group => new { Status = group.Key, Count = group.Count() })
            .ToDictionaryAsync(item => item.Status, item => item.Count, cancellationToken);

        return new(
            counts.GetValueOrDefault(LeadStatus.New),
            counts.GetValueOrDefault(LeadStatus.Contacted),
            counts.GetValueOrDefault(LeadStatus.Converted),
            counts.GetValueOrDefault(LeadStatus.Closed));
    }

    public async Task<AdminLeadDetailDto?> GetDetailAsync(int id, CancellationToken cancellationToken)
    {
        var row = await context.Leads
            .AsNoTracking()
            .Where(lead => lead.Id == id)
            .Select(lead => new LeadDetailRow
            {
                Id = lead.Id,
                Version = lead.Version,
                CreatedAt = lead.CreatedAt,
                ConsentAt = lead.ConsentAt,
                Source = lead.Source,
                ChatNumber = context.ChatSessions
                    .Where(session => session.Id == lead.ChatSessionId)
                    .Select(session => (int?)session.Number)
                    .FirstOrDefault(),
                Status = lead.Status,
                Language = lead.Language,
                Name = lead.Name,
                Phone = lead.Phone,
                Email = lead.Email,
                CountryCode = lead.CountryCode,
                ProductId = lead.ProductId,
                ProductSku = lead.Product == null ? null : lead.Product.Sku,
                ProductName = lead.Product == null
                    ? null
                    : lead.Product.Translations
                        .Where(text => text.Language == Language.Vi)
                        .Select(text => text.Name)
                        .FirstOrDefault(),
                ProductIsQuoteOnly = lead.Product != null && lead.Product.IsQuoteOnly,
                Quantity = lead.Quantity,
                Message = lead.Message,
                StaffNote = lead.StaffNote,
                AssignedToId = lead.AssignedToId,
            })
            .SingleOrDefaultAsync(cancellationToken);

        if (row is null)
        {
            return null;
        }

        var order = await context.Orders
            .AsNoTracking()
            .Where(item => item.LeadId == id)
            .OrderBy(item => item.Status == OrderStatus.Cancelled ? 1 : 0)
            .ThenByDescending(item => item.Id)
            .Select(item => new LeadOrderSummaryDto(item.Id, item.Code, item.Status))
            .FirstOrDefaultAsync(cancellationToken);

        StaffUserDto? assignedTo = null;
        if (row.AssignedToId is { } assigneeId)
        {
            var emailsById = await users.GetEmailsByIdsAsync([assigneeId], cancellationToken);
            if (emailsById.TryGetValue(assigneeId, out var email))
            {
                assignedTo = new StaffUserDto(assigneeId, email);
            }
        }

        return new AdminLeadDetailDto(
            row.Id,
            row.Version,
            row.CreatedAt,
            row.ConsentAt,
            row.Source,
            row.ChatNumber,
            row.Status,
            row.Language,
            row.Name,
            row.Phone,
            row.Email,
            row.CountryCode,
            row.ProductId is { } productId && row.ProductSku is not null && row.ProductName is not null
                ? new LeadProductDetailDto(productId, row.ProductSku, row.ProductName, row.ProductIsQuoteOnly)
                : null,
            row.Quantity,
            row.Message,
            row.StaffNote,
            assignedTo,
            order);
    }

    public Task<Lead?> FindForUpdateAsync(int id, CancellationToken cancellationToken) =>
        context.Leads.SingleOrDefaultAsync(lead => lead.Id == id, cancellationToken);

    public void RequireVersion(Lead lead, byte[] version)
    {
        var entry = context.Entry(lead);
        entry.Property(item => item.Version).OriginalValue = version;
        entry.Property(item => item.Status).IsModified = true;
    }

    public async Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        try
        {
            await context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException exception)
        {
            throw new OutdatedVersionException("The lead was changed after it was opened.", exception);
        }
    }

    private IQueryable<Lead> Filter(AdminLeadQuery query)
    {
        var leads = context.Leads.AsNoTracking();

        if (query.Status is { } status)
        {
            leads = leads.Where(lead => lead.Status == status);
        }

        if (query.AssignedToId is { } assignedToId)
        {
            leads = leads.Where(lead => lead.AssignedToId == assignedToId);
        }

        var trimmed = query.Search?.Trim();
        if (string.IsNullOrEmpty(trimmed))
        {
            return leads;
        }

        Expression<Func<Lead, bool>>? predicate = null;

        var words = SearchPredicateBuilder.SplitNormalizedWords(trimmed);
        if (words.Length > 0)
        {
            predicate = SearchPredicateBuilder.BuildNameMatchesAllWords<Lead>(lead => lead.Name, words);
        }

        Expression<Func<Lead, bool>> emailMatch = lead => lead.Email != null && lead.Email.Contains(trimmed);
        predicate = predicate is null ? emailMatch : SearchPredicateBuilder.OrElse(predicate, emailMatch);

        foreach (var fragment in SearchPredicateBuilder.ExtractPhoneFragments(trimmed))
        {
            var localFragment = fragment;
            Expression<Func<Lead, bool>> phoneMatch = lead => lead.Phone != null && lead.Phone.Contains(localFragment);
            predicate = SearchPredicateBuilder.OrElse(predicate, phoneMatch);
        }

        return leads.Where(predicate);
    }

    private sealed class LeadSummaryRow
    {
        public int Id { get; init; }

        public DateTimeOffset CreatedAt { get; init; }

        public LeadSource Source { get; init; }

        public LeadStatus Status { get; init; }

        public required string Name { get; init; }

        public string? Phone { get; init; }

        public string? Email { get; init; }

        public required string CountryCode { get; init; }

        public int? ProductId { get; init; }

        public string? ProductName { get; init; }

        public int? Quantity { get; init; }

        public int? AssignedToId { get; init; }

        public int? OrderId { get; init; }
    }

    private sealed class LeadDetailRow
    {
        public int Id { get; init; }

        public required byte[] Version { get; init; }

        public DateTimeOffset CreatedAt { get; init; }

        public DateTimeOffset ConsentAt { get; init; }

        public LeadSource Source { get; init; }

        public int? ChatNumber { get; init; }

        public LeadStatus Status { get; init; }

        public Language Language { get; init; }

        public required string Name { get; init; }

        public string? Phone { get; init; }

        public string? Email { get; init; }

        public required string CountryCode { get; init; }

        public int? ProductId { get; init; }

        public string? ProductSku { get; init; }

        public string? ProductName { get; init; }

        public bool ProductIsQuoteOnly { get; init; }

        public int? Quantity { get; init; }

        public required string Message { get; init; }

        public string? StaffNote { get; init; }

        public int? AssignedToId { get; init; }
    }
}
