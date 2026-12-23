using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Articles;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Articles;
using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Infrastructure;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers.Admin;

public class ArticlesControllerTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private static readonly Uri _path = new("/api/admin/articles", UriKind.Relative);
    private static readonly JsonSerializerOptions _json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) }
    };
    private static Uri PathTo(string path) => new(path, UriKind.Relative);
    private static SaveArticleRequest Request(string key, bool publish = false, ArticleKind kind = ArticleKind.News) =>
    new(kind, publish, new("Tên " + key, "vi-" + key, "Tóm tắt", "Bài"), new("Title " + key, "en-" + key, "Summary", "Body"));

    private static async Task<ArticleDetail> CreateAsync(HttpClient client, SaveArticleRequest request)
    {
        using var response = await client.PostAsJsonAsync(_path, request, _json);
        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<ArticleDetail>(_json))!;
    }

    [Fact]
    public void ParsesStandaloneMarkersAndDistinctSkus()
    {
        var body = "[[product:A]]  \r\n[[product:a]]\n[[product:b]]\n [[product:c]]\n[[product:d]]x\n![a](/api/files/a) \n[x](/vi/a) [y](javascript:alert(1))";
        Assert.Equal(["A", "b"], ArticleBody.FindProductSkus(body));
        Assert.Equal(["/api/files/a"], ArticleBody.FindImagePaths(body));
        Assert.Equal(["/vi/a", "javascript:alert(1)"], ArticleBody.FindLinkTargets(body));
        Assert.Empty(ArticleBody.FindProductSkus("[[product:]]\n[[product:a]b]]\n[[product:" + new string('a', 51) + "]]"));
        var many = string.Join('\n', Enumerable.Range(1, 25).Select(i => $"[[product:{i}]]"));
        Assert.Throws<ArgumentException>(() => ArticleBody.FindProductSkus(many));
    }

    [Theory]
    [InlineData("//evil.com", false)]
    [InlineData("javascript:alert(1)", false)]
    [InlineData("http://x", false)]
    [InlineData("mailto:x", false)]
    [InlineData("/\\evil", false)]
    [InlineData("/a b", false)]
    [InlineData("/vi/products/a", true)]
    [InlineData("https://example.com/a", true)]
    public void ChecksLinks(string link, bool allowed) => Assert.Equal(allowed, ArticleBody.IsAllowedLink(link));

    [Fact]
    public async Task RestrictsAdministrationAndReportsErrorsByTranslationAsync()
    {
        foreach (var role in new[] { RoleNames.Sales, RoleNames.Warehouse })
        {
            using var staff = await api.CreateSignedInClientAsync(role);
            using var response = await staff.GetAsync(_path);
            Assert.Equal(HttpStatusCode.Forbidden, response.StatusCode);
        }
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var request = Request("invalid");
        using var invalid = await client.PostAsJsonAsync(_path, request with
        {
            Vi = request.Vi with { Body = "[[product:no-such-sku]]\n![photo](/api/files/other.jpg)" },
            En = request.En with { Body = "[unsafe](javascript:alert(1))" }
        }, _json);
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        var errors = (await invalid.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        Assert.Contains("no-such-sku", errors.GetProperty("vi.body").ToString());
        Assert.Contains("/api/files/other.jpg", errors.GetProperty("vi.body").ToString());
        Assert.Contains("javascript:alert(1)", errors.GetProperty("en.body").ToString());
        using var lengths = await client.PostAsJsonAsync(_path, request with
        {
            Vi = new("", new string('x', 151), new string('s', 301), new string('b', 50001)),
            En = request.En with { Slug = "Bad slug" }
        }, _json);
        Assert.Equal(HttpStatusCode.BadRequest, lengths.StatusCode);
        var fields = (await lengths.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        foreach (var field in new[] { "vi.title", "vi.slug", "vi.summary", "vi.body", "en.slug" }) Assert.True(fields.TryGetProperty(field, out _));
    }

    [Theory]
    [InlineData("vi")]
    [InlineData("en")]
    public async Task SlugConflictsNameTheLanguageAsync(string language)
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var first = Request("duplicate-" + language);
        await CreateAsync(client, first);
        var second = Request("other-" + language);
        using var duplicate = await client.PostAsJsonAsync(_path, language == "vi" ? second with { Vi = first.Vi } : second with { En = first.En }, _json);
        Assert.Equal(HttpStatusCode.Conflict, duplicate.StatusCode);
        var result = await duplicate.Content.ReadFromJsonAsync<JsonElement>();
        Assert.Equal(language + ".slug", result.GetProperty("fields")[0].GetString());
    }

    [Fact]
    public async Task PublishingPreservesFirstDateAndControlsDetailPreviewAndSitemapAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        using var guest = api.CreateHttpsClient();
        var request = Request("publish");
        var article = await CreateAsync(client, request);
        var path = PathTo($"{_path}/{article.Id}");
        var vi = PathTo("/api/articles/vi-publish?language=en");
        var en = PathTo("/api/articles/en-publish?language=vi");
        Assert.Null(article.PublishedAt);
        using var preview = await client.GetAsync(PathTo($"{path}/preview?language=en"));
        Assert.Equal(HttpStatusCode.OK, preview.StatusCode);
        var published = await UpdateAsync(true, article.Version);
        Assert.NotNull(published.PublishedAt);
        using var stale = await client.PutAsJsonAsync(path, request with { Version = article.Version }, _json);
        Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);
        foreach (var address in new[] { vi, en })
        {
            var detail = await guest.GetFromJsonAsync<PublicArticle>(address, _json);
            Assert.Equal(article.Id, detail!.Id);
        }
        Assert.Contains(new SitemapSlugDto(article.Vi.Slug, article.En.Slug), await SitemapAsync());
        var hidden = await UpdateAsync(false, published.Version);
        Assert.Equal(published.PublishedAt, hidden.PublishedAt);
        using var missing = await guest.GetAsync(vi);
        Assert.Equal(HttpStatusCode.NotFound, missing.StatusCode);
        Assert.DoesNotContain(await SitemapAsync(), item => item.Vi == article.Vi.Slug);
        var again = await UpdateAsync(true, hidden.Version);
        Assert.Equal(published.PublishedAt, again.PublishedAt);

        async Task<IReadOnlyList<SitemapSlugDto>> SitemapAsync() =>
        (await guest.GetFromJsonAsync<SitemapDto>(PathTo("/api/sitemap")))!.Articles;
        async Task<ArticleDetail> UpdateAsync(bool publish, byte[] version)
        {
            using var response = await client.PutAsJsonAsync(path, request with { Version = version, IsPublished = publish }, _json);
            response.EnsureSuccessStatusCode();
            return (await response.Content.ReadFromJsonAsync<ArticleDetail>(_json))!;
        }
    }

    [Fact]
    public async Task ListsPublishedGuidesNewestFirstInRequestedLanguageAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        using var guest = api.CreateHttpsClient();
        await CreateAsync(client, Request("older", true, ArticleKind.Guide));
        await CreateAsync(client, Request("newer", true, ArticleKind.Guide));
        await CreateAsync(client, Request("draft", false, ArticleKind.Guide));
        await CreateAsync(client, Request("news", true));
        var page = await guest.GetFromJsonAsync<JsonElement>(PathTo("/api/articles?language=en&kind=guide"));
        Assert.Equal(2, page.GetProperty("totalCount").GetInt32());
        Assert.Equal("Title newer", page.GetProperty("items")[0].GetProperty("title").GetString());
        Assert.Equal("en-older", page.GetProperty("items")[1].GetProperty("slug").GetString());
        var admin = await client.GetFromJsonAsync<JsonElement>(PathTo($"{_path}?kind=guide&status=hidden"));
        Assert.Equal("Tên draft", Assert.Single(admin.GetProperty("items").EnumerateArray()).GetProperty("viTitle").GetString());
    }

    [Fact]
    public async Task CardsUseOnlyRequestedLanguageVisibleProductsAndCurrentSaleAsync()
    {
        await api.Services.SeedSampleDataAsync();
        await using var scope = api.Services.CreateAsyncScope();
        var db = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var products = await db.Products.Include(p => p.Prices).Include(p => p.Translations).AsSplitQuery()
        .Where(p => p.IsActive && !p.IsQuoteOnly && !p.Discounts.Any()).OrderBy(p => p.Id).Take(2).ToListAsync();
        var visible = products[0];
        products[1].IsActive = false;
        visible.Discounts.Add(new ProductDiscount { Percent = 20, StartAt = DateTimeOffset.UtcNow.AddHours(-1), EndAt = DateTimeOffset.UtcNow.AddHours(1) });
        await db.SaveChangesAsync();
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        using var guest = api.CreateHttpsClient();
        var request = Request("cards", true);
        await CreateAsync(client, request with { En = request.En with { Body = $"[[product:{visible.Sku.ToLowerInvariant()}]]\n[[product:{products[1].Sku}]]" } });
        var detail = await guest.GetFromJsonAsync<PublicArticle>(PathTo("/api/articles/vi-cards?language=en"), _json);
        var card = Assert.Single(detail!.Products);
        Assert.Equal(visible.Sku, card.Sku);
        Assert.Equal(visible.Translations.Single(t => t.Language == Language.En).Name, card.Name);
        var price = visible.Prices.Single(p => p.CurrencyCode == CurrencyCode.Vnd).Price;
        Assert.Equal(SalePrice.Calculate(CurrencyCode.Vnd, price, 20), card.Sale!.PriceVnd);
        var other = await guest.GetFromJsonAsync<PublicArticle>(PathTo("/api/articles/en-cards?language=vi"), _json);
        Assert.Empty(other!.Products);
    }

    [Fact]
    public async Task ImagesAreValidatedProtectedAndRemovedWithTheirFilesAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var request = Request("images");
        var article = await CreateAsync(client, request);
        var path = PathTo($"{_path}/{article.Id}");
        var invalid = await UploadAsync(false, HttpStatusCode.BadRequest);
        Assert.True(invalid.GetProperty("errors").TryGetProperty("file", out _));
        var cover = await UploadAsync(true, HttpStatusCode.OK);
        Assert.Equal(article.Version, cover.GetProperty("version").GetBytesFromBase64());
        var replacement = await UploadAsync(true, HttpStatusCode.OK);
        await GoneAsync(cover.GetProperty("coverImageUrl").GetString()!);
        using var noCover = await client.DeleteAsync(PathTo($"{path}/cover"));
        Assert.Equal(HttpStatusCode.OK, noCover.StatusCode);
        await UploadAsync(true, HttpStatusCode.OK);
        await GoneAsync(replacement.GetProperty("coverImageUrl").GetString()!);
        var image = await UploadAsync(false, HttpStatusCode.Created);
        var url = image.GetProperty("url").GetString()!;
        var imagePath = PathTo($"{path}/images/{image.GetProperty("id").GetInt32()}");
        using var saved = await client.PutAsJsonAsync(path, request with { Version = article.Version, En = request.En with { Body = $"![test]({url})" } }, _json);
        saved.EnsureSuccessStatusCode();
        using var refused = await client.DeleteAsync(imagePath);
        Assert.Equal(HttpStatusCode.Conflict, refused.StatusCode);
        Assert.Equal("imageInUse", (await refused.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("reason").GetString());
        var current = (await saved.Content.ReadFromJsonAsync<ArticleDetail>(_json))!;
        using var cleared = await client.PutAsJsonAsync(path, request with { Version = current.Version }, _json);
        cleared.EnsureSuccessStatusCode();
        using var removed = await client.DeleteAsync(imagePath);
        Assert.Equal(HttpStatusCode.NoContent, removed.StatusCode);
        await GoneAsync(url);
        var remaining = await UploadAsync(false, HttpStatusCode.Created);
        for (var i = 1; i < Article.MaxImages; i++) await UploadAsync(false, HttpStatusCode.Created);
        var limit = await UploadAsync(false, HttpStatusCode.Conflict);
        Assert.Equal("tooManyImages", limit.GetProperty("reason").GetString());
        using var deleted = await client.DeleteAsync(path);
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        await GoneAsync(remaining.GetProperty("url").GetString()!);
        await GoneAsync(current.CoverImageUrl!);

        async Task GoneAsync(string address)
        {
            using var response = await client.GetAsync(PathTo(address));
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }
        async Task<JsonElement> UploadAsync(bool isCover, HttpStatusCode expected)
        {
            using var form = new MultipartFormDataContent();
            byte[] bytes = expected == HttpStatusCode.BadRequest ? "bad"u8.ToArray() : [0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0];
            form.Add(new ByteArrayContent(bytes), "file", "picture.jpg");
            using var response = isCover ? await client.PutAsync(PathTo($"{path}/cover"), form) : await client.PostAsync(PathTo($"{path}/images"), form);
            Assert.Equal(expected, response.StatusCode);
            return await response.Content.ReadFromJsonAsync<JsonElement>();
        }
    }
}
