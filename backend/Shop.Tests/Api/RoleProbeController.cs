using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Users;

namespace Shop.Tests.Api;

/// <summary>Endpoints for testing the access rules. They exist only in the tests.</summary>
[ApiController]
[Route("api/admin/probe")]
public class RoleProbeController : ControllerBase
{
    [HttpGet("staff")]
    [StaffOnly]
    public IActionResult Staff() => NoContent();

    [HttpGet("sales")]
    [StaffOnly(RoleNames.Sales)]
    public IActionResult Sales() => NoContent();

    [HttpGet("warehouse")]
    [StaffOnly(RoleNames.Warehouse)]
    public IActionResult Warehouse() => NoContent();

    /// <summary>Has no rule on purpose: only administrators may use it.</summary>
    [HttpGet("forgotten")]
    public IActionResult Forgotten() => NoContent();
}
