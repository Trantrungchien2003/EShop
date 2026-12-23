using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Common;
using Shop.Application.Files;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers.Admin;

/// <summary>The images and downloads of a product.</summary>
public class ProductFilesTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly byte[] _png = Convert.FromHexString("89504E470D0A1A0A0000000D49484452");

    private static readonly byte[] _zip = Convert.FromHexString("504B03041400000008000000");

    private static int _lastNumber;

    private HttpClient _client = null!;

    private int _productId;

    private string ImagesPath => $"/api/admin/products/{_productId}/images";

    private string DownloadsPath => $"/api/admin/products/{_productId}/downloads";

    public async Task InitializeAsync()
    {
        _client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        _productId = await AddProductAsync();
    }

    public Task DisposeAsync()
    {
        _client.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task DeletingProductRemovesFilesAndReleasesCategoryAndBrandAsync()
    {
        var image = await UploadImageAsync();
        var download = await UploadDriverAsync("Driver", "driver.zip");
        var product = await GetProductAsync();
        var path = ToUri($"/api/admin/products/{_productId}");
        Uri[] parents = [ToUri($"/api/admin/categories/{product.CategoryId}"), ToUri($"/api/admin/brands/{product.BrandId}")];
        using var sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        Assert.Equal(HttpStatusCode.Forbidden, (await sales.DeleteAsync(path)).StatusCode);
        foreach (var parent in parents)
        {
            Assert.Equal(HttpStatusCode.Forbidden, (await sales.DeleteAsync(parent)).StatusCode);
            using var blocked = await _client.DeleteAsync(parent);
            Assert.Equal(HttpStatusCode.Conflict, blocked.StatusCode);
            Assert.Equal("hasProducts", (await blocked.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("reason").GetString());
        }
        Assert.Equal(HttpStatusCode.NoContent, (await _client.DeleteAsync(path)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.DeleteAsync(path)).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync(ToUri(image.Url))).StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, (await _client.GetAsync(ToUri(download.Url))).StatusCode);
        foreach (var parent in parents)
        {
            Assert.Equal(HttpStatusCode.NoContent, (await _client.DeleteAsync(parent)).StatusCode);
            Assert.Equal(HttpStatusCode.NotFound, (await _client.DeleteAsync(parent)).StatusCode);
        }
    }

    [Fact]
    public async Task UploadedImageIsPublicAsync()
    {
        var image = await UploadImageAsync();
        using var visitor = api.CreateHttpsClient();

        using var response = await visitor.GetAsync(ToUri(image.Url));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("image/png", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal("nosniff", Assert.Single(response.Headers.GetValues("X-Content-Type-Options")));
        Assert.True(response.Headers.CacheControl is { Public: true, MaxAge.TotalDays: 365 });
        Assert.Equal(_png, await response.Content.ReadAsByteArrayAsync());
        Assert.Equal([image], (await GetProductAsync()).Images);
    }

    [Fact]
    public async Task ImagesKeepTheNewOrderAndTheFirstIsTheMainPictureAsync()
    {
        var first = await UploadImageAsync();
        var second = await UploadImageAsync();
        var third = await UploadImageAsync();
        Assert.Equal([first, second, third], (await GetProductAsync()).Images);

        using var response = await ReorderAsync(third.Id, first.Id, second.Id);

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal([third, first, second], (await GetProductAsync()).Images);
        var list = await _client.GetFromJsonAsync<PagedResult<ProductSummaryDto>>(ToUri("/api/admin/products"));
        Assert.Equal(third.Url, list!.Items.Single(product => product.Id == _productId).ImageUrl);
        using var visitor = api.CreateHttpsClient();
        var catalog = await visitor.GetFromJsonAsync<PagedResult<ProductCardDto>>(ToUri("/api/products?language=vi"));
        Assert.Equal(third.Url, catalog!.Items.Single(product => product.Id == _productId).ImageUrl);

        var fourth = await UploadImageAsync();
        Assert.Equal([third, first, second, fourth], (await GetProductAsync()).Images);
    }

    [Fact]
    public async Task OutdatedOrderIsRefusedAsync()
    {
        var first = await UploadImageAsync();
        var second = await UploadImageAsync();
        int[][] orders = [[first.Id], [first.Id, first.Id], [first.Id, second.Id, 0], []];

        foreach (var order in orders)
        {
            using var response = await ReorderAsync(order);
            Assert.Equal(HttpStatusCode.PreconditionFailed, response.StatusCode);
        }

        Assert.Equal([first, second], (await GetProductAsync()).Images);
    }

    [Fact]
    public async Task DeletedImageIsGoneAsync()
    {
        var image = await UploadImageAsync();
        var kept = await UploadImageAsync();

        using var response = await _client.DeleteAsync(ToUri($"{ImagesPath}/{image.Id}"));
        using var again = await _client.DeleteAsync(ToUri($"{ImagesPath}/{image.Id}"));
        using var file = await _client.GetAsync(ToUri(image.Url));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, again.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, file.StatusCode);
        Assert.Equal([kept], (await GetProductAsync()).Images);
        Assert.DoesNotContain(NameIn(image.Url), api.UploadedFileNames);
    }

    [Fact]
    public async Task ImagesOfAnotherProductCannotBeChangedAsync()
    {
        var image = await UploadImageAsync();
        var otherId = await AddProductAsync();

        using var response = await _client.DeleteAsync(ToUri($"/api/admin/products/{otherId}/images/{image.Id}"));

        Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        Assert.Contains(NameIn(image.Url), api.UploadedFileNames);
    }

    [Fact]
    public async Task FilesThatAreNotImagesAreRefusedAsync()
    {
        var tooLarge = new byte[FileRules.MaxImageBytes + 1];
        _png.CopyTo(tooLarge, 0);

        await AssertRefusedAsync(ImagesPath, "photo.png", "<svg onload='alert(1)'/>"u8.ToArray());
        await AssertRefusedAsync(ImagesPath, "photo.png", []);
        await AssertRefusedAsync(ImagesPath, "photo.png", tooLarge);

        // Far above the limit, the request is stopped before the whole file is read.
        using var response = await UploadAsync(ImagesPath, "photo.png", new byte[FileRules.MaxImageBytes * 2]);
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        Assert.Empty((await GetProductAsync()).Images);
    }

    [Fact]
    public async Task NumberOfImagesIsLimitedAsync()
    {
        for (var number = 0; number < FileRules.MaxImages; number++)
        {
            await UploadImageAsync();
        }

        await AssertRefusedAsync(ImagesPath, "photo.png", _png);
    }

    [Fact]
    public async Task VisitorsDownloadDriversUnderTheirOwnNameAsync()
    {
        var download = await UploadDriverAsync(" Driver Windows 11 ", @"C:\temp\Trình điều khiển.zip");
        using var visitor = api.CreateHttpsClient();

        using var response = await visitor.GetAsync(ToUri(download.Url));

        Assert.Equal(("Driver Windows 11", "Trình điều khiển.zip"), (download.Title, download.FileName));
        Assert.Equal(_zip.Length, download.SizeBytes);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        Assert.Equal("application/octet-stream", response.Content.Headers.ContentType?.MediaType);
        Assert.Equal("attachment", response.Content.Headers.ContentDisposition?.DispositionType);
        Assert.Equal("Trình điều khiển.zip", response.Content.Headers.ContentDisposition?.FileNameStar);
        Assert.Equal(_zip, await response.Content.ReadAsByteArrayAsync());
        Assert.Equal([download], (await GetProductAsync()).Downloads);
    }

    [Fact]
    public async Task DeletedDriverIsGoneAsync()
    {
        var download = await UploadDriverAsync("Driver", "driver.zip");

        using var response = await _client.DeleteAsync(ToUri($"{DownloadsPath}/{download.Id}"));
        using var file = await _client.GetAsync(ToUri(download.Url));

        Assert.Equal(HttpStatusCode.NoContent, response.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, file.StatusCode);
        Assert.Empty((await GetProductAsync()).Downloads);
        Assert.DoesNotContain(NameIn(download.Url), api.UploadedFileNames);
    }

    [Fact]
    public async Task UnacceptedDriversAreRefusedAsync()
    {
        await AssertRefusedAsync(DownloadsPath, "page.html", "<script></script>"u8.ToArray(), "Driver");
        await AssertRefusedAsync(DownloadsPath, "manual.pdf", _zip, "Manual");
        await AssertRefusedAsync(DownloadsPath, "driver.zip", _zip, " ", "title");
        await AssertRefusedAsync(DownloadsPath, "driver.zip", _zip, new string('a', 201), "title");
        Assert.Empty((await GetProductAsync()).Downloads);
    }

    [Fact]
    public async Task FormOpenedBeforeAnUploadCanStillBeSavedAsync()
    {
        var before = await GetProductAsync();

        await UploadImageAsync();
        await UploadDriverAsync("Driver", "driver.zip");

        Assert.Equal(before.Version, (await GetProductAsync()).Version);
    }

    [Theory]
    [InlineData(null, HttpStatusCode.Unauthorized)]
    [InlineData(RoleNames.Sales, HttpStatusCode.Forbidden)]
    [InlineData(RoleNames.Warehouse, HttpStatusCode.Forbidden)]
    public async Task OnlyAdministratorsUploadAsync(string? role, HttpStatusCode expected)
    {
        using var client = role is null ? api.CreateHttpsClient() : await api.CreateSignedInClientAsync(role);

        using var image = await UploadAsync(ImagesPath, "photo.png", _png, client: client);
        using var driver = await UploadAsync(DownloadsPath, "driver.zip", _zip, "Driver", client);

        Assert.Equal((expected, expected), (image.StatusCode, driver.StatusCode));
    }

    [Fact]
    public async Task UnknownProductsAndFilesAreNotFoundAsync()
    {
        using var upload = await UploadAsync("/api/admin/products/999999/images", "photo.png", _png);
        using var image = await _client.GetAsync(ToUri("/api/files/images/..%2F..%2Fappsettings.json"));
        using var driver = await _client.GetAsync(ToUri($"/api/files/downloads/{Guid.NewGuid():N}.zip"));

        Assert.Equal(HttpStatusCode.NotFound, upload.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, image.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, driver.StatusCode);
    }

    private static Uri ToUri(string path) => new(path, UriKind.Relative);

    private static string NameIn(string url) => url[(url.LastIndexOf('/') + 1)..];

    private async Task<ProductDto> GetProductAsync() =>
        (await _client.GetFromJsonAsync<ProductDto>(ToUri($"/api/admin/products/{_productId}")))!;

    private Task<HttpResponseMessage> ReorderAsync(params int[] imageIds) =>
        _client.PutAsJsonAsync(ToUri($"{ImagesPath}/order"), new ReorderImagesRequest(imageIds));

    private async Task<ProductImageDto> UploadImageAsync()
    {
        using var response = await UploadAsync(ImagesPath, "photo.png", _png);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<ProductImageDto>())!;
    }

    private async Task<ProductDownloadDto> UploadDriverAsync(string title, string fileName)
    {
        using var response = await UploadAsync(DownloadsPath, fileName, _zip, title);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<ProductDownloadDto>())!;
    }

    private async Task AssertRefusedAsync(
        string path, string fileName, byte[] content, string? title = null, string field = "file")
    {
        var filesBefore = api.UploadedFileNames.Count();

        using var response = await UploadAsync(path, fileName, content, title);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(field, Assert.Single(problem.GetProperty("errors").EnumerateObject()).Name);
        Assert.Equal(filesBefore, api.UploadedFileNames.Count());
    }

    private async Task<HttpResponseMessage> UploadAsync(
        string path, string fileName, byte[] content, string? title = null, HttpClient? client = null)
    {
        using var form = new MultipartFormDataContent();
        if (title is not null)
        {
            form.Add(new StringContent(title), "title");
        }

        form.Add(new ByteArrayContent(content), "file", fileName);
        return await (client ?? _client).PostAsync(ToUri(path), form);
    }

    private async Task<int> AddProductAsync()
    {
        var number = Interlocked.Increment(ref _lastNumber);
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var product = new Product
        {
            Sku = $"FILES-{number}",
            Category = new Category
            {
                Translations =
                {
                    new CategoryTranslation { Language = Language.Vi, Name = "Máy in", Slug = $"may-in-tep-{number}" },
                    new CategoryTranslation { Language = Language.En, Name = "Printers", Slug = $"printers-files-{number}" },
                },
            },
            Brand = new Brand { Name = $"Files {number}", Slug = $"files-{number}" },
            Translations =
            {
                new ProductTranslation { Language = Language.Vi, Name = "Máy in", Slug = $"may-in-tep-{number}" },
                new ProductTranslation { Language = Language.En, Name = "Printer", Slug = $"printer-files-{number}" },
            },
            IsQuoteOnly = true,
        };
        context.Products.Add(product);
        await context.SaveChangesAsync();
        return product.Id;
    }
}
