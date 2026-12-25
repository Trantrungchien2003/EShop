using Shop.Domain.Common;

namespace Shop.Application.Notifications;

/// <summary>Queues customer and staff notifications, and password reset emails.</summary>
public interface INotificationScheduler
{
    void OrderPlaced(int orderId);

    void LeadReceived(int leadId);

    void QuestionAnswered(int questionId, string answer);

    void RepairReceived(int ticketId);

    /// <summary>
    /// Queues a reset link for a customer account. The job finds the account itself and sends nothing when there is
    /// none, so the request takes as long whether or not the email has an account, and no reset token is stored.
    /// </summary>
    void PasswordResetRequested(string email, Language language);

    /// <summary>Queues a customer confirmation email. Only the sending job creates the token.</summary>
    void EmailConfirmationRequested(string email, Language language);
}
