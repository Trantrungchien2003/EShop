using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shop.Application.Banners;
using Shop.Domain.Common;

namespace Shop.Api.Controllers;

[ApiController]
[AllowAnonymous]
[Route("api/banners")]
public class BannersController(BannerService banners) : ControllerBase
{
    [HttpGet]
    public Task<IReadOnlyList<PublicBanner>> GetAsync(CancellationToken cancellationToken, Language language = Language.Vi) =>
        banners.RunningAsync(language, cancellationToken);
}
