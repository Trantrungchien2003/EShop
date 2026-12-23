using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Common;
using Shop.Application.Customers;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/customers")]
[StaffOnly(RoleNames.Sales)]
public class CustomersController(CustomerService service) : ControllerBase
{
    [HttpGet]
    public Task<PagedResult<CustomerContactDto>> SearchAsync(string? search, CancellationToken ct, [Range(1, 100_000)] int page = 1, [Range(1, 50)] int pageSize = 20) =>
        service.SearchAsync(search, page, pageSize, ct);

    [HttpGet("profile")]
    public async Task<ActionResult<CustomerProfileDto>> ProfileAsync(string? phone, string? email, CancellationToken ct) =>
        await service.ProfileAsync(phone, email, ct) is { } profile ? profile : NotFound();

    [HttpGet("follow-ups")]
    public Task<IReadOnlyList<CustomerFollowUpDto>> FollowUpsAsync(CancellationToken ct, string due = "today") =>
        service.FollowUpsAsync(due, ct);

    [HttpPost("notes")]
    public async Task<ActionResult<CustomerNoteDto>> CreateAsync(CreateCustomerNoteRequest request, CancellationToken ct) =>
        StatusCode(StatusCodes.Status201Created, await service.CreateAsync(request, User.GetUserId(), ct));

    [HttpPut("notes/{id:int}")]
    public async Task<ActionResult<CustomerNoteDto>> UpdateAsync(int id, UpdateCustomerNoteRequest request, CancellationToken ct) =>
        await service.UpdateAsync(id, request, ct) is { } note ? note : NotFound();

    [HttpDelete("notes/{id:int}")]
    public async Task<IActionResult> DeleteAsync(int id, CancellationToken ct) =>
        await service.DeleteAsync(id, ct) ? NoContent() : NotFound();
}
