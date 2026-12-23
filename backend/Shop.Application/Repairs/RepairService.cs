using Shop.Application.Common;
using Shop.Application.Notifications;
using Shop.Domain.Common;
using Shop.Domain.Repairs;
using Shop.Domain.Stock;

namespace Shop.Application.Repairs;

public class RepairService(
    IRepairRepository repairs,
    INotificationScheduler notifications,
    INotificationLogger notificationLogger,
    TimeProvider timeProvider)
{
    public async Task<SubmittedRepairDto?> SubmitAsync(SubmitRepairRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);
        if (!string.IsNullOrWhiteSpace(request.Website))
        {
            return null;
        }

        if (request.RequestId != Guid.Empty && await repairs.FindCodeAsync(request.RequestId, cancellationToken) is { } code)
        {
            return new(code);
        }

        var serialNumber = Serial.Normalize(request.SerialNumber);
        var productText = TrimToNull(request.ProductText);
        var phone = PhoneNumber.Normalize(request.Phone);
        var email = TrimToNull(request.Email);
        var name = TrimToNull(request.CustomerName);
        var problem = TrimToNull(request.Problem);

        Dictionary<string, string[]> errors = [];
        if (request.RequestId == Guid.Empty)
        {
            errors["requestId"] = ["A request id is required."];
        }

        if (request.Language is not { } language || !Enum.IsDefined(language))
        {
            errors["language"] = ["A valid language is required."];
        }

        if (serialNumber is null && (!string.IsNullOrWhiteSpace(request.SerialNumber) || productText is null))
        {
            errors["serialNumber"] = ["Enter a valid serial number or describe the product instead."];
        }

        if (productText is { Length: > 200 })
        {
            errors["productText"] = ["Product description must be at most 200 characters."];
        }

        if (problem is null or { Length: > 2000 })
        {
            errors["problem"] = ["Describe the problem in 1 to 2000 characters."];
        }

        if (name is null or { Length: > 100 })
        {
            errors["customerName"] = ["Name must be between 1 and 100 characters."];
        }

        if (phone is null)
        {
            errors["phone"] = ["Enter a valid phone number."];
        }

        if (email is not null && !EmailValidation.IsValid(email))
        {
            errors["email"] = ["Enter a valid email address."];
        }

        if (!request.HasConsented)
        {
            errors["hasConsented"] = ["Consent is required."];
        }

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        var serial = serialNumber is null ? null : await repairs.FindSerialAsync(serialNumber, cancellationToken);
        var chatSessionId = request.ChatSessionId is { } id && await repairs.IsChatHandoffAsync(id, cancellationToken)
            ? request.ChatSessionId : null;
        var now = timeProvider.GetUtcNow();
        for (var attempt = 0; attempt < 5; attempt++)
        {
            var ticket = new RepairTicket(now)
            {
                RequestId = request.RequestId,
                Language = request.Language!.Value,
                SerialNumber = serialNumber,
                SerialId = serial?.Id,
                ProductId = serial?.ProductId,
                ProductText = productText,
                Problem = problem!,
                CustomerName = name!,
                Phone = phone!,
                Email = email,
                ChatSessionId = chatSessionId,
            };

            if (await repairs.TryAddAsync(ticket, cancellationToken))
            {
                try
                {
                    notifications.RepairReceived(ticket.Id);
                }
                catch (Exception exception)
                {
                    notificationLogger.QueueFailed("RepairReceived", ticket.Id, exception);
                }

                return new(ticket.Code);
            }

            // A concurrent retry won the request id, or the random code collided.
            if (await repairs.FindCodeAsync(request.RequestId, cancellationToken) is { } concurrent)
            {
                return new(concurrent);
            }
        }

        throw new DuplicateValueException("Could not generate a unique repair code.");
    }

    public Task<RepairTrackingDto?> LookUpAsync(LookUpRepairRequest request, CancellationToken cancellationToken) =>
        !string.IsNullOrWhiteSpace(request.Code) && PhoneNumber.Normalize(request.Phone) is { } phone
            ? repairs.LookUpAsync(TrackingCode.Normalize(request.Code), phone, VietnamTime.Today(timeProvider), cancellationToken)
            : Task.FromResult<RepairTrackingDto?>(null);

    private static string? TrimToNull(string? value) => string.IsNullOrWhiteSpace(value) ? null : value.Trim();
}
