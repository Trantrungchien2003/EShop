namespace Shop.Application.Common;

/// <summary>A value that must be unique, such as a slug, is already used. The API answers 409.</summary>
public class DuplicateValueException : Exception
{
    public DuplicateValueException()
        : this([])
    {
    }

    public DuplicateValueException(string message)
        : base(message)
    {
    }

    public DuplicateValueException(string message, Exception innerException)
        : base(message, innerException)
    {
    }

    /// <param name="fields">The request fields in JSON form, for example <c>vi.slug</c>.</param>
    public DuplicateValueException(IReadOnlyCollection<string> fields)
        : base("A value that must be unique is already used.")
    {
        Fields = fields;
    }

    /// <summary>Empty when two people saved the same value at the same moment.</summary>
    public IReadOnlyCollection<string> Fields { get; } = [];
}
