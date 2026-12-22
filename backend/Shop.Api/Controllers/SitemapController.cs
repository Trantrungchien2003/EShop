using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shop.Application.Products;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/sitemap")]
[AllowAnonymous]
public class SitemapController(ICatalogRepository catalog) : ControllerBase
{
    [HttpGet]
    public Task<SitemapDto> GetAsync(CancellationToken cancellationToken) =>
        catalog.GetSitemapAsync(cancellationToken);
}
