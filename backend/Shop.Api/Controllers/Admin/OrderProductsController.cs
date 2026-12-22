using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Common;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/order-products")]
[StaffOnly(RoleNames.Sales)]
public class OrderProductsController(ICatalogRepository catalog) : ControllerBase
{
    [HttpGet]
    public Task<IReadOnlyList<OrderProductOptionDto>> SearchAsync(
        [FromQuery, MaxLength(100)] string? search = null,
        [FromQuery, EnumDataType(typeof(Language))] Language language = Language.Vi,
        CancellationToken cancellationToken = default) =>
        catalog.SearchOrderProductsAsync(search, language, cancellationToken);
}
