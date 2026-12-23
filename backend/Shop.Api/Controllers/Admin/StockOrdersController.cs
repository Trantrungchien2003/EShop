using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Stock;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/stock/orders")]
[StaffOnly(RoleNames.Sales, RoleNames.Warehouse)]
public class StockOrdersController(SerialAssignmentService serials) : ControllerBase
{
    [HttpGet]
    public Task<StockOrderListDto> GetPendingAsync([FromQuery] StockPageQuery query, CancellationToken cancellationToken) =>
        serials.GetPendingAsync(query, cancellationToken);

    [HttpPut("{orderId:int}/items/{itemId:int}/serials")]
    public async Task<ActionResult<SerialAssignmentDto>> AssignAsync(
        int orderId, int itemId, AssignSerialsRequest request, CancellationToken cancellationToken) =>
        await serials.AssignAsync(orderId, itemId, request, User.GetUserId(), cancellationToken) is { } result
            ? result
            : NotFound();
}
