using System.Collections.Concurrent;
using Shop.Application.Notifications;
using Shop.Domain.Common;

namespace Shop.Tests.Api;

/// <summary>Captures queued notification ids in memory during API tests.</summary>
public sealed class FakeNotificationScheduler : INotificationScheduler
{
    private readonly ConcurrentQueue<int> _orderPlacedIds = new();

    private readonly ConcurrentQueue<int> _leadReceivedIds = new();

    private readonly ConcurrentQueue<int> _repairReceivedIds = new();

    private readonly ConcurrentQueue<(string Email, Language Language)> _passwordResets = new();

    private readonly ConcurrentQueue<(string Email, Language Language)> _emailConfirmations = new();

    public IReadOnlyList<int> OrderPlacedIds => [.. _orderPlacedIds];

    public IReadOnlyList<int> LeadReceivedIds => [.. _leadReceivedIds];

    public IReadOnlyList<int> RepairReceivedIds => [.. _repairReceivedIds];

    public IReadOnlyList<(string Email, Language Language)> PasswordResets => [.. _passwordResets];

    public IReadOnlyList<(string Email, Language Language)> EmailConfirmations => [.. _emailConfirmations];

    public void OrderPlaced(int orderId) => _orderPlacedIds.Enqueue(orderId);

    public void LeadReceived(int leadId) => _leadReceivedIds.Enqueue(leadId);

    public void QuestionAnswered(int questionId, string answer) => QuestionAnsweredIds.Enqueue(questionId);

    public void RepairReceived(int ticketId) => _repairReceivedIds.Enqueue(ticketId);

    public void PasswordResetRequested(string email, Language language) => _passwordResets.Enqueue((email, language));

    public void EmailConfirmationRequested(string email, Language language) => _emailConfirmations.Enqueue((email, language));

    public ConcurrentQueue<int> QuestionAnsweredIds { get; } = new();

    public void Clear()
    {
        _orderPlacedIds.Clear();
        _leadReceivedIds.Clear();
        _repairReceivedIds.Clear();
        QuestionAnsweredIds.Clear();
        _passwordResets.Clear();
        _emailConfirmations.Clear();
    }
}
