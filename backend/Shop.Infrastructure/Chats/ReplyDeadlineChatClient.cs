using Microsoft.Extensions.AI;

namespace Shop.Infrastructure.Chats;

/// <summary>
/// Gives up on an answer that takes longer than <paramref name="timeout"/>, tool rounds included, with a
/// <see cref="TimeoutException"/>, so the chat window offers the form and Zalo instead of waiting. When the caller
/// cancels (the browser left), the <see cref="OperationCanceledException"/> passes through unchanged.
/// </summary>
public sealed class ReplyDeadlineChatClient(IChatClient innerClient, TimeSpan timeout, TimeProvider timeProvider)
    : DelegatingChatClient(innerClient)
{
    public override async Task<ChatResponse> GetResponseAsync(
        IEnumerable<ChatMessage> messages, ChatOptions? options = null, CancellationToken cancellationToken = default)
    {
        using var deadline = new CancellationTokenSource(timeout, timeProvider);
        using var linked = CancellationTokenSource.CreateLinkedTokenSource(cancellationToken, deadline.Token);
        try
        {
            return await base.GetResponseAsync(messages, options, linked.Token);
        }
        catch (Exception exception) when (deadline.IsCancellationRequested && !cancellationToken.IsCancellationRequested)
        {
            // A tool reading the database may fail with its own exception once the token is cancelled.
            throw new TimeoutException($"The assistant did not answer within {timeout.TotalSeconds:0} seconds.", exception);
        }
    }
}
