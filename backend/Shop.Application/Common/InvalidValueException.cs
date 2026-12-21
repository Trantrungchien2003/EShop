namespace Shop.Application.Common;

/// <summary>A request breaks a rule that attributes cannot check. The API answers 400.</summary>
public class InvalidValueException : Exception
{
    public InvalidValueException()
        : this(new Dictionary<string, string[]>())
    {
    }

    public InvalidValueException(string message)
        : base(message)
    {
    }

    public InvalidValueException(string message, Exception innerException)
        : base(message, innerException)
    {
    }

    /// <param name="errors">The messages by request field in JSON form, for example <c>priceVnd</c>.</param>
    public InvalidValueException(IReadOnlyDictionary<string, string[]> errors)
        : base("One or more values are not valid.")
    {
        Errors = errors;
    }

    public IReadOnlyDictionary<string, string[]> Errors { get; } = new Dictionary<string, string[]>();
}
