using Microsoft.Extensions.Logging;
using Shop.Application.Notifications;

namespace Shop.Infrastructure.Notifications;

public partial class NotificationLogger(ILogger<NotificationLogger> logger) : INotificationLogger
{
    public void QueueFailed(string notificationKind, int entityId, Exception exception) =>
        LogQueueFailed(logger, notificationKind, entityId, exception);

    [LoggerMessage(LogLevel.Warning, "Failed to queue {NotificationKind} notification for id {EntityId}.")]
    private static partial void LogQueueFailed(
        ILogger logger, string notificationKind, int entityId, Exception exception);
}
