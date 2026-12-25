using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Carts;
using Shop.Application.Common;
using Shop.Application.Customers;
using Shop.Application.Orders;
using Shop.Application.Reviews;
using Shop.Application.Users;
using Shop.Domain.Common;
using Shop.Domain.Orders;
using Shop.Infrastructure.Persistence;
using static Shop.Tests.Api.CustomerApiFixture;

namespace Shop.Tests.Api.Controllers;


public class ReviewsControllerTests(CustomerApiFixture api) : IClassFixture<CustomerApiFixture>
{
    private static readonly Uri _reviews = new("/api/account/reviews", UriKind.Relative);
    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private static async Task<string> PlaceOrderAsync(HttpClient client, int productId)
    {
        var request = new PlaceOrderRequest(
            Guid.NewGuid(),
            Language.Vi,
            "Nguyễn Văn A",
            "0912345678",
            null,
            "VN",
            "Hà Nội",
            "123 Phố Huế",
            null,
            PaymentMethod.CashOnDelivery,
            HasConsented: true,
            [new CartItemRequest(productId, 1)],
            Price);
        using var response = await client.PostAsJsonAsync(new Uri("/api/orders", UriKind.Relative), request, _jsonOptions);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<OrderTrackingDto>(_jsonOptions))!.Code;
    }


    private static Task<HttpResponseMessage> PostAsync(HttpClient client, int productId, int rating = 5) =>
        client.PostAsJsonAsync(_reviews, new { productId, rating, comment = " Good " });

    private static async Task AssertConflictAsync(HttpResponseMessage response, string reason)
    {
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        Assert.Equal(reason, (await response.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("reason").GetString());
    }

    private async Task CompleteAsync(string code)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var order = await db.Orders.SingleAsync(o => o.Code == code);
        order.Status = OrderStatus.Completed;
        await db.SaveChangesAsync();
    }

    [Fact]
    public async Task AdminDeletionKeepsOrderAndRemovesNotesAndReviewsAsync()
    {
        var productId = await api.CreateProductAsync();
        var email = NewEmail();
        using var buyer = api.CreateHttpsClient();
        using var registration = await RegisterAsync(buyer, email);
        registration.EnsureSuccessStatusCode();
        await api.ConfirmCustomerAsync(email);
        var code = await PlaceOrderAsync(buyer, productId);
        await CompleteAsync(code);
        using var review = await PostAsync(buyer, productId);
        review.EnsureSuccessStatusCode();
        using var admin = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        using var note = await admin.PostAsJsonAsync(new Uri("/api/admin/customers/notes", UriKind.Relative), new { email, text = "Note" });
        note.EnsureSuccessStatusCode();
        using var refused = await admin.DeleteAsync(new Uri($"/api/admin/products/{productId}", UriKind.Relative));
        await AssertConflictAsync(refused, "hasHistory");
        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var id = await db.Users.Where(u => u.Email == email).Select(u => u.Id).SingleAsync();
        var path = new Uri($"/api/admin/customer-accounts/{id}", UriKind.Relative);
        var detail = await admin.GetFromJsonAsync<CustomerAccountDetail>(path, _jsonOptions);
        Assert.Equal(1, detail!.OrderCount);
        Assert.Equal(code, Assert.Single(detail.Orders).Code);
        Assert.Equal(HttpStatusCode.NoContent, (await admin.DeleteAsync(path)).StatusCode);
        Assert.Null((await db.Orders.SingleAsync(o => o.Code == code)).UserId);
        Assert.False(await db.ProductReviews.AnyAsync(r => r.ProductId == productId));
        Assert.False(await db.CustomerNotes.AnyAsync(n => n.Email == email));
        Assert.False(await db.Users.AnyAsync(u => u.Id == id));
    }

    [Fact]
    public async Task OnlyBuyerWithCompletedOrderMayPostOnceAsync()
    {
        var productId = await api.CreateProductAsync();
        using var guest = api.CreateHttpsClient();
        using var staff = await api.CreateSignedInClientAsync(RoleNames.Sales);
        using var buyer = await api.CreateConfirmedCustomerAsync();
        using var other = await api.CreateConfirmedCustomerAsync();
        Assert.Equal(HttpStatusCode.Unauthorized, (await PostAsync(guest, productId)).StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, (await PostAsync(staff, productId)).StatusCode);
        await AssertConflictAsync(await PostAsync(buyer, productId), "notPurchased");
        var code = await PlaceOrderAsync(buyer, productId);
        await AssertConflictAsync(await PostAsync(buyer, productId), "notPurchased");
        await CompleteAsync(code);
        await AssertConflictAsync(await PostAsync(other, productId), "notPurchased");
        var url = new Uri($"/api/account/reviews/eligibility?productId={productId}", UriKind.Relative);
        var access = await buyer.GetFromJsonAsync<ReviewEligibility>(url);
        Assert.True(access!.CanReview);
        Assert.Equal("N. V. A", access.DisplayName);
        using var invalid = await buyer.PostAsJsonAsync(_reviews, new { productId, rating = 6, comment = new string('x', 2001) });
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        var errors = (await invalid.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        Assert.True(errors.TryGetProperty("rating", out _));
        Assert.True(errors.TryGetProperty("comment", out _));
        var results = await Task.WhenAll(PostAsync(buyer, productId), PostAsync(buyer, productId));
        Assert.Single(results, r => r.StatusCode == HttpStatusCode.Created);
        await AssertConflictAsync(Assert.Single(results, r => r.StatusCode == HttpStatusCode.Conflict), "alreadyReviewed");
        await AssertConflictAsync(await PostAsync(buyer, productId), "alreadyReviewed");
        Assert.Equal("alreadyReviewed", (await buyer.GetFromJsonAsync<ReviewEligibility>(url))!.Reason);
        using var deleted = await buyer.PostAsJsonAsync(new Uri("/api/account/delete", UriKind.Relative), new DeleteCustomerAccountRequest(Password));
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        Assert.Null((await db.Orders.SingleAsync(o => o.Code == code)).UserId);
        Assert.False(await db.ProductReviews.AnyAsync(r => r.ProductId == productId));
    }

    [Fact]
    public async Task ModerationChangesOnlyVisibleReviewsAndSummaryAsync()
    {
        var productId = await api.CreateProductAsync();
        using var buyer = await api.CreateConfirmedCustomerAsync();
        await CompleteAsync(await PlaceOrderAsync(buyer, productId));
        using var created = await PostAsync(buyer, productId);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var review = await created.Content.ReadFromJsonAsync<ReviewDto>();
        Assert.Equal("Good", review!.Comment);
        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var product = await db.Products.Include(p => p.Translations).SingleAsync(p => p.Id == productId);
        var slug = product.Translations.Single(t => t.Language == Language.Vi).Slug;
        var detail = new Uri($"/api/products/{slug}?language=vi", UriKind.Relative);
        var list = new Uri($"/api/products/{productId}/reviews", UriKind.Relative);
        var admin = new Uri($"/api/admin/reviews?status=visible&rating=5&search={product.Sku}", UriKind.Relative);
        var change = new Uri($"/api/admin/reviews/{review.Id}/visibility", UriKind.Relative);
        using var sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        using var warehouse = await api.CreateSignedInClientAsync(RoleNames.Warehouse);
        using var guest = api.CreateHttpsClient();
        Assert.Equal(HttpStatusCode.Forbidden, (await warehouse.GetAsync(admin)).StatusCode);
        var row = Assert.Single((await sales.GetFromJsonAsync<PagedResult<AdminReviewDto>>(admin))!.Items);
        Assert.NotEmpty(row.CustomerEmail);
        var hide = new { isHidden = true, note = "spam", row.Version };
        Assert.Equal(HttpStatusCode.Forbidden, (await warehouse.PutAsJsonAsync(change, hide)).StatusCode);
        using var invalid = await sales.PutAsJsonAsync(change, hide with { note = " " });
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        Assert.True((await invalid.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors").TryGetProperty("note", out _));
        var json = await guest.GetFromJsonAsync<JsonElement>(list);
        var item = json.GetProperty("items")[0];
        Assert.Equal(["comment", "createdAt", "displayName", "id", "rating"], item.EnumerateObject().Select(p => p.Name).Order(StringComparer.Ordinal).ToArray());
        Assert.DoesNotContain(row.CustomerEmail, json.ToString(), StringComparison.OrdinalIgnoreCase);
        Assert.Equal(5m, (await guest.GetFromJsonAsync<JsonElement>(detail)).GetProperty("reviewSummary").GetProperty("average").GetDecimal());
        using var hidden = await sales.PutAsJsonAsync(change, hide);
        Assert.Equal(HttpStatusCode.OK, hidden.StatusCode);
        Assert.Equal(HttpStatusCode.PreconditionFailed, (await sales.PutAsJsonAsync(change, hide)).StatusCode);
        Assert.Empty((await guest.GetFromJsonAsync<PagedResult<ReviewDto>>(list))!.Items);
        var summary = (await guest.GetFromJsonAsync<JsonElement>(detail)).GetProperty("reviewSummary");
        Assert.Equal(0, summary.GetProperty("count").GetInt32());
        Assert.Equal(JsonValueKind.Null, summary.GetProperty("average").ValueKind);
        await AssertConflictAsync(await PostAsync(buyer, productId), "alreadyReviewed");
        var updated = await hidden.Content.ReadFromJsonAsync<AdminReviewDto>();
        Assert.Equal(HttpStatusCode.OK, (await sales.PutAsJsonAsync(change, hide with { isHidden = false, Version = updated!.Version })).StatusCode);
        Assert.Single((await guest.GetFromJsonAsync<PagedResult<ReviewDto>>(list))!.Items);

        using var second = await api.CreateConfirmedCustomerAsync();
        await CompleteAsync(await PlaceOrderAsync(second, productId));
        using var another = await PostAsync(second, productId, 2);
        Assert.Equal(HttpStatusCode.Created, another.StatusCode);
        var mixed = (await guest.GetFromJsonAsync<JsonElement>(detail)).GetProperty("reviewSummary");
        Assert.Equal(3.5m, mixed.GetProperty("average").GetDecimal());
        Assert.Equal(2, mixed.GetProperty("count").GetInt32());
        var firstPage = new Uri($"{list}?pageSize=1", UriKind.Relative);
        Assert.Equal(2, Assert.Single((await guest.GetFromJsonAsync<PagedResult<ReviewDto>>(firstPage))!.Items).Rating);
        product.IsActive = false;
        await db.SaveChangesAsync();
        Assert.Equal(HttpStatusCode.NotFound, (await guest.GetAsync(list)).StatusCode);
    }
}
