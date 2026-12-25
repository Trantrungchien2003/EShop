using Shop.Application.Notifications;
using Shop.Domain.Common;

namespace Shop.Infrastructure.Notifications;

/// <summary>Used when background jobs are disabled (tests, CLI commands, EF design-time).</summary>
public sealed class NullNotificationScheduler : INotificationScheduler
{
    public void OrderPlaced(int orderId)
    {
    }

    public void QuestionAnswered(int questionId, string answer) { }

    public void RepairReceived(int ticketId)
    {
    }

    public void LeadReceived(int leadId)
    {
    }

    public void PasswordResetRequested(string email, Language language)
    {
    }

    public void EmailConfirmationRequested(string email, Language language)
    {
    }
}
