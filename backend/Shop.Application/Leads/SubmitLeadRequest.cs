using Shop.Domain.Common;
using Shop.Domain.Leads;

namespace Shop.Application.Leads;

/// <summary>What a customer submits on the quote or consultation form.</summary>
/// <param name="Website">Honeypot trap field: when filled, the API answers 204 and saves nothing.</param>
/// <param name="ChatSessionId">
/// The conversation a request from the chat came from. It is kept only when that conversation handed over to
/// staff; otherwise it is ignored.
/// </param>
public sealed record SubmitLeadRequest(
    Guid RequestId,
    Language? Language,
    LeadSource? Source,
    string? Name,
    string? Phone,
    string? Email,
    string? CountryCode,
    int? ProductId,
    int? Quantity,
    string? Message,
    bool HasConsented,
    string? Website,
    Guid? ChatSessionId = null);
