using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Stock;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/stock")]
[StaffOnly(RoleNames.Warehouse)]
public class StockController(StockService stock) : ControllerBase
{
    [HttpGet]
    public Task<StockListDto> SearchAsync([FromQuery] StockQuery query, CancellationToken cancellationToken) =>
        stock.SearchAsync(query, cancellationToken);

    [HttpGet("{productId:int}/movements")]
    public async Task<ActionResult<StockHistoryDto>> GetHistoryAsync(
        int productId, [FromQuery] StockPageQuery query, CancellationToken cancellationToken) =>
        await stock.GetHistoryAsync(productId, query, cancellationToken) is { } history ? history : NotFound();

    [HttpPut("{productId:int}/low-stock-level")]
    public async Task<IActionResult> SetLowStockLevelAsync(
        int productId, SetLowStockLevelRequest request, CancellationToken cancellationToken) =>
        await stock.SetLowStockLevelAsync(productId, request.LowStockLevel, cancellationToken)
            ? Ok(new { productId, request.LowStockLevel })
            : NotFound();

    [HttpPost("receipts")]
    public async Task<IActionResult> ReceiveAsync(ReceiveStockRequest request, CancellationToken cancellationToken) =>
        ToResponse(await stock.ReceiveAsync(request, User.GetUserId(), cancellationToken));

    [HttpPost("removals")]
    public async Task<IActionResult> RemoveAsync(RemoveStockRequest request, CancellationToken cancellationToken) =>
        ToResponse(await stock.RemoveAsync(request, User.GetUserId(), cancellationToken));

    private IActionResult ToResponse(StockChangeResult? result) => result switch
    {
        null => NotFound(),
        { NotEnoughStock: true } => Conflict(new { reason = "notEnoughStock", result.Stock }),
        _ => Ok(new { result.ProductId, result.Stock }),
    };
}
