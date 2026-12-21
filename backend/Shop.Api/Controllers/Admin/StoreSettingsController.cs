using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Stores;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

[ApiController]
[Route("api/admin/store")]
[StaffOnly(RoleNames.Administrator)]
public class StoreSettingsController(StoreSettingsService storeSettings) : ControllerBase
{
    [HttpGet]
    public Task<StoreSettingsDto> GetAsync(CancellationToken cancellationToken) =>
        storeSettings.GetAsync(cancellationToken);

    [HttpPut]
    public async Task<IActionResult> UpdateAsync(
        [FromBody] StoreSettingsDto request, CancellationToken cancellationToken)
    {
        await storeSettings.UpdateAsync(request, cancellationToken);
        return NoContent();
    }
}
