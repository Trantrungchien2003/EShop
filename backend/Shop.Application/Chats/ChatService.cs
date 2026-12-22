using System.Globalization;
using Microsoft.Extensions.AI;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Application.Stores;
using Shop.Domain.Common;
using AiChatMessage = Microsoft.Extensions.AI.ChatMessage;
using AiChatRole = Microsoft.Extensions.AI.ChatRole;
using ChatSession = Shop.Domain.Chats.ChatSession;
using StoredChatMessage = Shop.Domain.Chats.ChatMessage;
using StoredChatRole = Shop.Domain.Chats.ChatRole;

namespace Shop.Application.Chats;

/// <summary>
/// Answers customers through the AI assistant. The conversation is kept on the server, so a browser cannot put
/// words in the assistant's mouth, and prices reach the assistant only through <see cref="ChatTools"/>.
/// </summary>
public class ChatService(
    IChatRepository chats,
    IChatClientProvider clients,
    ICatalogRepository catalog,
    StoreSettingsService store,
    TimeProvider timeProvider)
{
    public const int MaxMessageLength = 1000;

    /// <summary>Messages a customer may send in one conversation (the spec's limit).</summary>
    public const int MaxUserMessages = 30;

    /// <summary>Earlier messages sent to the provider with each new one.</summary>
    public const int HistoryMessages = 20;

    public const int MaxReplyTokens = 1500;

    public const int MaxSummaryLength = 1000;

    public const int MaxProductCards = 4;

    /// <summary>Conversations unchanged for this long are deleted when a new one starts.</summary>
    public static readonly TimeSpan Retention = TimeSpan.FromDays(90);

    public bool IsAvailable => clients.GetClient() is not null;

    public async Task<ChatReplyDto> SendAsync(SendChatMessageRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        var (language, currency, text) = Validate(request);
        var client = clients.GetClient() ?? throw new ChatUnavailableException("The assistant is turned off.");

        var now = timeProvider.GetUtcNow();
        var session = request.SessionId is { } id
            ? await chats.FindAsync(id, HistoryMessages, cancellationToken)
            : null;
        var isNew = session is null;
        if (session is null)
        {
            session = new ChatSession { Id = Guid.NewGuid(), CreatedAt = now };
        }
        else if (session.UserMessageCount >= MaxUserMessages)
        {
            throw new ChatLimitReachedException();
        }

        session.Language = language;
        session.Currency = currency;

        var contact = await store.GetContactAsync(cancellationToken);
        List<AiChatMessage> messages =
        [
            new(AiChatRole.System, ChatPrompt.Instructions),
            new(AiChatRole.System, ChatPrompt.Context(language, currency, VietnamTime.Today(timeProvider), contact.StoreName)),
            .. session.Messages.Select(message => new AiChatMessage(
                message.Role == StoredChatRole.Assistant ? AiChatRole.Assistant : AiChatRole.User, message.Content)),
            new(AiChatRole.User, text),
        ];

        var tools = new ChatTools(catalog, store, language, currency);
        string reply;
        try
        {
            var response = await client.GetResponseAsync(
                messages,
                new ChatOptions
                {
                    Tools = tools.Functions,
                    MaxOutputTokens = MaxReplyTokens,
                    // Short shop answers do not need deep thinking; low effort keeps them quick and cheap.
                    Reasoning = new ReasoningOptions { Effort = ReasoningEffort.Low },
                },
                cancellationToken);
            if (response.FinishReason == ChatFinishReason.ContentFilter)
            {
                throw new ChatUnavailableException("The provider declined to answer.");
            }

            reply = response.Text.Trim();
            if (reply.Length == 0)
            {
                // Says in the log whether the model stopped without text or ran out of tool rounds.
                throw new ChatUnavailableException(string.Create(
                    CultureInfo.InvariantCulture,
                    $"The assistant gave an empty answer (finish reason {response.FinishReason?.Value ?? "none"}, {response.Messages.Count} messages)."));
            }
        }
        catch (Exception exception) when (exception is not ChatUnavailableException
            && !(exception is OperationCanceledException && cancellationToken.IsCancellationRequested))
        {
            // Only the browser leaving ends without an answer; a provider's own timeout is a failure like any other.
            throw new ChatUnavailableException("The assistant could not answer.", exception);
        }

        session.UserMessageCount++;
        session.UpdatedAt = timeProvider.GetUtcNow();
        if (tools.HandoffReason is { } reason)
        {
            session.HandoffReason = reason;
            session.HandoffSummary = tools.HandoffSummary;
        }

        if (isNew)
        {
            chats.Add(session);
        }

        chats.AddMessage(new StoredChatMessage
        {
            SessionId = session.Id,
            Role = StoredChatRole.User,
            Content = text,
            CreatedAt = now,
        });
        chats.AddMessage(new StoredChatMessage
        {
            SessionId = session.Id,
            Role = StoredChatRole.Assistant,
            Content = reply,
            CreatedAt = session.UpdatedAt,
        });
        await chats.SaveChangesAsync(cancellationToken);

        if (isNew)
        {
            await chats.DeleteUnchangedSinceAsync(now - Retention, cancellationToken);
        }

        var cards = await catalog.GetCardsWithStockAsync(
            [.. tools.ProductIds.Take(MaxProductCards)], language, cancellationToken);
        IReadOnlyList<ProductCardDto> products =
        [
            .. tools.ProductIds.Take(MaxProductCards)
                .Where(cards.ContainsKey)
                .Select(productId => cards[productId].Card),
        ];

        return new ChatReplyDto(
            session.Id,
            reply,
            products,
            tools.HandoffReason is { } handoff ? new ChatHandoffDto(handoff, tools.HandoffSummary ?? string.Empty) : null,
            MaxUserMessages - session.UserMessageCount);
    }

    public Task<PagedResult<AdminChatSummaryDto>> SearchAsync(
        AdminChatQuery query, CancellationToken cancellationToken) =>
        chats.SearchAsync(query, cancellationToken);

    public Task<AdminChatDetailDto?> GetDetailAsync(int number, CancellationToken cancellationToken) =>
        chats.GetDetailAsync(number, cancellationToken);

    private static (Language Language, CurrencyCode Currency, string Text) Validate(SendChatMessageRequest request)
    {
        Dictionary<string, string[]> errors = [];
        if (request.Language is not { } language || !Enum.IsDefined(language))
        {
            errors["language"] = ["A valid language is required."];
            language = Language.Vi;
        }

        if (request.Currency is not { } currency || !Enum.IsDefined(currency))
        {
            errors["currency"] = ["A valid currency is required."];
            currency = CurrencyCode.Vnd;
        }

        var text = request.Message?.Trim() ?? string.Empty;
        if (text.Length == 0)
        {
            errors["message"] = ["The message is required."];
        }
        else if (text.Length > MaxMessageLength)
        {
            errors["message"] = [$"The message must be at most {MaxMessageLength} characters."];
        }

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        return (language, currency, text);
    }
}
