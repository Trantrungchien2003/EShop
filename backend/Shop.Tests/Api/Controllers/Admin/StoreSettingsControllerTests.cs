using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Stores;
using Shop.Application.Users;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers.Admin;

public class StoreSettingsControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly Uri _adminPath = new("/api/admin/store", UriKind.Relative);

    private static readonly Uri _publicPath = new("/api/store", UriKind.Relative);

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web);

    private static readonly string[] _allSettingsFields =
    [
        "storeName",
        "addressVi",
        "addressEn",
        "phone",
        "zaloPhone",
        "whatsAppPhone",
        "email",
        "taxCode",
        "notificationEmail",
        "bankBin",
        "bankName",
        "bankAccountNumber",
        "bankAccountName",
    ];

    private HttpClient _anonymous = null!;

    private HttpClient _administrator = null!;

    public async Task InitializeAsync()
    {
        _anonymous = api.CreateHttpsClient();
        _administrator = await api.CreateSignedInClientAsync(RoleNames.Administrator);
    }

    public Task DisposeAsync()
    {
        _anonymous.Dispose();
        _administrator.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task UnconfiguredStoreReturnsNullFieldsAndDoesNotAcceptBankTransferAsync()
    {
        await DeleteStoreSettingsRowAsync();

        var contact = await _anonymous.GetFromJsonAsync<StoreContactDto>(_publicPath);
        var admin = await _administrator.GetFromJsonAsync<StoreSettingsDto>(_adminPath);

        Assert.Equal(
            new StoreContactDto(null, new StoreAddressDto(null, null), null, null, null, null, null, false),
            contact);
        Assert.Equal(new StoreSettingsDto(), admin);
    }

    [Fact]
    public async Task AdministratorCanSaveNormalizeAndClearSettingsWhilePublicContactNeverContainsBankDataAsync()
    {
        var input = new StoreSettingsDto(
            StoreName: "  EShop POS  ",
            AddressVi: "  123 Phố Huế, Hà Nội  ",
            AddressEn: "  123 Pho Hue, Hanoi  ",
            Phone: "+84 912 345 678",
            ZaloPhone: "84 987 654 321",
            WhatsAppPhone: "+1 (202) 555-0123",
            Email: "  sales@eshop.vn  ",
            TaxCode: "  0123456789-001  ",
            NotificationEmail: "  alerts@eshop.vn  ",
            BankBin: " 970436 ",
            BankName: "  Vietcombank  ",
            BankAccountNumber: "  0123456789ABC  ",
            BankAccountName: "  cong ty tnhh eshop  ");

        using (var save = await _administrator.PutAsJsonAsync(_adminPath, input))
        {
            Assert.Equal(HttpStatusCode.NoContent, save.StatusCode);
        }

        var saved = await _administrator.GetFromJsonAsync<StoreSettingsDto>(_adminPath);
        Assert.Equal(
            new StoreSettingsDto(
                StoreName: "EShop POS",
                AddressVi: "123 Phố Huế, Hà Nội",
                AddressEn: "123 Pho Hue, Hanoi",
                Phone: "0912345678",
                ZaloPhone: "0987654321",
                WhatsAppPhone: "+12025550123",
                Email: "sales@eshop.vn",
                TaxCode: "0123456789-001",
                NotificationEmail: "alerts@eshop.vn",
                BankBin: "970436",
                BankName: "Vietcombank",
                BankAccountNumber: "0123456789ABC",
                BankAccountName: "CONG TY TNHH ESHOP"),
            saved);

        using (var publicResponse = await _anonymous.GetAsync(_publicPath))
        {
            publicResponse.EnsureSuccessStatusCode();
            var rawJson = await publicResponse.Content.ReadAsStringAsync();

            Assert.DoesNotContain("bankBin", rawJson, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain("bankName", rawJson, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain("bankAccount", rawJson, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain("notificationEmail", rawJson, StringComparison.OrdinalIgnoreCase);
            Assert.DoesNotContain("970436", rawJson, StringComparison.Ordinal);
            Assert.DoesNotContain("Vietcombank", rawJson, StringComparison.Ordinal);
            Assert.DoesNotContain("0123456789ABC", rawJson, StringComparison.Ordinal);
            Assert.DoesNotContain("CONG TY TNHH ESHOP", rawJson, StringComparison.Ordinal);
            Assert.DoesNotContain("alerts@eshop.vn", rawJson, StringComparison.Ordinal);

            var contact = JsonSerializer.Deserialize<StoreContactDto>(rawJson, _jsonOptions);
            Assert.Equal(
                new StoreContactDto(
                    "EShop POS",
                    new StoreAddressDto("123 Phố Huế, Hà Nội", "123 Pho Hue, Hanoi"),
                    "0912345678",
                    "0987654321",
                    "+12025550123",
                    "sales@eshop.vn",
                    "0123456789-001",
                    true),
                contact);
        }

        // Blank text clears optional fields, including removing the bank account.
        using (var clear = await _administrator.PutAsJsonAsync(
            _adminPath,
            new StoreSettingsDto(
                StoreName: "   ",
                TaxCode: "0123456789",
                BankBin: "  ",
                BankName: "",
                BankAccountNumber: null,
                BankAccountName: " ")))
        {
            Assert.Equal(HttpStatusCode.NoContent, clear.StatusCode);
        }

        var afterClear = await _anonymous.GetFromJsonAsync<StoreContactDto>(_publicPath);
        Assert.NotNull(afterClear);
        Assert.Null(afterClear.StoreName);
        Assert.Equal("0123456789", afterClear.TaxCode);
        Assert.False(afterClear.AcceptsBankTransfer);
    }

    [Fact]
    public async Task PartialBankConfigurationReportsEveryMissingBankFieldAsync()
    {
        var partial = new StoreSettingsDto(BankBin: "970436", BankName: "   ");

        using var response = await _administrator.PutAsJsonAsync(_adminPath, partial);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errorKeys = await ReadErrorKeysAsync(response);
        Assert.DoesNotContain("bankBin", errorKeys);
        Assert.Contains("bankName", errorKeys);
        Assert.Contains("bankAccountNumber", errorKeys);
        Assert.Contains("bankAccountName", errorKeys);
    }

    [Fact]
    public async Task InvalidSettingsValuesAreRejectedUnderTheirFieldNamesAsync()
    {
        var invalid = new StoreSettingsDto(
            StoreName: new string('a', 101),
            AddressVi: new string('b', 301),
            AddressEn: new string('c', 301),
            Phone: "12345",
            ZaloPhone: "not-a-phone",
            WhatsAppPhone: "+012345678",
            Email: "not-an-email",
            TaxCode: "0123456789-12",
            NotificationEmail: "bad@",
            BankBin: "9704",
            BankName: new string('d', 101),
            BankAccountNumber: "12-3456",
            BankAccountName: new string('e', 101));

        using var response = await _administrator.PutAsJsonAsync(_adminPath, invalid);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        var errorKeys = await ReadErrorKeysAsync(response);
        Assert.All(_allSettingsFields, field => Assert.Contains(field, errorKeys));
    }

    [Theory]
    [InlineData(RoleNames.Sales)]
    [InlineData(RoleNames.Warehouse)]
    public async Task SalesAndWarehouseAreForbiddenFromAdminStoreSettingsAsync(string role)
    {
        using var client = await api.CreateSignedInClientAsync(role);

        using var read = await client.GetAsync(_adminPath);
        using var write = await client.PutAsJsonAsync(_adminPath, new StoreSettingsDto(StoreName: "Test"));

        Assert.Equal(HttpStatusCode.Forbidden, read.StatusCode);
        Assert.Equal(HttpStatusCode.Forbidden, write.StatusCode);
    }

    [Fact]
    public async Task AnonymousClientsCannotAccessAdminStoreSettingsAsync()
    {
        using var read = await _anonymous.GetAsync(_adminPath);
        using var write = await _anonymous.PutAsJsonAsync(_adminPath, new StoreSettingsDto());

        Assert.Equal(HttpStatusCode.Unauthorized, read.StatusCode);
        Assert.Equal(HttpStatusCode.Unauthorized, write.StatusCode);
    }

    private static async Task<HashSet<string>> ReadErrorKeysAsync(HttpResponseMessage response)
    {
        using var document = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        return document.RootElement
            .GetProperty("errors")
            .EnumerateObject()
            .Select(property => property.Name)
            .ToHashSet(StringComparer.Ordinal);
    }

    private async Task DeleteStoreSettingsRowAsync()
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        await context.StoreSettings.ExecuteDeleteAsync();
    }
}
