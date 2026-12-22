using Microsoft.EntityFrameworkCore;
using Shop.Application.Chats;
using Shop.Application.Common;
using Shop.Domain.Chats;

namespace Shop.Infrastructure.Persistence.Repositories;

public class ChatRepository(ShopDbContext context) : IChatRepository
{
    public const int FirstMessagePreviewLength = 120;

    public async Task<ChatSession?> FindAsync(Guid id, int messageCount, CancellationToken cancellationToken)
    {
        var session = await context.ChatSessions.SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (session is null)
        {
            return null;
        }

        var messages = await context.ChatMessages
            .AsNoTracking()
            .Where(message => message.SessionId == id)
            .OrderByDescending(message => message.Id)
            .Take(messageCount)
            .ToListAsync(cancellationToken);
        session.Messages.AddRange(messages.OrderBy(message => message.Id));
        return session;
    }

    public void Add(ChatSession session) => context.ChatSessions.Add(session);

    public void AddMessage(ChatMessage message) => context.ChatMessages.Add(message);

    public Task SaveChangesAsync(CancellationToken cancellationToken) => context.SaveChangesAsync(cancellationToken);

    public Task<int> DeleteUnchangedSinceAsync(DateTimeOffset before, CancellationToken cancellationToken) =>
        context.ChatSessions.Where(session => session.UpdatedAt < before).ExecuteDeleteAsync(cancellationToken);

    public async Task<PagedResult<AdminChatSummaryDto>> SearchAsync(
        AdminChatQuery query, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(query);
        var sessions = context.ChatSessions.AsNoTracking();
        if (query.HandedOff)
        {
            sessions = sessions.Where(session => session.HandoffReason != null);
        }

        var totalCount = await sessions.CountAsync(cancellationToken);
        var items = await sessions
            .OrderByDescending(session => session.UpdatedAt)
            .Skip((query.Page - 1) * query.PageSize)
            .Take(query.PageSize)
            .Select(session => new AdminChatSummaryDto(
                session.Id,
                session.Language,
                session.Currency,
                session.UserMessageCount,
                session.HandoffReason,
                context.ChatMessages
                    .Where(message => message.SessionId == session.Id && message.Role == ChatRole.User)
                    .OrderBy(message => message.Id)
                    .Select(message => message.Content.Substring(0, FirstMessagePreviewLength))
                    .FirstOrDefault(),
                session.CreatedAt,
                session.UpdatedAt))
            .ToListAsync(cancellationToken);
        return new PagedResult<AdminChatSummaryDto>(items, totalCount, query.Page, query.PageSize);
    }

    public async Task<AdminChatDetailDto?> GetDetailAsync(Guid id, CancellationToken cancellationToken)
    {
        var session = await context.ChatSessions.AsNoTracking()
            .SingleOrDefaultAsync(item => item.Id == id, cancellationToken);
        if (session is null)
        {
            return null;
        }

        var messages = await context.ChatMessages.AsNoTracking()
            .Where(message => message.SessionId == id)
            .OrderBy(message => message.Id)
            .Select(message => new AdminChatMessageDto(message.Role, message.Content, message.CreatedAt))
            .ToListAsync(cancellationToken);
        return new AdminChatDetailDto(
            session.Id, session.Language, session.Currency, session.HandoffReason, session.HandoffSummary,
            session.CreatedAt, messages);
    }
}
