using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Shop.Application.Customers;
using Shop.Application.Payments;

namespace Shop.Api.Controllers;

/// <summary>Online payment through VNPay.</summary>
[ApiController]
[Route("api/payments/vnpay")]
[AllowAnonymous]
public class PaymentsController(PaymentService payments, ICustomerAccountService customers) : ControllerBase
{
    public const string PaymentRateLimit = "Payment";

    /// <summary>Whether checkout offers VNPay.</summary>
    [HttpGet("status")]
    public VnPayStatusDto GetStatus() => new(payments.IsVnPayEnabled);

    /// <summary>Creates a VNPay link for the amount due of a confirmed order.</summary>
    [HttpPost]
    [EnableRateLimiting(PaymentRateLimit)]
    public async Task<ActionResult<VnPayPaymentDto>> CreateAsync(
        [FromBody] CreateVnPayPaymentRequest request, CancellationToken cancellationToken)
    {
        var customerId = await customers.GetCurrentIdAsync();
        var payment = await payments.CreateVnPayPaymentAsync(request, customerId, GetIpAddress(), cancellationToken);
        return payment is null ? NotFound() : payment;
    }

    /// <summary>
    /// The page VNPay sends the customer back to posts its query string here. It changes data, so it is a POST,
    /// unlike the IPN, which VNPay itself calls with a signed GET.
    /// </summary>
    [HttpPost("return")]
    [EnableRateLimiting(PaymentRateLimit)]
    public Task<VnPayReturnDto> ReturnAsync(
        [FromBody] VnPayReturnRequest request, CancellationToken cancellationToken) =>
        payments.HandleVnPayReturnAsync(request, cancellationToken);

    /// <summary>VNPay's server calls this address (set in the VNPay merchant portal) with the result of each payment.</summary>
    [HttpGet("ipn")]
    public Task<VnPayIpnResult> IpnAsync(CancellationToken cancellationToken) =>
        payments.HandleVnPayIpnAsync(
            Request.Query.Select(pair => KeyValuePair.Create(pair.Key, pair.Value.ToString())),
            cancellationToken);

    private string GetIpAddress()
    {
        var address = HttpContext.Connection.RemoteIpAddress;
        if (address is null)
        {
            return "127.0.0.1";
        }

        return address.IsIPv4MappedToIPv6 ? address.MapToIPv4().ToString() : address.ToString();
    }
}
