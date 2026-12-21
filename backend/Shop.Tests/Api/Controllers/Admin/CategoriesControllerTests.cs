using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Categories;
using Shop.Application.Common;
using Shop.Application.Users;
using Shop.Domain.Categories;
using Shop.Domain.Common;

namespace Shop.Tests.Api.Controllers.Admin;

public class CategoriesControllerTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private static readonly Uri _path = new("/api/admin/categories", UriKind.Relative);

    [Fact]
    public async Task CreatedCategoryIsReturnedInBothLanguagesAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);

        using var response = await client.PostAsJsonAsync(_path, Request("Máy in tem", "may-in-tem", "Label printers", "label-printers"));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<CategoryDto>();
        Assert.NotNull(created);
        Assert.Equal($"/api/admin/categories/{created.Id}", response.Headers.Location?.ToString());
        Assert.Equal(new CategoryText("Máy in tem", "may-in-tem"), created.Vi);
        Assert.Equal(new CategoryText("Label printers", "label-printers"), created.En);
        Assert.Equal(created, await client.GetFromJsonAsync<CategoryDto>(response.Headers.Location));
        Assert.Contains(created, await client.GetFromJsonAsync<List<CategoryDto>>(_path) ?? []);
    }

    [Fact]
    public async Task EveryFieldCanBeChangedAndTheCategoryHiddenAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var created = await CreateAsync(client, Request("Cũ", "cu", "Old", "old"));
        var change = new SaveCategoryRequest(7, false, new("  Mới  ", "moi"), new("New", "new"));

        using var response = await client.PutAsJsonAsync(PathOf(created.Id), change);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var expected = new CategoryDto(created.Id, 7, false, new("Mới", "moi"), new("New", "new"));
        Assert.Equal(expected, await client.GetFromJsonAsync<CategoryDto>(PathOf(created.Id)));
    }

    [Fact]
    public async Task CategoriesAreListedInDisplayOrderAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var last = await CreateAsync(client, Request("Sau", "sau", "Last", "last") with { SortOrder = 200 });
        var first = await CreateAsync(client, Request("Trước", "truoc", "First", "first") with { SortOrder = 100 });

        var ids = (await client.GetFromJsonAsync<List<CategoryDto>>(_path) ?? []).ConvertAll(item => item.Id);

        Assert.True(ids.IndexOf(first.Id) < ids.IndexOf(last.Id));
    }

    [Fact]
    public async Task SlugsAreUniqueWithinALanguageAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        await CreateAsync(client, Request("Một", "trung-vi", "One", "same-en"));
        var other = await CreateAsync(client, Request("Hai", "khac-vi", "Two", "other-en"));

        using var both = await client.PostAsJsonAsync(_path, Request("Ba", "trung-vi", "Three", "same-en"));
        using var edited = await client.PutAsJsonAsync(PathOf(other.Id), Request("Hai", "khac-vi", "Two", "same-en"));

        Assert.Equal(["vi.slug", "en.slug"], await ReadTakenFieldsAsync(both));
        Assert.Equal(["en.slug"], await ReadTakenFieldsAsync(edited));
    }

    [Fact]
    public async Task ACategoryMayKeepItsSlugsAndShareThemAcrossLanguagesAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var created = await CreateAsync(client, Request("Kiosk", "kiosk", "Kiosk", "kiosk"));

        using var response = await client.PutAsJsonAsync(PathOf(created.Id), Request("Ki-ốt", "kiosk", "Kiosk", "kiosk"));

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
    }

    [Theory]
    [InlineData("May-In")]
    [InlineData("máy-in")]
    [InlineData("may in")]
    [InlineData("may--in")]
    [InlineData("-may-in")]
    [InlineData("may/in")]
    [InlineData("")]
    public async Task InvalidSlugsAreRejectedAsync(string slug)
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);

        using var response = await client.PostAsJsonAsync(_path, Request("Tên", slug, "Name", "valid-slug"));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData("""{"sortOrder":1,"isActive":true,"vi":{"name":"A","slug":"thieu-en"}}""")]
    [InlineData("""{"sortOrder":1,"isActive":true,"vi":{"name":"  ","slug":"a"},"en":{"name":"A","slug":"a"}}""")]
    [InlineData("""{"sortOrder":1,"vi":{"name":"A","slug":"a"},"en":{"name":"A","slug":"a"}}""")]
    [InlineData("""{"sortOrder":-1,"isActive":true,"vi":{"name":"A","slug":"a"},"en":{"name":"A","slug":"a"}}""")]
    public async Task IncompleteCategoriesAreRejectedAsync(string json)
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        using var content = new StringContent(json, System.Text.Encoding.UTF8, "application/json");

        using var response = await client.PostAsync(_path, content);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UnknownCategoryIsNotFoundAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);

        using var read = await client.GetAsync(PathOf(999_999));
        using var edited = await client.PutAsJsonAsync(PathOf(999_999), Request("A", "a-404", "A", "a-404"));

        Assert.Equal(HttpStatusCode.NotFound, read.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, edited.StatusCode);
    }

    [Theory]
    [InlineData(RoleNames.Sales)]
    [InlineData(RoleNames.Warehouse)]
    public async Task OnlyAdministratorsMayManageCategoriesAsync(string role)
    {
        using var client = await api.CreateSignedInClientAsync(role);

        using var read = await client.GetAsync(_path);
        using var created = await client.PostAsJsonAsync(_path, Request("A", "a-403", "A", "a-403"));

        Assert.Equal(HttpStatusCode.Forbidden, read.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, created.StatusCode);
    }

    /// <summary>The service checks first, so this is what happens when two people save at the same moment.</summary>
    [Fact]
    public async Task TheDatabaseStopsADuplicateThatTheCheckMissedAsync()
    {
        await using var scope = api.Services.CreateAsyncScope();
        var categories = scope.ServiceProvider.GetRequiredService<ICategoryRepository>();
        categories.Add(NewCategory());
        categories.Add(NewCategory());

        await Assert.ThrowsAsync<DuplicateValueException>(() => categories.SaveChangesAsync(CancellationToken.None));

        static Category NewCategory() => new()
        {
            Translations = { new CategoryTranslation { Language = Language.Vi, Name = "Trùng", Slug = "cung-luc" } },
        };
    }

    private static Uri PathOf(int id) => new($"/api/admin/categories/{id}", UriKind.Relative);

    private static SaveCategoryRequest Request(string viName, string viSlug, string enName, string enSlug) =>
        new(1, true, new(viName, viSlug), new(enName, enSlug));

    private static async Task<CategoryDto> CreateAsync(HttpClient client, SaveCategoryRequest request)
    {
        using var response = await client.PostAsJsonAsync(_path, request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<CategoryDto>())!;
    }

    private static async Task<string[]> ReadTakenFieldsAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        return [.. problem.GetProperty("fields").EnumerateArray().Select(field => field.GetString()!)];
    }
}
