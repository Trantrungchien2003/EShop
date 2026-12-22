using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Leads;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Leads;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers;

public class LeadsControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly Uri _leadsPath = new("/api/leads", UriKind.Relative);

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private static int _lastNumber;

    private HttpClient _customer = null!;

    private HttpClient _administrator = null!;

    private int _categoryId;

    private int _brandId;

    public async Task InitializeAsync()
    {
        _customer = api.CreateHttpsClient();
        _administrator = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        (_categoryId, _brandId) = await AddCategoryAndBrandAsync();
    }

    public Task DisposeAsync()
    {
        _customer.Dispose();
        _administrator.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task ValidLeadWithForeignPhoneOrEmailOnlySavesAndDeduplicatesByRequestIdAsync()
    {
        var visibleProduct = await CreateProductAsync(isActive: true);
        var requestId = Guid.NewGuid();
        var request = new SubmitLeadRequest(
            requestId,
            Language.En,
            LeadSource.QuoteForm,
            "  Jane Buyer  ",
            "+44 7911 123456",
            null,
            "gb",
            visibleProduct.Id,
            25,
            "Need 25 printers shipped to London",
            HasConsented: true,
            Website: null);

        using (var first = await _customer.PostAsJsonAsync(_leadsPath, request, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, first.StatusCode);
        }

        // Same requestId again returns 204 and does not save a second lead.
        using (var retry = await _customer.PostAsJsonAsync(_leadsPath, request, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, retry.StatusCode);
        }

        // Email-only consultation lead also succeeds.
        var emailOnlyId = Guid.NewGuid();
        var emailOnly = new SubmitLeadRequest(
            emailOnlyId,
            Language.Vi,
            LeadSource.ConsultationForm,
            "Nguyễn Tư Vấn",
            null,
            "consult@example.com",
            "VN",
            null,
            null,
            "Cần tư vấn máy POS",
            HasConsented: true,
            Website: "");

        using (var second = await _customer.PostAsJsonAsync(_leadsPath, emailOnly, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, second.StatusCode);
        }

        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var saved = await context.Leads.SingleAsync(lead => lead.RequestId == requestId);
        Assert.Equal("Jane Buyer", saved.Name);
        Assert.Equal("+447911123456", saved.Phone);
        Assert.Null(saved.Email);
        Assert.Equal("GB", saved.CountryCode);
        Assert.Equal(visibleProduct.Id, saved.ProductId);
        Assert.Equal(25, saved.Quantity);
        Assert.Equal(LeadStatus.New, saved.Status);

        var savedEmailOnly = await context.Leads.SingleAsync(lead => lead.RequestId == emailOnlyId);
        Assert.Null(savedEmailOnly.Phone);
        Assert.Equal("consult@example.com", savedEmailOnly.Email);
    }

    [Fact]
    public async Task TrapWebsiteFieldReturnsNoContentAndSavesNothingAsync()
    {
        var requestId = Guid.NewGuid();
        var spam = new SubmitLeadRequest(
            requestId,
            Language.Vi,
            LeadSource.ConsultationForm,
            "Spam Bot",
            "0912345678",
            "spam@example.com",
            "VN",
            null,
            null,
            "Buy cheap links",
            HasConsented: true,
            Website: "https://spam.example");

        using var response = await _customer.PostAsJsonAsync(_leadsPath, spam, _jsonOptions);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        Assert.False(await context.Leads.AnyAsync(lead => lead.RequestId == requestId));
    }

    [Fact]
    public async Task ValidationRejectsMissingContactConsentBadPhoneHiddenProductAndLongMessageAsync()
    {
        var hiddenProduct = await CreateProductAsync(isActive: false);

        var missingContact = new SubmitLeadRequest(
            Guid.NewGuid(),
            Language.Vi,
            LeadSource.QuoteForm,
            "",
            null,
            "   ",
            "Vietnam",
            hiddenProduct.Id,
            10_000,
            new string('a', 2001),
            HasConsented: false,
            Website: null);

        using (var response = await _customer.PostAsJsonAsync(_leadsPath, missingContact, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            var errors = doc.RootElement.GetProperty("errors");
            Assert.Contains("contactRequired", ReadMessages(errors, "phone"));
            Assert.NotEmpty(ReadMessages(errors, "name"));
            Assert.NotEmpty(ReadMessages(errors, "countryCode"));
            Assert.NotEmpty(ReadMessages(errors, "productId"));
            Assert.NotEmpty(ReadMessages(errors, "quantity"));
            Assert.NotEmpty(ReadMessages(errors, "message"));
            Assert.NotEmpty(ReadMessages(errors, "hasConsented"));
        }

        var invalidPhoneAndEmail = new SubmitLeadRequest(
            Guid.NewGuid(),
            Language.Vi,
            LeadSource.QuoteForm,
            "Nguyễn Văn B",
            "12345",
            "not-an-email",
            "VN",
            null,
            null,
            "Hello",
            HasConsented: true,
            Website: null);

        using (var response = await _customer.PostAsJsonAsync(_leadsPath, invalidPhoneAndEmail, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
            using var doc = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
            var errors = doc.RootElement.GetProperty("errors");
            Assert.NotEmpty(ReadMessages(errors, "phone"));
            Assert.NotEmpty(ReadMessages(errors, "email"));
        }
    }

    private static string[] ReadMessages(JsonElement errors, string field) =>
        [.. errors.GetProperty(field).EnumerateArray().Select(item => item.GetString()!)];

    private async Task<ProductDto> CreateProductAsync(bool isActive)
    {
        var number = Interlocked.Increment(ref _lastNumber);
        var request = new SaveProductRequest(
            $"LEAD-{number:D4}",
            _categoryId,
            _brandId,
            5,
            12,
            false,
            isActive,
            1_000_000m,
            40m,
            [],
            new($"Sản phẩm báo giá {number}", $"san-pham-bao-gia-{number}", string.Empty),
            new($"Lead product {number}", $"lead-product-{number}", string.Empty));
        using var response = await _administrator.PostAsJsonAsync(
            new Uri("/api/admin/products", UriKind.Relative), request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
    }

    private async Task<(int CategoryId, int BrandId)> AddCategoryAndBrandAsync()
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var key = Guid.NewGuid().ToString("N");
        var category = new Category
        {
            Translations =
            {
                new CategoryTranslation { Language = Language.Vi, Name = key, Slug = key },
                new CategoryTranslation { Language = Language.En, Name = key, Slug = key },
            },
        };
        var brand = new Brand { Name = key, Slug = key };
        context.AddRange(category, brand);
        await context.SaveChangesAsync();
        return (category.Id, brand.Id);
    }
}
