using Shop.Domain.Common;

namespace Shop.Domain.Customers;

public class CustomerNote
{
    private CustomerNote() { }

    public CustomerNote(string? phone, string? email, string text, DateOnly? followUpOn, int createdByUserId, DateTimeOffset now)
    {
        Phone = PhoneNumber.Normalize(phone);
        Email = email?.Trim().ToLowerInvariant();
        if ((phone == null) == (email == null) || (Phone == null && string.IsNullOrWhiteSpace(Email)))
            throw new ArgumentException("Supply one contact.");
        CreatedByUserId = createdByUserId;
        CreatedAt = now;
        Update(text, followUpOn, false, now);
    }

    public int Id { get; private set; }
    public string? Phone { get; private set; }
    public string? Email { get; private set; }
    public string Text { get; private set; } = string.Empty;
    public DateOnly? FollowUpOn { get; private set; }
    public DateTimeOffset? FollowUpDoneAt { get; private set; }
    public int CreatedByUserId { get; private set; }
    public DateTimeOffset CreatedAt { get; private set; }
    public DateTimeOffset UpdatedAt { get; private set; }
    public byte[] Version { get; private set; } = [];

    public void Update(string text, DateOnly? followUpOn, bool done, DateTimeOffset now)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(text);
        if (text.Trim().Length > 2000) throw new ArgumentException("Note too long.", nameof(text));
        if (done && followUpOn is null) throw new ArgumentException("A date is required.", nameof(followUpOn));
        Text = text.Trim();
        FollowUpDoneAt = done && FollowUpOn == followUpOn ? FollowUpDoneAt ?? now : null;
        FollowUpOn = followUpOn;
        UpdatedAt = now;
    }
}
