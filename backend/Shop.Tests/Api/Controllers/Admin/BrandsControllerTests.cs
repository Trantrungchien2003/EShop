using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Shop.Application.Brands;
using Shop.Application.Users;

namespace Shop.Tests.Api.Controllers.Admin;

public class BrandsControllerTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private static readonly Uri _path = new("/api/admin/brands", UriKind.Relative);

    [Fact]
    public async Task CreatedBrandIsReturnedAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);

        using var response = await client.PostAsJsonAsync(_path, Request("Xprinter", "xprinter"));

        Assert.Equal(HttpStatusCode.Created, response.StatusCode);
        var created = await response.Content.ReadFromJsonAsync<BrandDto>();
        Assert.NotNull(created);
        Assert.Equal($"/api/admin/brands/{created.Id}", response.Headers.Location?.ToString());
        Assert.Equal(new BrandDto(created.Id, "Xprinter", "xprinter", true), created);
        Assert.Equal(created, await client.GetFromJsonAsync<BrandDto>(response.Headers.Location));
        Assert.Contains(created, await client.GetFromJsonAsync<List<BrandDto>>(_path) ?? []);
    }

    [Fact]
    public async Task EveryFieldCanBeChangedAndTheBrandHiddenAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var created = await CreateAsync(client, Request("Cũ", "cu"));
        var change = new SaveBrandRequest("  Mới  ", "moi", false);

        using var response = await client.PutAsJsonAsync(PathOf(created.Id), change);

        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        var expected = new BrandDto(created.Id, "Mới", "moi", false);
        Assert.Equal(expected, await client.GetFromJsonAsync<BrandDto>(PathOf(created.Id)));
    }

    [Fact]
    public async Task BrandsAreListedByNameAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var last = await CreateAsync(client, Request("Zebra", "zebra-order"));
        var first = await CreateAsync(client, Request("Bixolon", "bixolon-order"));

        var ids = (await client.GetFromJsonAsync<List<BrandDto>>(_path) ?? []).ConvertAll(item => item.Id);

        Assert.True(ids.IndexOf(first.Id) < ids.IndexOf(last.Id));
    }

    [Fact]
    public async Task SlugIsUniqueOnCreateAndEditAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        await CreateAsync(client, Request("Một", "trung-slug"));
        var other = await CreateAsync(client, Request("Hai", "khac-slug"));

        using var created = await client.PostAsJsonAsync(_path, Request("Ba", "trung-slug"));
        using var edited = await client.PutAsJsonAsync(PathOf(other.Id), Request("Hai", "trung-slug"));

        Assert.Equal(["slug"], await ReadTakenFieldsAsync(created));
        Assert.Equal(["slug"], await ReadTakenFieldsAsync(edited));
    }

    [Fact]
    public async Task ABrandMayKeepItsOwnSlugAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var created = await CreateAsync(client, Request("Epson", "epson"));

        using var response = await client.PutAsJsonAsync(PathOf(created.Id), Request("Epson POS", "epson"));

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

        using var response = await client.PostAsJsonAsync(_path, Request("Tên", slug));

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Theory]
    [InlineData("""{"name":"A","slug":"thieu-active"}""")]
    [InlineData("""{"name":"  ","slug":"ten-trong","isActive":true}""")]
    public async Task IncompleteBrandsAreRejectedAsync(string json)
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        using var content = new StringContent(json, System.Text.Encoding.UTF8, "application/json");

        using var response = await client.PostAsync(_path, content);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    [Fact]
    public async Task UnknownBrandIsNotFoundAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);

        using var read = await client.GetAsync(PathOf(999_999));
        using var edited = await client.PutAsJsonAsync(PathOf(999_999), Request("A", "a-404"));

        Assert.Equal(HttpStatusCode.NotFound, read.StatusCode);
        Assert.Equal(HttpStatusCode.NotFound, edited.StatusCode);
    }

    [Theory]
    [InlineData(RoleNames.Sales)]
    [InlineData(RoleNames.Warehouse)]
    public async Task OnlyAdministratorsMayManageBrandsAsync(string role)
    {
        using var client = await api.CreateSignedInClientAsync(role);

        using var read = await client.GetAsync(_path);
        using var created = await client.PostAsJsonAsync(_path, Request("A", "a-403"));

        Assert.Equal(HttpStatusCode.Forbidden, read.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, created.StatusCode);
    }

    private static Uri PathOf(int id) => new($"/api/admin/brands/{id}", UriKind.Relative);

    private static SaveBrandRequest Request(string name, string slug) => new(name, slug, true);

    private static async Task<BrandDto> CreateAsync(HttpClient client, SaveBrandRequest request)
    {
        using var response = await client.PostAsJsonAsync(_path, request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<BrandDto>())!;
    }

    private static async Task<string[]> ReadTakenFieldsAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.Conflict, response.StatusCode);
        var problem = await response.Content.ReadFromJsonAsync<JsonElement>();
        return [.. problem.GetProperty("fields").EnumerateArray().Select(field => field.GetString()!)];
    }
}
