using MailKit;
using MailKit.Net.Smtp;
using MailKit.Security;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using MimeKit;
using Shop.Application.Notifications;

namespace Shop.Infrastructure.Notifications;

/// <summary>Sends transactional emails over SMTP via MailKit, or logs once and skips when Email:Host is empty.</summary>
public partial class SmtpEmailSender(
    IOptions<EmailOptions> options,
    ILogger<SmtpEmailSender> logger) : IEmailSender
{
    public async Task SendAsync(EmailMessage message, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(message);

        var settings = options.Value;
        if (string.IsNullOrWhiteSpace(settings.Host))
        {
            LogSkippedBecauseHostNotConfigured(logger);
            return;
        }

        var fromAddress = SanitizeHeader(settings.FromAddress ?? settings.UserName ?? string.Empty);
        if (string.IsNullOrWhiteSpace(fromAddress))
        {
            throw new InvalidOperationException("Email:FromAddress is not configured.");
        }

        using var mimeMessage = new MimeMessage();
        mimeMessage.From.Add(new MailboxAddress(SanitizeHeader(settings.FromName ?? string.Empty), fromAddress));
        mimeMessage.To.Add(MailboxAddress.Parse(SanitizeHeader(message.To)));
        mimeMessage.Subject = SanitizeHeader(message.Subject);
        mimeMessage.Body = new BodyBuilder
        {
            TextBody = message.TextBody,
            HtmlBody = message.HtmlBody,
        }.ToMessageBody();

        var socketOptions = settings.UseSsl
            ? SecureSocketOptions.SslOnConnect
            : settings.StartTls
                ? SecureSocketOptions.StartTls
                : SecureSocketOptions.None;

        using var client = new SmtpClient();
        await client.ConnectAsync(settings.Host.Trim(), settings.Port, socketOptions, cancellationToken);
        if (!string.IsNullOrWhiteSpace(settings.UserName))
        {
            await client.AuthenticateAsync(settings.UserName, settings.Password ?? string.Empty, cancellationToken);
        }

        await client.SendAsync(new SendRequest(mimeMessage), cancellationToken);
        await client.DisconnectAsync(quit: true, cancellationToken);
    }

    internal static string SanitizeHeader(string value) =>
        value.Replace('\r', ' ').Replace('\n', ' ').Trim();

    [LoggerMessage(LogLevel.Information, "Email not sent because Email:Host is not configured.")]
    private static partial void LogSkippedBecauseHostNotConfigured(ILogger logger);
}
