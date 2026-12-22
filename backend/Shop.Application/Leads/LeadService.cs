using Shop.Application.Common;
using Shop.Application.Notifications;
using Shop.Application.Users;
using Shop.Domain.Common;
using Shop.Domain.Leads;

namespace Shop.Application.Leads;

/// <summary>Accepts customer quote and consultation requests and lets staff manage them.</summary>
public class LeadService(
    ILeadRepository leads,
    IUserLookupRepository users,
    INotificationScheduler notifications,
    INotificationLogger notificationLogger,
    TimeProvider timeProvider)
{
    public const int MaxNameLength = 100;

    public const int MaxMessageLength = 2000;

    public const int MaxStaffNoteLength = 2000;

    public const int MaxQuantity = 9999;

    public async Task SubmitAsync(SubmitLeadRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        // Honeypot trap: bots that fill the hidden website field get 204 and nothing is saved.
        if (!string.IsNullOrWhiteSpace(request.Website))
        {
            return;
        }

        if (request.RequestId != Guid.Empty
            && await leads.ExistsByRequestIdAsync(request.RequestId, cancellationToken))
        {
            return;
        }

        var validated = await ValidateSubmitAsync(request, cancellationToken);
        var chatSessionId = validated.Source == LeadSource.Chat
            && request.ChatSessionId is { } sessionId
            && await leads.IsChatHandoffAsync(sessionId, cancellationToken)
                ? sessionId
                : (Guid?)null;
        var now = timeProvider.GetUtcNow();
        var lead = new Lead
        {
            RequestId = request.RequestId,
            Language = validated.Language,
            Source = validated.Source,
            ChatSessionId = chatSessionId,
            Name = validated.Name,
            Phone = validated.Phone,
            Email = validated.Email,
            CountryCode = validated.CountryCode,
            ProductId = validated.ProductId,
            Quantity = validated.Quantity,
            Message = validated.Message,
            ConsentAt = now,
            CreatedAt = now,
        };

        if (await leads.TryAddAsync(lead, cancellationToken))
        {
            try
            {
                notifications.LeadReceived(lead.Id);
            }
            catch (Exception exception)
            {
                notificationLogger.QueueFailed("LeadReceived", lead.Id, exception);
            }
        }
    }

    public Task<PagedResult<AdminLeadSummaryDto>> SearchAsync(
        AdminLeadQuery query, CancellationToken cancellationToken) =>
        leads.SearchAsync(query, cancellationToken);

    public Task<LeadCountsDto> GetCountsAsync(CancellationToken cancellationToken) =>
        leads.GetCountsAsync(cancellationToken);

    public Task<AdminLeadDetailDto?> GetDetailAsync(int id, CancellationToken cancellationToken) =>
        leads.GetDetailAsync(id, cancellationToken);

    public Task<IReadOnlyList<StaffUserDto>> GetAssigneesAsync(CancellationToken cancellationToken) =>
        users.GetLeadAssigneesAsync(cancellationToken);

    /// <returns>False when the lead does not exist.</returns>
    public async Task<bool> UpdateAsync(int id, UpdateLeadRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        Dictionary<string, string[]> errors = [];
        if (request.Version is null || request.Version.Length == 0)
        {
            errors["version"] = ["The version is required."];
        }

        if (request.Status is not { } requestedStatus || !Enum.IsDefined(requestedStatus))
        {
            errors["status"] = ["A valid status is required."];
            requestedStatus = LeadStatus.New;
        }

        var staffNote = TrimToNull(request.StaffNote);
        if (staffNote is not null && staffNote.Length > MaxStaffNoteLength)
        {
            errors["staffNote"] = [$"Staff note must be at most {MaxStaffNoteLength} characters."];
        }

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        var lead = await leads.FindForUpdateAsync(id, cancellationToken);
        if (lead is null)
        {
            return false;
        }

        if (!lead.Version.SequenceEqual(request.Version!))
        {
            throw new OutdatedVersionException("The lead was changed after it was opened.");
        }

        if (lead.Status == LeadStatus.Converted)
        {
            if (requestedStatus != LeadStatus.Converted)
            {
                errors["status"] = ["A converted lead cannot change its status."];
            }
        }
        else if (requestedStatus == LeadStatus.Converted)
        {
            errors["status"] = ["A lead becomes converted only when an order is created from it."];
        }

        if (request.AssignedToId is { } assigneeId
            && !await users.IsValidLeadAssigneeAsync(assigneeId, cancellationToken))
        {
            errors["assignedToId"] = ["Select an active Sales or Administrator account."];
        }

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        lead.Status = requestedStatus;
        lead.AssignedToId = request.AssignedToId;
        lead.StaffNote = staffNote;

        leads.RequireVersion(lead, request.Version!);
        await leads.SaveChangesAsync(cancellationToken);
        return true;
    }

    private async Task<ValidatedLead> ValidateSubmitAsync(
        SubmitLeadRequest request, CancellationToken cancellationToken)
    {
        Dictionary<string, string[]> errors = [];

        if (request.RequestId == Guid.Empty)
        {
            errors["requestId"] = ["A request id is required."];
        }

        if (request.Language is not { } language || !Enum.IsDefined(language))
        {
            errors["language"] = ["A valid language is required."];
            language = Language.Vi;
        }

        if (request.Source is not { } source || !Enum.IsDefined(source))
        {
            errors["source"] = ["A valid source is required."];
            source = LeadSource.QuoteForm;
        }

        var name = TrimToNull(request.Name);
        if (name is null)
        {
            errors["name"] = ["Name is required."];
        }
        else if (name.Length > MaxNameLength)
        {
            errors["name"] = [$"Name must be at most {MaxNameLength} characters."];
        }

        var rawPhone = TrimToNull(request.Phone);
        var email = TrimToNull(request.Email);
        string? normalizedPhone = null;

        if (rawPhone is null && email is null)
        {
            errors["phone"] = ["contactRequired"];
        }
        else
        {
            if (rawPhone is not null)
            {
                normalizedPhone = PhoneNumber.Normalize(rawPhone);
                if (normalizedPhone is null)
                {
                    errors["phone"] = ["Enter a valid phone number."];
                }
            }

            if (email is not null && !EmailValidation.IsValid(email))
            {
                errors["email"] = ["Enter a valid email address."];
            }
        }

        var countryCode = CountryCode.Normalize(request.CountryCode);
        if (countryCode is null)
        {
            errors["countryCode"] = ["Enter a two-letter country code."];
        }

        if (request.Quantity is { } quantity && quantity is < 1 or > MaxQuantity)
        {
            errors["quantity"] = [$"Quantity must be between 1 and {MaxQuantity}."];
        }

        var message = (request.Message ?? string.Empty).Trim();
        if (message.Length > MaxMessageLength)
        {
            errors["message"] = [$"Message must be at most {MaxMessageLength} characters."];
        }

        if (!request.HasConsented)
        {
            errors["hasConsented"] = ["Consent is required."];
        }

        if (request.ProductId is { } productId
            && !await leads.IsProductVisibleAsync(productId, cancellationToken))
        {
            errors["productId"] = ["The selected product is not available."];
        }

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        return new(
            language,
            source,
            name!,
            normalizedPhone,
            email,
            countryCode!,
            request.ProductId,
            request.Quantity,
            message);
    }

    private static string? TrimToNull(string? value) =>
        string.IsNullOrWhiteSpace(value) ? null : value.Trim();

    private sealed record ValidatedLead(
        Language Language,
        LeadSource Source,
        string Name,
        string? Phone,
        string? Email,
        string CountryCode,
        int? ProductId,
        int? Quantity,
        string Message);
}
