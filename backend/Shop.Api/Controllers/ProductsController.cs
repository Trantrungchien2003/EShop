using System.ComponentModel.DataAnnotations;
using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Application.Reviews;
using Shop.Domain.Common;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/products")]
[AllowAnonymous]
public class ProductsController(ICatalogRepository catalog) : ControllerBase
{
    [HttpGet]
    public Task<PagedResult<ProductCardDto>> SearchAsync(
        [FromQuery] CatalogQuery query, CancellationToken cancellationToken) =>
        catalog.SearchAsync(query, cancellationToken);

    [HttpGet("{id:int}/reviews")]
    public async Task<ActionResult<PagedResult<ReviewDto>>> ReviewsAsync(
        int id, [FromServices] IReviewRepository reviews,
        [FromQuery, Range(1, 100_000)] int page = 1,
        [FromQuery, Range(1, 20)] int pageSize = 5, CancellationToken ct = default) =>
        await reviews.ListAsync(id, page, pageSize, ct) is { } result ? result : NotFound();

    [HttpGet("filters")]
    public Task<CatalogFiltersDto> GetFiltersAsync(
        [FromQuery] CatalogFiltersQuery query, CancellationToken cancellationToken) =>
        catalog.GetFiltersAsync(query, cancellationToken);

    [HttpGet("best-sellers")]
    public Task<IReadOnlyList<ProductCardDto>> GetBestSellersAsync(
        [FromQuery, EnumDataType(typeof(Language))] Language language = Language.Vi,
        [FromQuery, Range(1, 12)] int count = 8,
        CancellationToken cancellationToken = default) =>
        catalog.GetBestSellersAsync(language, count, cancellationToken);

    [HttpGet("compare")]
    public Task<IReadOnlyList<ProductCompareDto>> CompareAsync(
        [FromQuery] ProductCompareQuery query, CancellationToken cancellationToken) =>
        catalog.GetForCompareAsync(query.Id, query.Language, cancellationToken);

    [HttpGet("{slug}")]
    public async Task<ActionResult<ProductDetailDto>> GetBySlugAsync(
        string slug,
        [FromQuery, EnumDataType(typeof(Language))] Language language = Language.Vi,
        CancellationToken cancellationToken = default) =>
        await catalog.GetBySlugAsync(slug, language, cancellationToken) is { } product
            ? product
            : NotFound();

    [HttpGet("{id:int}/accessories")]
    public async Task<ActionResult<IReadOnlyList<ProductCardDto>>> GetAccessoriesAsync(
        int id,
        [FromQuery, EnumDataType(typeof(Language))] Language language = Language.Vi,
        CancellationToken cancellationToken = default) =>
        await catalog.GetAccessoriesAsync(id, language, cancellationToken) is { } items
            ? Ok(items)
            : NotFound();
}
