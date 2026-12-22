using Hangfire;
using Shop.Application.Notifications;

namespace Shop.Infrastructure.Notifications;

/// <summary>Enqueues notification emails as independent Hangfire jobs so retries never duplicate another recipient.</summary>
public class HangfireNotificationScheduler(IBackgroundJobClient jobs) : INotificationScheduler
{
    public void OrderPlaced(int orderId)
    {
        jobs.Enqueue<NotificationJobs>(job => job.SendOrderNotificationToStaffAsync(orderId, CancellationToken.None));
        jobs.Enqueue<NotificationJobs>(job => job.SendOrderConfirmationToCustomerAsync(orderId, CancellationToken.None));
    }

    public void LeadReceived(int leadId) =>
        jobs.Enqueue<NotificationJobs>(job => job.SendLeadNotificationToStaffAsync(leadId, CancellationToken.None));
}
