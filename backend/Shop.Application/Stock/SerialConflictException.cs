namespace Shop.Application.Stock;

public sealed class SerialConflictException(string reason, IReadOnlyList<string> serialNumbers) : Exception(reason)
{
    public string Reason { get; } = reason;

    public IReadOnlyList<string> SerialNumbers { get; } = serialNumbers;
}
