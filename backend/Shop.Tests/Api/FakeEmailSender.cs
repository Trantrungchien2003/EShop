using System.Collections.Concurrent;
using Shop.Application.Notifications;

namespace Shop.Tests.Api;

/// <summary>Captures outgoing emails in memory during tests without connecting to SMTP.</summary>
public sealed class FakeEmailSender : IEmailSender
{
    private readonly ConcurrentQueue<EmailMessage> _messages = new();

    public IReadOnlyList<EmailMessage> Messages => [.. _messages];

    public Task SendAsync(EmailMessage message, CancellationToken cancellationToken)
    {
        _messages.Enqueue(message);
        return Task.CompletedTask;
    }

    public void Clear() => _messages.Clear();
}
