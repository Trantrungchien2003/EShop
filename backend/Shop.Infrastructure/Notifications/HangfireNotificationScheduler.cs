using Hangfire;
using Shop.Application.Notifications;
using Shop.Domain.Common;

namespace Shop.Infrastructure.Notifications;

/// <summary>Enqueues notification emails as independent Hangfire jobs so retries never duplicate another recipient.</summary>
public class HangfireNotificationScheduler(IBackgroundJobClient jobs) : INotificationScheduler
{
    public void OrderPlaced(int orderId)
    {
        jobs.Enqueue<NotificationJobs>(job => job.SendOrderNotificationToStaffAsync(orderId, CancellationToken.None));
        jobs.Enqueue<NotificationJobs>(job => job.SendOrderConfirmationToCustomerAsync(orderId, CancellationToken.None));
    }

    public void QuestionAnswered(int questionId, string answer) =>
        jobs.Enqueue<NotificationJobs>(job => job.SendQuestionAnswerAsync(questionId, answer, CancellationToken.None));

    public void RepairReceived(int ticketId)
    {
        jobs.Enqueue<NotificationJobs>(job => job.SendRepairNotificationToStaffAsync(ticketId, CancellationToken.None));
        jobs.Enqueue<NotificationJobs>(job => job.SendRepairConfirmationToCustomerAsync(ticketId, CancellationToken.None));
    }

    public void LeadReceived(int leadId) =>
        jobs.Enqueue<NotificationJobs>(job => job.SendLeadNotificationToStaffAsync(leadId, CancellationToken.None));

    public void PasswordResetRequested(string email, Language language) =>
        jobs.Enqueue<NotificationJobs>(job => job.SendPasswordResetAsync(email, language, CancellationToken.None));

    public void EmailConfirmationRequested(string email, Language language) =>
        jobs.Enqueue<NotificationJobs>(job => job.SendEmailConfirmationAsync(email, language, CancellationToken.None));
}
