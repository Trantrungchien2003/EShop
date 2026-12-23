namespace Shop.Domain.Reviews;

public class ProductReview
{
    public const int MaxCommentLength = 2000;
    public const int MaxNoteLength = 500;
    public const int MaxNameLength = 60;

    private ProductReview() { }

    public ProductReview(int productId, int userId, int orderId, int rating, string? comment, string? fullName, DateTimeOffset now)
    {
        ArgumentOutOfRangeException.ThrowIfLessThan(rating, 1);
        ArgumentOutOfRangeException.ThrowIfGreaterThan(rating, 5);
        comment = comment?.Trim();
        if (comment?.Length > MaxCommentLength)
        {
            throw new ArgumentException("Comment too long.", nameof(comment));
        }

        ProductId = productId;
        UserId = userId;
        OrderId = orderId;
        Rating = (byte)rating;
        Comment = string.IsNullOrEmpty(comment) ? null : comment;
        DisplayName = ShortName(fullName);
        CreatedAt = now;
    }

    public int Id { get; private set; }
    public int ProductId { get; private set; }
    public int UserId { get; private set; }
    public int OrderId { get; private set; }
    public byte Rating { get; private set; }
    public string? Comment { get; private set; }
    public string DisplayName { get; private set; } = null!;
    public DateTimeOffset CreatedAt { get; private set; }
    public bool IsHidden { get; private set; }
    public string? HiddenNote { get; private set; }
    public int? HiddenByUserId { get; private set; }
    public DateTimeOffset? HiddenAt { get; private set; }
    public byte[] Version { get; private set; } = [];

    public static string ShortName(string? fullName)
    {
        if (string.IsNullOrWhiteSpace(fullName))
        {
            return "Khách hàng";
        }

        var words = fullName.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);
        var name = words[^1];
        for (var i = words.Length - 2; i >= 0; i--)
        {
            var initial = System.Globalization.StringInfo.GetNextTextElement(words[i]);
            if (initial.Length + 2 + name.Length > MaxNameLength)
            {
                break;
            }

            name = initial + ". " + name;
        }

        return name.Length <= MaxNameLength ? name : name[..(char.IsHighSurrogate(name[MaxNameLength - 1]) ? MaxNameLength - 1 : MaxNameLength)];
    }

    public void Hide(string note, int userId, DateTimeOffset now)
    {
        ArgumentException.ThrowIfNullOrWhiteSpace(note);
        note = note.Trim();
        if (note.Length > MaxNoteLength)
        {
            throw new ArgumentException("Note too long.", nameof(note));
        }

        IsHidden = true;
        HiddenNote = note;
        HiddenByUserId = userId;
        HiddenAt = now;
    }

    public void Show()
    {
        IsHidden = false;
        HiddenNote = null;
        HiddenByUserId = null;
        HiddenAt = null;
    }
}
