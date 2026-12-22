using Microsoft.AspNetCore.Mvc;
using Shop.Api.Authorization;
using Shop.Application.Chats;
using Shop.Application.Common;
using Shop.Application.Users;

namespace Shop.Api.Controllers.Admin;

/// <summary>Conversations with the AI assistant, for sales staff to read and follow up.</summary>
[ApiController]
[Route("api/admin/chats")]
[StaffOnly(RoleNames.Sales)]
public class ChatsController(ChatService chats) : ControllerBase
{
    [HttpGet]
    public Task<PagedResult<AdminChatSummaryDto>> SearchAsync(
        [FromQuery] AdminChatQuery query, CancellationToken cancellationToken) =>
        chats.SearchAsync(query, cancellationToken);

    [HttpGet("{id:guid}")]
    public async Task<ActionResult<AdminChatDetailDto>> GetAsync(Guid id, CancellationToken cancellationToken) =>
        await chats.GetDetailAsync(id, cancellationToken) is { } chat ? chat : NotFound();
}
