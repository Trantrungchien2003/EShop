using System.Globalization;
using System.Security.Cryptography;
using Shop.Application.Common;
using Shop.Application.Orders;
using Shop.Domain.Common;
using Shop.Domain.Orders;
using Shop.Domain.Payments;

namespace Shop.Application.Payments;

/// <summary>
/// Sends customers to VNPay and records VNPay's answers. The IPN address and the return page share one handler,
/// so an order is marked paid by whichever arrives first and the other changes nothing.
/// </summary>
public class PaymentService(
    IOrderRepository orders,
    IOnlinePaymentRepository payments,
    IVnPayGateway vnPay,
    TimeProvider timeProvider)
{
    /// <summary>How long a VNPay link stays valid.</summary>
    public static readonly TimeSpan LinkLifetime = TimeSpan.FromMinutes(15);

    private const int MaxReferenceAttempts = 3;

    private const string ReferenceDigits = "0123456789";

    public bool IsVnPayEnabled => vnPay.IsEnabled;

    /// <param name="customerId">The signed-in customer, who may leave out the phone number for an order in their account.</param>
    /// <returns>Null when no such order exists for this phone number or customer.</returns>
    /// <exception cref="PaymentNotAvailableException">The order cannot be paid online now.</exception>
    public async Task<VnPayPaymentDto?> CreateVnPayPaymentAsync(
        CreateVnPayPaymentRequest request, int? customerId, string ipAddress, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        var code = OrderCode.Normalize(request.Code ?? string.Empty);
        if (code.Length == 0)
        {
            return null;
        }

        Order? order = null;
        if (!string.IsNullOrWhiteSpace(request.Phone))
        {
            var phone = PhoneNumber.Normalize(request.Phone);
            order = phone is null ? null : await orders.FindByCodeAndPhoneAsync(code, phone, cancellationToken);
        }
        else if (customerId is { } signedIn)
        {
            order = await orders.FindByCodeForCustomerAsync(code, signedIn, cancellationToken);
        }

        if (order is null)
        {
            return null;
        }

        if (!OnlinePaymentRules.CanPay(order, vnPay.IsEnabled))
        {
            throw new PaymentNotAvailableException();
        }

        var now = timeProvider.GetUtcNow();
        for (var attempt = 0; attempt < MaxReferenceAttempts; attempt++)
        {
            var payment = new OnlinePayment
            {
                OrderId = order.Id,
                Provider = PaymentProvider.VnPay,
                Reference = CreateReference(order.Code, now),
                Amount = order.AmountDue,
                CurrencyCode = CurrencyCode.Vnd,
                CreatedAt = now,
            };
            if (!await payments.TryAddAsync(payment, cancellationToken))
            {
                continue;
            }

            var url = vnPay.CreatePaymentUrl(new(
                payment.Reference,
                payment.Amount,
                $"Thanh toan don hang {order.Code}",
                request.Language ?? order.Language,
                ipAddress,
                now,
                now + LinkLifetime));
            return new(url);
        }

        throw new DuplicateValueException("Could not create a unique payment reference.");
    }

    public async Task<VnPayIpnResult> HandleVnPayIpnAsync(
        IEnumerable<KeyValuePair<string, string>> parameters, CancellationToken cancellationToken)
    {
        var (result, _, _) = await HandleVnPayCallbackAsync(parameters, cancellationToken);
        return result;
    }

    public async Task<VnPayReturnDto> HandleVnPayReturnAsync(
        VnPayReturnRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        var parameters = ParseQuery(request.Query ?? string.Empty);
        var (result, payment, callback) = await HandleVnPayCallbackAsync(parameters, cancellationToken);
        if (result == VnPayIpnResult.UnknownError)
        {
            return new(VnPayReturnStatus.Pending, null);
        }

        if (payment is null || callback is null)
        {
            return new(VnPayReturnStatus.Invalid, null);
        }

        // The answer VNPay gave this customer decides what they see, even when the IPN recorded the payment first.
        return new(
            payment.Status == OnlinePaymentStatus.Paid && callback.IsSuccessful
                ? VnPayReturnStatus.Paid
                : VnPayReturnStatus.Failed,
            payment.Order?.Code);
    }

    private async Task<(VnPayIpnResult Result, OnlinePayment? Payment, VnPayCallback? Callback)> HandleVnPayCallbackAsync(
        IEnumerable<KeyValuePair<string, string>> parameters, CancellationToken cancellationToken)
    {
        // The checks follow the order VNPay's integration guide gives for the IPN.
        var callback = vnPay.ReadCallback(parameters);
        if (callback is null)
        {
            return (VnPayIpnResult.InvalidSignature, null, null);
        }

        var payment = await payments.FindByReferenceForUpdateAsync(callback.Reference, cancellationToken);
        if (payment is null || payment.Order is null || payment.Provider != PaymentProvider.VnPay)
        {
            return (VnPayIpnResult.OrderNotFound, null, null);
        }

        if (callback.Amount != payment.Amount)
        {
            return (VnPayIpnResult.InvalidAmount, null, null);
        }

        if (payment.Status != OnlinePaymentStatus.Pending)
        {
            return (VnPayIpnResult.AlreadyConfirmed, payment, callback);
        }

        var now = timeProvider.GetUtcNow();
        if (callback.IsSuccessful)
        {
            payment.MarkPaid(payment.Order, callback.TransactionNo, callback.BankCode, callback.ResponseCode, now);
        }
        else
        {
            payment.MarkFailed(callback.ResponseCode, now);
        }

        try
        {
            await payments.SaveChangesAsync(cancellationToken);
        }
        catch (OutdatedVersionException)
        {
            // Staff or the other VNPay answer changed the order at the same moment. VNPay sends the IPN again
            // after a 99, and the return page reads the payment again when the customer reloads it.
            return (VnPayIpnResult.UnknownError, null, null);
        }

        return (VnPayIpnResult.Confirmed, payment, callback);
    }

    private static string CreateReference(string orderCode, DateTimeOffset now) =>
        string.Concat(
            orderCode,
            now.ToOffset(VietnamTime.Offset).ToString("HHmmss", CultureInfo.InvariantCulture),
            RandomNumberGenerator.GetString(ReferenceDigits, 4));

    private static List<KeyValuePair<string, string>> ParseQuery(string query)
    {
        List<KeyValuePair<string, string>> parameters = [];
        foreach (var part in query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var separator = part.IndexOf('=', StringComparison.Ordinal);
            var name = separator < 0 ? part : part[..separator];
            var value = separator < 0 ? string.Empty : part[(separator + 1)..];
            parameters.Add(new(Decode(name), Decode(value)));
        }

        return parameters;
    }

    private static string Decode(string value) => Uri.UnescapeDataString(value.Replace('+', ' '));
}
