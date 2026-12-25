using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.Mvc.ModelBinding;
using Microsoft.AspNetCore.RateLimiting;
using Shop.Api.Authorization;
using Shop.Application.Customers;
using Shop.Application.Orders;
using Shop.Application.Users;
using Shop.Domain.Common;

namespace Shop.Api.Controllers;

/// <summary>Customer accounts. Staff accounts cannot sign in here, and customer accounts cannot sign in to admin.</summary>
[ApiController]
[Route("api/account")]
public class AccountController(ICustomerAccountService customers, OrderService orders, IResellerService resellers) : ControllerBase
{
    public const string RegisterRateLimit = "Register";

    public const string PasswordResetRateLimit = "PasswordReset";

    public const string EmailConfirmationRateLimit = "EmailConfirmation";

    [HttpPost("confirm-email")]
    [AllowAnonymous]
    [EnableRateLimiting(EmailConfirmationRateLimit)]
    public async Task<IActionResult> ConfirmEmailAsync(ConfirmEmailRequest request)
    {
        await customers.ConfirmEmailAsync(request);
        return NoContent();
    }

    [HttpPost("confirm-email/resend")]
    [CustomerOnly]
    [EnableRateLimiting(EmailConfirmationRateLimit)]
    public async Task<IActionResult> ResendEmailConfirmationAsync(ResendEmailConfirmationRequest request) =>
        await customers.ResendEmailConfirmationAsync(request) ? NoContent() : Unauthorized();

    [HttpPost("register")]
    [AllowAnonymous]
    [EnableRateLimiting(RegisterRateLimit)]
    public async Task<ActionResult<CustomerDto>> RegisterAsync(RegisterCustomerRequest request) =>
        StatusCode(StatusCodes.Status201Created, await customers.RegisterAsync(request));

    [HttpPost("sign-in")]
    [AllowAnonymous]
    [EnableRateLimiting(AuthController.SignInRateLimit)]
    public async Task<ActionResult<CustomerDto>> SignInAsync(CustomerSignInRequest request)
    {
        var customer = await customers.SignInAsync(request);
        return customer is null
            ? Problem(
                statusCode: StatusCodes.Status401Unauthorized,
                title: "The email or password is wrong, or the account is temporarily locked.")
            : customer;
    }

    [HttpPost("sign-out")]
    [AllowAnonymous]
    public async Task<IActionResult> SignOutAsync()
    {
        await customers.SignOutAsync();
        return NoContent();
    }

    /// <summary>Answers 204 rather than 401 when nobody is signed in, because browsing as a guest is no error.</summary>
    [HttpGet("me")]
    [AllowAnonymous]
    public async Task<ActionResult<CustomerDto>> GetCurrentAsync() =>
        await customers.GetCurrentAsync() is { } customer ? customer : NoContent();

    [CustomerOnly]
    [HttpGet("reseller-prices")]
    public Task<ResellerPricesDto> GetResellerPricesAsync(string ids, [BindRequired] CurrencyCode currency, CancellationToken cancellationToken)
    {
        Response.Headers.CacheControl = "no-store, private";
        return resellers.GetPricesAsync(ids, currency, cancellationToken);
    }

    [HttpPut("profile")]
    [CustomerOnly]
    public async Task<ActionResult<CustomerDto>> UpdateProfileAsync(UpdateCustomerProfileRequest request) =>
        await customers.UpdateProfileAsync(request) is { } customer ? customer : Unauthorized();

    [HttpPut("password")]
    [CustomerOnly]
    [EnableRateLimiting(AuthController.ChangePasswordRateLimit)]
    public async Task<IActionResult> ChangePasswordAsync(ChangePasswordRequest request) =>
        await customers.ChangePasswordAsync(request) ? NoContent() : Unauthorized();

    /// <summary>Always answers 204, so it never says whether the email has an account.</summary>
    [HttpPost("forgot-password")]
    [AllowAnonymous]
    [EnableRateLimiting(PasswordResetRateLimit)]
    public async Task<IActionResult> ForgotPasswordAsync(ForgotPasswordRequest request)
    {
        await customers.RequestPasswordResetAsync(request);
        return NoContent();
    }

    [HttpPost("reset-password")]
    [AllowAnonymous]
    [EnableRateLimiting(PasswordResetRateLimit)]
    public async Task<IActionResult> ResetPasswordAsync(ResetPasswordRequest request)
    {
        await customers.ResetPasswordAsync(request);
        return NoContent();
    }

    /// <summary>A POST with the password rather than a DELETE, because proxies may drop the body of a DELETE.</summary>
    [HttpPost("delete")]
    [CustomerOnly]
    [EnableRateLimiting(AuthController.ChangePasswordRateLimit)]
    public async Task<IActionResult> DeleteAsync(DeleteCustomerAccountRequest request) =>
        await customers.DeleteAsync(request) ? NoContent() : Unauthorized();

    [HttpGet("orders")]
    [CustomerOnly]
    public async Task<ActionResult<IReadOnlyList<CustomerOrderSummaryDto>>> ListOrdersAsync(
        CancellationToken cancellationToken) =>
        await customers.GetCurrentIdAsync() is { } customerId
            ? Ok(await orders.ListCustomerOrdersAsync(customerId, cancellationToken))
            : Unauthorized();

    /// <summary>Answers 404 for an order of someone else, as for one that does not exist.</summary>
    [HttpGet("orders/{code}")]
    [CustomerOnly]
    public async Task<ActionResult<OrderTrackingDto>> GetOrderAsync(string code, CancellationToken cancellationToken)
    {
        if (await customers.GetCurrentIdAsync() is not { } customerId)
        {
            return Unauthorized();
        }

        return await orders.GetCustomerOrderAsync(customerId, code, cancellationToken) is { } order
            ? order
            : NotFound();
    }
}
