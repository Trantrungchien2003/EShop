using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Chats;

public sealed record AdminChatQuery
{
    /// <summary>True lists only conversations the assistant passed to staff.</summary>
    public bool HandedOff { get; init; }

    [Range(1, 100_000)]
    public int Page { get; init; } = 1;

    [Range(1, 100)]
    public int PageSize { get; init; } = 20;
}
