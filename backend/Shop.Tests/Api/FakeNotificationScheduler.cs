using System.Collections.Concurrent;
using Shop.Application.Notifications;

namespace Shop.Tests.Api;

/// <summary>Captures queued notification ids in memory during API tests.</summary>
public sealed class FakeNotificationScheduler : INotificationScheduler
{
    private readonly ConcurrentQueue<int> _orderPlacedIds = new();

    private readonly ConcurrentQueue<int> _leadReceivedIds = new();

    public IReadOnlyList<int> OrderPlacedIds => [.. _orderPlacedIds];

    public IReadOnlyList<int> LeadReceivedIds => [.. _leadReceivedIds];

    public void OrderPlaced(int orderId) => _orderPlacedIds.Enqueue(orderId);

    public void LeadReceived(int leadId) => _leadReceivedIds.Enqueue(leadId);

    public void Clear()
    {
        _orderPlacedIds.Clear();
        _leadReceivedIds.Clear();
    }
}
