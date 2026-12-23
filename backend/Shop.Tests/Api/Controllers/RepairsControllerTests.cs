using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Users;
using Shop.Domain.Common;
using Shop.Domain.Repairs;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers;

public class RepairsControllerTests(WarrantyControllerTests.WarrantyFixture api)
    : IClassFixture<WarrantyControllerTests.WarrantyFixture>
{
    private static readonly Uri _repairs = new("/api/repairs", UriKind.Relative);
    private static readonly Uri _lookup = new("/api/repairs/lookup", UriKind.Relative);

    [Fact]
    public async Task UnknownSerialIsNormalizedAndRetriesReturnOnlyTheOriginalCodeAsync()
    {
        using var guest = api.CreateHttpsClient();
        api.Notifications.Clear();
        var request = new
        {
            requestId = Guid.NewGuid(),
            language = "en",
            serialNumber = " abc-123/x ",
            productText = " Receipt printer ",
            problem = " No power ",
            customerName = " Test customer ",
            phone = " +84 912 345 678 ",
            email = " buyer@example.com ",
            hasConsented = true,
            chatSessionId = Guid.NewGuid(),
            website = "",
        };

        var code = await SubmitAsync(guest, request);
        Assert.Equal(code, await SubmitAsync(guest, request with { problem = "Retry" }));
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var ticket = await context.RepairTickets.Include(item => item.Logs)
            .SingleAsync(item => item.RequestId == request.requestId);
        Assert.Equal(ticket.Code, code);
        Assert.Equal(ticket.Id, Assert.Single(api.Notifications.RepairReceivedIds));
        Assert.Equal(Language.En, ticket.Language);
        Assert.Equal("ABC-123/X", ticket.SerialNumber);
        Assert.Null(ticket.SerialId);
        Assert.Null(ticket.ProductId);
        Assert.Null(ticket.ChatSessionId);
        Assert.Equal("Receipt printer", ticket.ProductText);
        Assert.Equal("No power", ticket.Problem);
        Assert.Equal("Test customer", ticket.CustomerName);
        Assert.Equal("0912345678", ticket.Phone);
        Assert.Equal("buyer@example.com", ticket.Email);
        Assert.Equal(ticket.CreatedAt, ticket.ConsentAt);
        Assert.Equal(ticket.CreatedAt, ticket.UpdatedAt);
        var log = Assert.Single(ticket.Logs);
        Assert.Equal(RepairStatus.Received, log.Status);
        Assert.Null(log.UserId);
        Assert.Equal(ticket.CreatedAt, log.CreatedAt);

        var tracking = await TrackAsync(guest, code.ToLowerInvariant());
        Assert.Equal(JsonValueKind.Null, tracking.GetProperty("isUnderWarranty").ValueKind);
        Assert.Equal(JsonValueKind.Null, tracking.GetProperty("productName").ValueKind);
        Assert.Equal("ABC-123/X", tracking.GetProperty("serialNumber").GetString());
        using var wrongPhone = await guest.PostAsJsonAsync(_lookup, new { code, phone = "0912345679" });
        Assert.Equal(HttpStatusCode.NotFound, wrongPhone.StatusCode);
        using var wrongCode = await guest.PostAsJsonAsync(_lookup, new { code = "UNKNOWN", phone = ticket.Phone });
        Assert.Equal(HttpStatusCode.NotFound, wrongCode.StatusCode);
    }

    [Fact]
    public async Task ProductDescriptionAloneIsEnoughAndPrivateFieldsNeverReachTrackingAsync()
    {
        using var guest = api.CreateHttpsClient();
        using var sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        var code = await SubmitAsync(guest, new
        {
            requestId = Guid.NewGuid(),
            language = "vi",
            productText = "Máy in",
            problem = "Hỏng",
            customerName = "Private",
            email = "private@example.com",
            phone = "0912345678",
            hasConsented = true,
        });
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var ticket = await context.RepairTickets.SingleAsync(item => item.Code == code);
        ticket.UpdateNote("Private staff note", api.Clock.GetUtcNow());
        await context.SaveChangesAsync();
        using var changed = await sales.PostAsJsonAsync(new Uri($"/api/admin/repairs/{ticket.Id}/status", UriKind.Relative),
            new { ticket.Version, status = "checking", note = "Private log" });
        Assert.Equal(HttpStatusCode.NoContent, changed.StatusCode);

        var result = await TrackAsync(guest, code);
        Assert.Equal(["code", "createdAt", "history", "isUnderWarranty", "productName", "productText",
            "serialNumber", "status", "updatedAt"],
            result.EnumerateObject().Select(property => property.Name).Order(StringComparer.Ordinal));
        Assert.Equal("checking", result.GetProperty("status").GetString());
        Assert.Equal("Máy in", result.GetProperty("productText").GetString());
        Assert.Equal(JsonValueKind.Null, result.GetProperty("serialNumber").ValueKind);
        Assert.Equal(JsonValueKind.Null, result.GetProperty("isUnderWarranty").ValueKind);
        var history = result.GetProperty("history").EnumerateArray().ToArray();
        Assert.Equal(["received", "checking"], history.Select(log => log.GetProperty("status").GetString()));
        Assert.All(history, log => Assert.Equal(["createdAt", "status"],
            log.EnumerateObject().Select(property => property.Name).Order(StringComparer.Ordinal)));
    }

    [Fact]
    public async Task StoredSerialLinksTheProductAndCoverageChangesAtVietnamMidnightAsync()
    {
        using var guest = api.CreateHttpsClient();
        using var warehouse = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var now = api.Clock.Now;
        await WarrantyControllerTests.CreateShippingOrderAsync(context, now);
        var serial = await context.Serials.SingleAsync(item => item.SerialNumber == "A");
        var request = new
        {
            requestId = Guid.NewGuid(),
            language = "en",
            serialNumber = " a ",
            problem = "Paper jam",
            customerName = "Private",
            phone = "0912345678",
            hasConsented = true,
        };
        var code = await SubmitAsync(guest, request);
        var ticket = await context.RepairTickets.SingleAsync(item => item.Code == code);
        Assert.Equal(serial.Id, ticket.SerialId);
        Assert.Equal(serial.ProductId, ticket.ProductId);
        var tracking = await TrackAsync(guest, code);
        Assert.Equal("Current printer", tracking.GetProperty("productName").GetString());
        Assert.Equal(JsonValueKind.Null, tracking.GetProperty("isUnderWarranty").ValueKind);

        serial.StartWarranty(12, new DateOnly(2026, 12, 23), now);
        await context.SaveChangesAsync();
        Assert.True((await TrackAsync(guest, code)).GetProperty("isUnderWarranty").GetBoolean());
        var path = new Uri($"/api/admin/repairs/{ticket.Id}", UriKind.Relative);
        var detail = await warehouse.GetFromJsonAsync<JsonElement>(path);
        Assert.Equal("PRINTER", detail.GetProperty("product").GetProperty("sku").GetString());
        Assert.Equal("Máy in mới", detail.GetProperty("product").GetProperty("name").GetString());
        var warranty = detail.GetProperty("warranty");
        Assert.Equal("2026-12-23", warranty.GetProperty("startDate").GetString());
        Assert.Equal("2027-12-22", warranty.GetProperty("endDate").GetString());
        Assert.True(warranty.GetProperty("isCovered").GetBoolean());

        try
        {
            api.Clock.Now = now.AddYears(1);
            Assert.False((await TrackAsync(guest, code)).GetProperty("isUnderWarranty").GetBoolean());
            // The staff cookie lasts 8 hours, so a year later staff sign in again.
            using var later = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
            var page = await later.GetFromJsonAsync<JsonElement>(
                new Uri($"/api/admin/repairs?search={code}", UriKind.Relative));
            Assert.False(page.GetProperty("items")[0].GetProperty("isUnderWarranty").GetBoolean());
        }
        finally
        {
            api.Clock.Now = now;
        }
    }

    [Fact]
    public async Task BotAndInvalidRequestsSaveNothingAsync()
    {
        using var guest = api.CreateHttpsClient();
        api.Notifications.Clear();
        var requestId = Guid.NewGuid();
        using var bot = await guest.PostAsJsonAsync(_repairs, new { requestId, website = "spam" });
        Assert.Equal(HttpStatusCode.NoContent, bot.StatusCode);

        using var invalid = await guest.PostAsJsonAsync(_repairs, new
        {
            requestId,
            phone = "123",
            customerName = " ",
            problem = "",
            email = "bad",
            hasConsented = false,
        });
        await AssertErrorsAsync(invalid, "language", "customerName", "problem", "phone", "email", "hasConsented", "serialNumber");
        using var tooLong = await guest.PostAsJsonAsync(_repairs, new
        {
            requestId = Guid.Empty,
            language = "vi",
            serialNumber = "A!",
            productText = new string('x', 201),
            phone = "0912345678",
            customerName = new string('x', 101),
            problem = new string('x', 2001),
            hasConsented = true,
        });
        await AssertErrorsAsync(tooLong, "requestId", "serialNumber", "productText", "problem", "customerName");
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        Assert.False(await context.RepairTickets.AnyAsync(item => item.RequestId == requestId));
        Assert.Empty(api.Notifications.RepairReceivedIds);
    }

    private static async Task AssertErrorsAsync(HttpResponseMessage response, params string[] fields)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errors = (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        Assert.All(fields, field => Assert.True(errors.TryGetProperty(field, out _), field));
    }

    private static async Task<string> SubmitAsync(HttpClient guest, object request)
    {
        using var response = await guest.PostAsJsonAsync(_repairs, request);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var body = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal("code", Assert.Single(body.EnumerateObject()).Name);
        return body.GetProperty("code").GetString()!;
    }

    private static async Task<JsonElement> TrackAsync(HttpClient guest, string code)
    {
        using var response = await guest.PostAsJsonAsync(_lookup, new { code, phone = "0912 345 678" });
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }
}
