using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.Extensions.DependencyInjection;
using PdfSharp.Pdf.IO;
using Shop.Application.Carts;
using Shop.Application.Products;
using Shop.Application.Quotes;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers;

public class QuotesControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly Uri _pdfPath = new("/api/quotes/pdf", UriKind.Relative);

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private static int _lastNumber;

    private HttpClient _customer = null!;

    private HttpClient _administrator = null!;

    public async Task InitializeAsync()
    {
        _customer = api.CreateHttpsClient();
        _administrator = await api.CreateSignedInClientAsync(RoleNames.Administrator);
    }

    public Task DisposeAsync()
    {
        _customer.Dispose();
        _administrator.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task AnyoneDownloadsAPdfQuoteForASetAsync()
    {
        var (categoryId, brandId) = await AddCategoryAndBrandAsync();
        var printer = await CreateProductAsync(categoryId, brandId, stock: 0);
        var scanner = await CreateProductAsync(categoryId, brandId, isQuoteOnly: true);

        using var response = await _customer.PostAsJsonAsync(
            _pdfPath,
            new QuoteRequest(Language.Vi, CurrencyCode.Vnd, [new(printer.Id, 2), new(scanner.Id, 1)], "  Công ty\nThử nghiệm  "),
            _jsonOptions);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/pdf", response.Content.Headers.ContentType?.MediaType);
        Assert.StartsWith("bao-gia-", response.Content.Headers.ContentDisposition?.FileName, StringComparison.Ordinal);
        Assert.EndsWith(".pdf", response.Content.Headers.ContentDisposition?.FileName, StringComparison.Ordinal);

        var pdf = await response.Content.ReadAsByteArrayAsync();
        using var stream = new MemoryStream(pdf);
        using var document = PdfReader.Open(stream, PdfDocumentOpenMode.Import);
        Assert.Equal(1, document.PageCount);
    }

    [Fact]
    public async Task EnglishQuotesAreNamedInEnglishAsync()
    {
        var (categoryId, brandId) = await AddCategoryAndBrandAsync();
        var product = await CreateProductAsync(categoryId, brandId);

        using var response = await _customer.PostAsJsonAsync(
            _pdfPath, new QuoteRequest(Language.En, CurrencyCode.Usd, [new(product.Id, 1)]), _jsonOptions);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.StartsWith("quote-", response.Content.Headers.ContentDisposition?.FileName, StringComparison.Ordinal);
    }

    [Fact]
    public async Task HiddenProductsCannotBeQuotedAsync()
    {
        var (categoryId, brandId) = await AddCategoryAndBrandAsync();
        var hidden = await CreateProductAsync(categoryId, brandId, isActive: false);

        using var response = await _customer.PostAsJsonAsync(
            _pdfPath, new QuoteRequest(Language.Vi, CurrencyCode.Vnd, [new(hidden.Id, 1)]), _jsonOptions);

        await AssertErrorAsync(response, "items");
    }

    [Fact]
    public async Task AnEmptySetIsRefusedAsync()
    {
        using var response = await _customer.PostAsJsonAsync(
            _pdfPath, new QuoteRequest(Language.Vi, CurrencyCode.Vnd, []), _jsonOptions);

        await AssertErrorAsync(response, "items");
    }

    [Fact]
    public async Task ALongCustomerNameIsRefusedAsync()
    {
        using var response = await _customer.PostAsJsonAsync(
            _pdfPath,
            new QuoteRequest(Language.Vi, CurrencyCode.Vnd, [new(1, 1)], new string('a', QuoteService.MaxCustomerNameLength + 1)),
            _jsonOptions);

        await AssertErrorAsync(response, "customerName");
    }

    [Fact]
    public async Task TheSameProductTwiceIsRefusedAsync()
    {
        using var response = await _customer.PostAsJsonAsync(
            _pdfPath, new QuoteRequest(Language.Vi, CurrencyCode.Vnd, [new(1, 1), new(1, 2)]), _jsonOptions);

        await AssertErrorAsync(response, "items");
    }

    private static async Task AssertErrorAsync(HttpResponseMessage response, string field)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.True(body.RootElement.GetProperty("errors").TryGetProperty(field, out _));
    }

    private static int NextNumber() => Interlocked.Increment(ref _lastNumber);

    private async Task<ProductDto> CreateProductAsync(
        int categoryId, int brandId, int stock = 10, bool isQuoteOnly = false, bool isActive = true)
    {
        var number = NextNumber();
        var request = new SaveProductRequest(
            $"QUOTE-{number:D4}",
            categoryId,
            brandId,
            stock,
            12,
            isQuoteOnly,
            isActive,
            isQuoteOnly ? null : 1_290_000m,
            isQuoteOnly ? null : 52m,
            [],
            new($"Sản phẩm báo giá {number}", $"san-pham-bao-gia-{number}", string.Empty),
            new($"Quote product {number}", $"quote-product-{number}", string.Empty));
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
            IsActive = true,
            Translations =
            {
                new CategoryTranslation { Language = Language.Vi, Name = $"Báo giá {key}", Slug = $"quote-cat-{key}" },
                new CategoryTranslation { Language = Language.En, Name = $"Quote {key}", Slug = $"quote-cat-{key}" },
            },
        };
        var brand = new Brand { Name = $"QuoteBrand {key}", Slug = $"quote-brand-{key}" };
        context.Categories.Add(category);
        context.Brands.Add(brand);
        await context.SaveChangesAsync();
        return (category.Id, brand.Id);
    }
}
