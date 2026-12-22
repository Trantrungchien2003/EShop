namespace Shop.Application.Notifications;

/// <summary>Queues background notifications after an order or lead is saved.</summary>
public interface INotificationScheduler
{
    void OrderPlaced(int orderId);

    void LeadReceived(int leadId);
}
