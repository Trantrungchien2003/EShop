using Microsoft.AspNetCore.Authorization;
using Microsoft.AspNetCore.Mvc;
using Shop.Application.Stores;

namespace Shop.Api.Controllers;

[ApiController]
[Route("api/store")]
[AllowAnonymous]
public class StoreController(StoreSettingsService storeSettings) : ControllerBase
{
    [HttpGet]
    public Task<StoreContactDto> GetContactAsync(CancellationToken cancellationToken) =>
        storeSettings.GetContactAsync(cancellationToken);
}
