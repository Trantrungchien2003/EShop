namespace Shop.Application.Notifications;

/// <summary>Records non-fatal notification queueing failures without exposing personal data.</summary>
public interface INotificationLogger
{
    void QueueFailed(string notificationKind, int entityId, Exception exception);
}
