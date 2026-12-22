namespace Shop.Infrastructure.Notifications;

/// <summary>SMTP settings bound from the <c>Email</c> configuration section.</summary>
public sealed class EmailOptions
{
    public const string SectionName = "Email";

    public string? Host { get; set; }

    public int Port { get; set; } = 587;

    public string? UserName { get; set; }

    public string? Password { get; set; }

    public string? FromAddress { get; set; }

    public string? FromName { get; set; }

    public bool UseSsl { get; set; }

    public bool StartTls { get; set; } = true;
}
