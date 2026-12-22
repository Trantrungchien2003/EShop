namespace Shop.Application.Notifications;

/// <summary>An outgoing email with both plain-text and HTML bodies.</summary>
public sealed record EmailMessage(
    string To,
    string Subject,
    string TextBody,
    string HtmlBody);
