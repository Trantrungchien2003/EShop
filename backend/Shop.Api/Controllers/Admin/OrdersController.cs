using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Common;
using Shop.Application.Orders;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/orders")]
[StaffOnly(RoleNames.Sales)]
public class OrdersController(AdminOrderService orders) : ControllerBase
{
    [HttpGet]
    public Task<PagedResult<AdminOrderSummaryDto>> SearchAsync(
        [FromQuery] AdminOrderQuery query, CancellationToken cancellationToken) =>
        orders.SearchAsync(query, cancellationToken);

    [HttpGet("counts")]
    public Task<OrderCountsDto> GetCountsAsync(CancellationToken cancellationToken) =>
        orders.GetCountsAsync(cancellationToken);

    [HttpGet("{id:int}")]
    public async Task<ActionResult<AdminOrderDetailDto>> GetAsync(
        int id, CancellationToken cancellationToken) =>
        await orders.GetDetailAsync(id, cancellationToken) is { } order ? order : NotFound();

    [HttpPost("{id:int}/status")]
    public async Task<IActionResult> ChangeStatusAsync(
        int id, [FromBody] ChangeOrderStatusRequest request, CancellationToken cancellationToken) =>
        await orders.ChangeStatusAsync(id, request, User.GetUserId(), cancellationToken)
            ? NoContent()
            : NotFound();

    [HttpPut("{id:int}/shipping-fee")]
    public async Task<IActionResult> UpdateShippingFeeAsync(
        int id, [FromBody] UpdateShippingFeeRequest request, CancellationToken cancellationToken) =>
        await orders.UpdateShippingFeeAsync(id, request, User.GetUserId(), cancellationToken)
            ? NoContent()
            : NotFound();

    [HttpPut("{id:int}/payment")]
    public async Task<IActionResult> UpdatePaymentAsync(
        int id, [FromBody] UpdateOrderPaymentRequest request, CancellationToken cancellationToken) =>
        await orders.UpdatePaymentAsync(id, request, User.GetUserId(), cancellationToken)
            ? NoContent()
            : NotFound();

    [HttpPost("{id:int}/notes")]
    public async Task<IActionResult> AddNoteAsync(
        int id, [FromBody] AddOrderNoteRequest request, CancellationToken cancellationToken) =>
        await orders.AddNoteAsync(id, request, User.GetUserId(), cancellationToken)
            ? NoContent()
            : NotFound();
}
