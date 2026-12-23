using System.Linq.Expressions;
using Microsoft.EntityFrameworkCore;
using Shop.Application.Common;
using Shop.Application.Repairs;
using Shop.Application.Warranties;
using Shop.Domain.Common;
using Shop.Domain.Repairs;
using Shop.Domain.Stock;

namespace Shop.Infrastructure.Persistence.Repositories;

public class RepairRepository(ShopDbContext context) : IRepairRepository
{
    public Task<string?> FindCodeAsync(Guid requestId, CancellationToken cancellationToken) =>
        context.RepairTickets.Where(ticket => ticket.RequestId == requestId)
            .Select(ticket => ticket.Code).SingleOrDefaultAsync(cancellationToken);

    public Task<Serial?> FindSerialAsync(string number, CancellationToken cancellationToken) =>
        context.Serials.AsNoTracking().SingleOrDefaultAsync(serial => serial.SerialNumber == number, cancellationToken);

    public Task<bool> IsChatHandoffAsync(Guid sessionId, CancellationToken cancellationToken) =>
        context.ChatSessions.AnyAsync(session => session.Id == sessionId && session.HandoffReason != null, cancellationToken);

    public async Task<bool> TryAddAsync(RepairTicket ticket, CancellationToken cancellationToken)
    {
        context.RepairTickets.Add(ticket);
        try
        {
            await context.SaveUniqueChangesAsync(cancellationToken);
            return true;
        }
        catch (DuplicateValueException)
        {
            // Discard both the failed insert and its initial log before retrying.
            context.ChangeTracker.Clear();
            return false;
        }
    }

    public async Task<RepairTrackingDto?> LookUpAsync(
        string code, string phone, DateOnly today, CancellationToken cancellationToken)
    {
        var row = await context.RepairTickets.AsNoTracking()
            .Where(ticket => ticket.Code == code && ticket.Phone == phone)
            .Select(ticket => new
            {
                ticket.Code,
                ticket.Status,
                ticket.CreatedAt,
                ticket.UpdatedAt,
                ProductName = ticket.Product!.Translations.Where(text => text.Language == ticket.Language)
                    .Select(text => text.Name).FirstOrDefault(),
                ticket.ProductText,
                ticket.SerialNumber,
                ticket.Serial!.Warranty,
                History = ticket.Logs.OrderBy(log => log.Id)
                    .Select(log => new RepairTrackingEventDto(log.Status, log.CreatedAt)).ToList(),
            })
            .SingleOrDefaultAsync(cancellationToken);

        return row is null ? null : new(row.Code, row.Status, row.CreatedAt, row.UpdatedAt, row.ProductName,
            row.ProductText, row.SerialNumber, row.Warranty?.IsCovered(today), row.History);
    }

    public async Task<AdminRepairListDto> SearchAsync(
        AdminRepairQuery query, DateOnly today, CancellationToken cancellationToken)
    {
        var matches = context.RepairTickets.AsNoTracking();
        if (query.Status is { } status)
        {
            matches = matches.Where(ticket => ticket.Status == status);
        }

        if (query.Search?.Trim() is { Length: > 0 } search)
        {
            Expression<Func<RepairTicket, bool>> predicate = ticket =>
                ticket.Code.Contains(search) || (ticket.SerialNumber != null && ticket.SerialNumber.Contains(search));
            var words = SearchPredicateBuilder.SplitNormalizedWords(search);
            if (words.Length > 0)
            {
                predicate = SearchPredicateBuilder.OrElse(predicate,
                    SearchPredicateBuilder.BuildNameMatchesAllWords<RepairTicket>(ticket => ticket.CustomerName, words));
            }

            foreach (var fragment in SearchPredicateBuilder.ExtractPhoneFragments(search))
            {
                predicate = SearchPredicateBuilder.OrElse(predicate, ticket => ticket.Phone.Contains(fragment));
            }

            matches = matches.Where(predicate);
        }

        var total = await matches.CountAsync(cancellationToken);
        var rows = await matches.OrderByDescending(ticket => ticket.CreatedAt).ThenByDescending(ticket => ticket.Id)
            .Skip((query.Page - 1) * query.PageSize).Take(query.PageSize)
            .Select(ticket => new
            {
                ticket.Id,
                ticket.Code,
                ticket.Status,
                ticket.CustomerName,
                ticket.Phone,
                ProductName = ticket.Product!.Translations.Where(text => text.Language == Language.Vi)
                    .Select(text => text.Name).FirstOrDefault(),
                ticket.ProductText,
                ticket.SerialNumber,
                ticket.Serial!.Warranty,
                ticket.CreatedAt,
                ticket.UpdatedAt,
            })
            .ToListAsync(cancellationToken);

        var items = rows.Select(row => new AdminRepairSummaryDto(row.Id, row.Code, row.Status, row.CustomerName,
            row.Phone, row.ProductName, row.ProductText, row.SerialNumber, row.Warranty?.IsCovered(today),
            row.CreatedAt, row.UpdatedAt)).ToArray();
        return new(items, total, query.Page, query.PageSize);
    }

    public async Task<AdminRepairDetailDto?> GetDetailAsync(int id, DateOnly today, CancellationToken cancellationToken)
    {
        var row = await context.RepairTickets.AsNoTracking()
            .Where(ticket => ticket.Id == id)
            .Select(ticket => new
            {
                Ticket = ticket,
                Product = ticket.Product == null ? null : new RepairProductDto(ticket.Product.Id, ticket.Product.Sku,
                    ticket.Product.Translations.Where(text => text.Language == Language.Vi)
                        .Select(text => text.Name).FirstOrDefault() ?? ticket.Product.Sku),
                ticket.Serial!.Warranty,
                ChatNumber = context.ChatSessions.Where(session => session.Id == ticket.ChatSessionId)
                    .Select(session => (int?)session.Number).FirstOrDefault(),
                History = ticket.Logs.OrderBy(log => log.Id).Select(log => new AdminRepairLogDto(
                    log.Status, log.Note, context.Users.Where(user => user.Id == log.UserId)
                        .Select(user => user.Email).FirstOrDefault(), log.CreatedAt)).ToList(),
            })
            .SingleOrDefaultAsync(cancellationToken);
        if (row is null)
        {
            return null;
        }

        var ticket = row.Ticket;
        return new(ticket.Id, ticket.Code, ticket.Version, ticket.Status, ticket.Language, ticket.CustomerName,
            ticket.Phone, ticket.Email, ticket.SerialNumber, ticket.ProductText, ticket.Problem, ticket.StaffNote,
            ticket.CreatedAt, ticket.UpdatedAt, row.Product, WarrantyDto.From(row.Warranty, today), row.ChatNumber,
            ticket.AllowedStatuses(), row.History);
    }

    public Task<RepairTicket?> FindForUpdateAsync(int id, CancellationToken cancellationToken) =>
        context.RepairTickets.SingleOrDefaultAsync(ticket => ticket.Id == id, cancellationToken);

    public async Task SaveChangesAsync(CancellationToken cancellationToken)
    {
        try
        {
            await context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException exception)
        {
            throw new OutdatedVersionException("The repair ticket changed concurrently.", exception);
        }
    }
}
