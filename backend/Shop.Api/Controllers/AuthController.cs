using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Microsoft.AspNetCore.RateLimiting;
using Shop.Api.Authorization;
using Shop.Application.Users;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/auth")]
public class AuthController(IAuthService authService) : ControllerBase
{
    public const string SignInRateLimit = "SignIn";

    public const string ChangePasswordRateLimit = "ChangePassword";

    [HttpPost("sign-in")]
    [AllowAnonymous]
    [EnableRateLimiting(SignInRateLimit)]
    public async Task<ActionResult<CurrentUserDto>> SignInAsync(SignInRequest request)
    {
        var user = await authService.SignInAsync(request);
        return user is null
            ? Problem(
                statusCode: StatusCodes.Status401Unauthorized,
                title: "The email or password is wrong, or the account is temporarily locked.")
            : user;
    }

    [HttpPost("sign-out")]
    [AllowAnonymous]
    public async Task<IActionResult> SignOutAsync()
    {
        await authService.SignOutAsync();
        return NoContent();
    }

    [HttpGet("me")]
    [Authorize]
    public async Task<ActionResult<CurrentUserDto>> GetCurrentUserAsync()
    {
        var user = await authService.GetCurrentUserAsync();
        return user is null ? Unauthorized() : user;
    }

    [HttpPut("password")]
    [StaffOnly]
    [EnableRateLimiting(ChangePasswordRateLimit)]
    public async Task<IActionResult> ChangePasswordAsync(ChangePasswordRequest request) =>
        await authService.ChangePasswordAsync(request) ? NoContent() : Unauthorized();
}
