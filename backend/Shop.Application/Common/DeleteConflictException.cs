namespace Shop.Application.Common;

public sealed class DeleteConflictException(string reason, Exception? inner = null) : Exception(reason, inner)
{
    public string Reason { get; } = reason;
}
