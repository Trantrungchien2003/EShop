using Shop.Application.Common;
using Shop.Domain.Chats;

namespace Shop.Application.Chats;

public interface IChatRepository
{
    /// <summary>Loads a session with its last <paramref name="messageCount"/> messages, oldest first.</summary>
    Task<ChatSession?> FindAsync(Guid id, int messageCount, CancellationToken cancellationToken);

    void Add(ChatSession session);

    void AddMessage(ChatMessage message);

    Task SaveChangesAsync(CancellationToken cancellationToken);

    /// <summary>Deletes sessions, with their messages, that have not changed since <paramref name="before"/>.</summary>
    Task<int> DeleteUnchangedSinceAsync(DateTimeOffset before, CancellationToken cancellationToken);

    Task<PagedResult<AdminChatSummaryDto>> SearchAsync(AdminChatQuery query, CancellationToken cancellationToken);

    Task<AdminChatDetailDto?> GetDetailAsync(int number, CancellationToken cancellationToken);
}
