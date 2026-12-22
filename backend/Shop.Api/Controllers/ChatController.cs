using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Shop.Application.Chats;

namespace Shop.Api.Controllers;

/// <summary>The AI sales assistant for customers.</summary>
[ApiController]
[Route("api/chat")]
[AllowAnonymous]
public partial class ChatController(ChatService chat, ILogger<ChatController> logger) : ControllerBase
{
    /// <summary>Every message costs a call to the AI provider, so each address gets a few per minute.</summary>
    public const string ChatRateLimit = "Chat";

    /// <summary>Whether the window should offer the assistant or only the contact options.</summary>
    [HttpGet("status")]
    public ChatStatusDto GetStatus() => new(chat.IsAvailable, ChatService.MaxUserMessages);

    [HttpPost]
    [EnableRateLimiting(ChatRateLimit)]
    public async Task<ActionResult<ChatReplyDto>> SendAsync(
        [FromBody] SendChatMessageRequest request, CancellationToken cancellationToken)
    {
        try
        {
            return await chat.SendAsync(request, cancellationToken);
        }
        catch (ChatUnavailableException exception)
        {
            LogUnavailable(logger, exception, exception.Message);
            return Problem(
                title: "The assistant is not available.",
                statusCode: StatusCodes.Status503ServiceUnavailable,
                extensions: new Dictionary<string, object?> { ["reason"] = "unavailable" });
        }
    }

    [LoggerMessage(LogLevel.Warning, "The AI assistant could not answer: {Reason}")]
    private static partial void LogUnavailable(ILogger logger, Exception exception, string reason);
}
