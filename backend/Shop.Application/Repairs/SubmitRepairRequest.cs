using Shop.Domain.Common;

namespace Shop.Application.Repairs;

public sealed record SubmitRepairRequest(
    Guid RequestId,
    Language? Language,
    string? SerialNumber,
    string? ProductText,
    string? Problem,
    string? CustomerName,
    string? Phone,
    string? Email,
    bool HasConsented,
    Guid? ChatSessionId = null,
    string? Website = null);
