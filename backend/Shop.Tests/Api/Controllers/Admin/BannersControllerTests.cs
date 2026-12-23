using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Shop.Application.Banners;
using Shop.Application.Files;
using Shop.Application.Users;
using Shop.Domain.Banners;
using Shop.Domain.Common;

namespace Shop.Tests.Api.Controllers.Admin;

public class BannersControllerTests(ApiFixture api) : IClassFixture<ApiFixture>
{
    private static readonly Uri _path = new("/api/admin/banners", UriKind.Relative);
    private static readonly byte[] _image = [0xff, 0xd8, 0xff, 0, 0, 0, 0, 0, 0, 0, 0, 0];

    private static SaveBannerRequest Request()
    {
        var now = DateTimeOffset.UtcNow;
        return new(new("Vi", null, "/vi/"), new("En", "Today", "/en/"), now.AddHours(-1), now.AddHours(1), 1, true);
    }

    [Theory]
    [InlineData("//evil.com")]
    [InlineData("https://evil.com")]
    [InlineData("/en/")]
    [InlineData("/vi/a//b")]
    [InlineData("/vi/a:b")]
    [InlineData("/vi/a b")]
    [InlineData("/vi/a\\b")]
    public void RefusesUnsafeLinks(string link) => Assert.False(BannerTranslation.IsValidLink(Language.Vi, link));

    [Fact]
    public void ChecksLengthAndScheduleBoundaries()
    {
        Assert.True(BannerTranslation.IsValidLink(Language.En, null));
        Assert.True(BannerTranslation.IsValidLink(Language.Vi, "/vi/" + new string('a', 296)));
        Assert.False(BannerTranslation.IsValidLink(Language.Vi, "/vi/" + new string('a', 297)));
        var now = DateTimeOffset.UtcNow;
        var banner = new Banner { IsActive = true, StartAt = now, EndAt = now.AddHours(1) };
        Assert.Equal(BannerStatus.Upcoming, banner.StatusAt(now.AddTicks(-1)));
        Assert.Equal(BannerStatus.Running, banner.StatusAt(now));
        Assert.Equal(BannerStatus.Ended, banner.StatusAt(banner.EndAt));
        banner.IsActive = false;
        Assert.Equal(BannerStatus.Off, banner.StatusAt(now));
    }

