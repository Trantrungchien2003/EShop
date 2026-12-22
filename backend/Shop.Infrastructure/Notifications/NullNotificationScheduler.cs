using Shop.Application.Notifications;

namespace Shop.Infrastructure.Notifications;

/// <summary>Used when background jobs are disabled (tests, CLI commands, EF design-time).</summary>
public sealed class NullNotificationScheduler : INotificationScheduler
{
    public void OrderPlaced(int orderId)
    {
    }

    public void LeadReceived(int leadId)
    {
    }
}