    [Fact]
    public async Task ValidatesFieldsAndRequiresCurrentVersionAsync()
    {
        foreach (var role in new[] { RoleNames.Sales, RoleNames.Warehouse })
        {
            using var staff = await api.CreateSignedInClientAsync(role);
            using var forbidden = await staff.GetAsync(_path);
            Assert.Equal(HttpStatusCode.Forbidden, forbidden.StatusCode);
        }
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        var body = Request();
        using var invalid = await client.PostAsJsonAsync(_path, body with { Vi = new(" ", null, null), En = new(new string('b', 61), new string('a', 81), null), SortOrder = 1000 });
        Assert.Equal(HttpStatusCode.BadRequest, invalid.StatusCode);
        var fields = (await invalid.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        foreach (var field in new[] { "vi.title", "en.title", "en.subtitle", "sortOrder" }) Assert.True(fields.TryGetProperty(field, out _));
        using var invalidTime = await client.PostAsJsonAsync(_path, body with { EndAt = body.StartAt, En = new("English", null, "/vi/a") });
        Assert.Equal(HttpStatusCode.BadRequest, invalidTime.StatusCode);
        var errors = (await invalidTime.Content.ReadFromJsonAsync<JsonElement>()).GetProperty("errors");
        Assert.True(errors.TryGetProperty("endAt", out _));
        Assert.True(errors.TryGetProperty("en.linkPath", out _));
        using var created = await client.PostAsJsonAsync(_path, body);
        Assert.Equal(HttpStatusCode.Created, created.StatusCode);
        var path = created.Headers.Location!;
        var detail = await client.GetFromJsonAsync<JsonElement>(path);
        var update = body with { Version = detail.GetProperty("version").GetBytesFromBase64(), Vi = new("Edited", null, null) };
        using var saved = await client.PutAsJsonAsync(path, update);
        Assert.Equal(HttpStatusCode.OK, saved.StatusCode);
        using var stale = await client.PutAsJsonAsync(path, update);
        Assert.Equal(HttpStatusCode.PreconditionFailed, stale.StatusCode);
    }

    private static async Task<JsonElement> UploadAsync(HttpClient client, Uri path, string kind, byte[] bytes, HttpStatusCode expected = HttpStatusCode.OK)
    {
        using var form = new MultipartFormDataContent();
        form.Add(new ByteArrayContent(bytes), "file", "test.png");
        using var response = await client.PutAsync(new Uri($"{path}/image?kind={kind}", UriKind.Relative), form);
        Assert.Equal(expected, response.StatusCode);
        return await response.Content.ReadFromJsonAsync<JsonElement>();
    }

    [Fact]
    public async Task ChecksImageContentAndCleansUpFilesAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        using var created = await client.PostAsJsonAsync(_path, Request());
        var path = created.Headers.Location!;
        foreach (var bytes in new[] { "bad"u8.ToArray(), new byte[FileRules.MaxImageBytes + 1] })
        {
            var error = await UploadAsync(client, path, "desktop", bytes, HttpStatusCode.BadRequest);
            Assert.True(error.GetProperty("errors").TryGetProperty("file", out _));
        }
        var first = await UploadAsync(client, path, "desktop", _image);
        var old = first.GetProperty("imageUrl").GetString()!;
        Assert.StartsWith("/api/files/images/", old);
        Assert.EndsWith(".jpg", old);
        Assert.Equal(_image, await client.GetByteArrayAsync(new Uri(old, UriKind.Relative)));
        await UploadAsync(client, path, "desktop", _image);
        await AssertGoneAsync(old);
        var phone = await UploadAsync(client, path, "mobile", _image);
        using var removed = await client.DeleteAsync(new Uri($"{path}/image?kind=mobile", UriKind.Relative));
        Assert.Equal(HttpStatusCode.OK, removed.StatusCode);
        await AssertGoneAsync(phone.GetProperty("mobileImageUrl").GetString()!);
        using var refused = await client.DeleteAsync(new Uri($"{path}/image?kind=desktop", UriKind.Relative));
        Assert.Equal(HttpStatusCode.BadRequest, refused.StatusCode);
        var both = await UploadAsync(client, path, "mobile", _image);
        using var deleted = await client.DeleteAsync(path);
        Assert.Equal(HttpStatusCode.NoContent, deleted.StatusCode);
        await AssertGoneAsync(both.GetProperty("imageUrl").GetString()!);
        await AssertGoneAsync(both.GetProperty("mobileImageUrl").GetString()!);
        async Task AssertGoneAsync(string url)
        {
            using var response = await client.GetAsync(new Uri(url, UriKind.Relative));
            Assert.Equal(HttpStatusCode.NotFound, response.StatusCode);
        }
    }

    [Fact]
    public async Task PublicListSelectsFiveVisibleBannersInOrderAsync()
    {
        using var client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        using var guest = api.CreateHttpsClient();
        var body = Request();
        for (int i = 0; i < 10; i++)
        {
            var request = body with
            {
                Vi = new($"V{i}", null, null),
                En = new($"E{i}", null, "/en/"),
                IsActive = i != 0,
                StartAt = i == 1 ? body.StartAt.AddMinutes(90) : body.StartAt.AddMinutes(-i),
                EndAt = i == 2 ? body.EndAt.AddMinutes(-90) : body.EndAt,
                SortOrder = i < 4 ? 0 : i / 2
            };
            using var created = await client.PostAsJsonAsync(_path, request);
            Assert.Equal(HttpStatusCode.Created, created.StatusCode);
            if (i != 3) await UploadAsync(client, created.Headers.Location!, "desktop", _image);
        }
        int[] expected = [5, 4, 7, 6, 9];
        foreach (var language in new[] { "vi", "en" })
        {
            var rows = await guest.GetFromJsonAsync<PublicBanner[]>(new Uri($"/api/banners?language={language}", UriKind.Relative));
            var prefix = language == "vi" ? "V" : "E";
            Assert.Equal(expected.Select(i => prefix + i), rows!.Select(row => row.Title));
        }
    }
}
