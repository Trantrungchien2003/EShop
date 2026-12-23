using System.Net;
using System.Net.Http.Json;
using System.Text;
using System.Text.Json;
using System.Text.Json.Serialization;
using ClosedXML.Excel;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Files;
using Shop.Application.ProductImports;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Domain.Products;
using Shop.Domain.Stock;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Controllers.Admin;

public class ProductImportsControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private const string Path = "/api/admin/products/import";

    private const string NewHeader =
        "SKU *,Tên tiếng Việt *,Tên tiếng Anh *,Danh mục *,Thương hiệu *,Giá VND,Giá USD";

    private static readonly JsonSerializerOptions _json = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private static int _lastNumber;

    private readonly string _id = $"{Interlocked.Increment(ref _lastNumber)}";

    private HttpClient _client = null!;

    // Every test has its own category and brand, because they share the database.
    private string Category => $"Máy in {_id}";

    private string Brand => $"OCOM {_id}";

    public async Task InitializeAsync()
    {
        _client = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        context.Brands.Add(new Brand { Name = Brand, Slug = $"ocom-{_id}" });
        context.Categories.Add(new Category
        {
            Translations =
            {
                new CategoryTranslation { Language = Language.Vi, Name = Category, Slug = $"nhom-{_id}" },
                new CategoryTranslation { Language = Language.En, Name = $"Printers {_id}", Slug = $"group-{_id}" },
            },
        });
        await context.SaveChangesAsync();
    }

    public Task DisposeAsync()
    {
        _client.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task CsvRowsBecomeProductsAsync()
    {
        var csv = $"""
            {NewHeader},Tồn kho,Cổng kết nối,Mô tả tiếng Việt
            IMP{_id}-A,Máy in đơn {_id},Order printer {_id},may in {_id},ocom-{_id},1.290.000,"52,5",7,"USB, LAN","Dòng 1
            dòng 2"
            """;

        var preview = await PreviewAsync(csv);
        Assert.Null(await FindAsync($"IMP{_id}-A"));
        var result = await ImportAsync(csv);

        Assert.Equal((1, 0, 0, 0), CountsOf(preview));
        Assert.Equal(JsonSerializer.Serialize(preview), JsonSerializer.Serialize(result));
        var product = (await FindAsync($"IMP{_id}-A"))!;
        Assert.Equal((1_290_000m, 52.5m), (product.PriceVnd, product.PriceUsd));
        Assert.Equal((7, 12, false, true), (product.Stock, product.WarrantyMonths, product.IsQuoteOnly, product.IsActive));
        Assert.Equal(["USB", "LAN"], product.Specs["connectivity"]);
        Assert.Equal(new($"Máy in đơn {_id}", $"may-in-don-{_id}", "Dòng 1\ndòng 2"), product.Vi);
        Assert.Equal($"order-printer-{_id}", product.En.Slug);
    }

    [Fact]
    public async Task ImportRecordsCorrectionsAndSkipsChangesToSerialStockAsync()
    {
        var sku = $"IMP{_id}-STOCK";
        var create = $"{NewHeader},Tồn kho\n{sku},Máy {_id},Printer {_id},{Category},{Brand},100000,5,9";
        await ImportAsync(create);
        var product = await FindAsync(sku);
        Assert.NotNull(product);
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        await context.Products.Where(item => item.Id == product.Id)
            .ExecuteUpdateAsync(change => change.SetProperty(item => item.LowStockLevel, 4));
        var update = $"SKU,Tồn kho\n{sku},0";
        Assert.Equal(1, (await PreviewAsync(update)).UpdatedCount);
        Assert.Equal(1, (await ImportAsync(update)).UpdatedCount);

        Assert.Equal(4, await context.Products.Where(item => item.Id == product.Id).Select(item => item.LowStockLevel).SingleAsync());
        await context.Products.Where(item => item.Id == product.Id)
            .ExecuteUpdateAsync(change => change.SetProperty(item => item.TracksSerials, true));
        var rejected = $"SKU,Tồn kho\n{sku},4";
        foreach (var result in new[] { await PreviewAsync(rejected), await ImportAsync(rejected) })
        {
            Assert.Equal(1, result.InvalidCount);
            Assert.Equal(ProductImportErrorCode.StockTracksSerials, Assert.Single(Assert.Single(result.Rows).Errors).Code);
        }

        Assert.Equal(1, (await ImportAsync(update)).UnchangedCount);
        Assert.Equal(1, (await ImportAsync($"SKU,Mô tả tiếng Việt\n{sku},New description")).UpdatedCount);
        Assert.True((await FindAsync(sku))!.TracksSerials);
        var movements = await context.StockMovements.Where(item => item.ProductId == product.Id)
            .OrderBy(item => item.Id).ToListAsync();
        var email = ApiFixture.EmailFor(RoleNames.Administrator);
        var userId = await context.Users.Where(user => user.Email == email).Select(user => user.Id).SingleAsync();
        Assert.Equal([9, -9], movements.Select(item => item.Quantity));
        Assert.Equal([9, 0], movements.Select(item => item.StockAfter));
        Assert.Equal((await FindAsync(sku))!.Stock, movements.Sum(item => item.Quantity));
        Assert.All(movements, item =>
        {
            Assert.Equal(StockMovementKind.Correction, item.Kind);
            Assert.Equal(userId, item.UserId);
        });
    }

    [Fact]
    public async Task ExcelRowsBecomeProductsAsync()
    {
        using var workbook = new XLWorkbook();
        var sheet = workbook.AddWorksheet("Bảng giá");
        foreach (var (index, header) in NewHeader.Split(',').Append("Tồn kho").Append("Chỉ báo giá").Index())
        {
            sheet.Cell(1, index + 1).Value = header;
        }

        // Row 2 stays blank. The SKU is a number shown with zeros in front.
        sheet.Cell(3, 1).Value = 7000 + int.Parse(_id, System.Globalization.CultureInfo.InvariantCulture);
        sheet.Cell(3, 1).Style.NumberFormat.Format = "00000000";
        sheet.Cell(3, 2).Value = $"Máy Excel {_id}";
        sheet.Cell(3, 3).Value = $"Excel printer {_id}";
        sheet.Cell(3, 4).Value = Category;
        sheet.Cell(3, 5).Value = Brand;
        sheet.Cell(3, 6).Value = 1_290_000;
        sheet.Cell(3, 6).Style.NumberFormat.Format = "#,##0";
        sheet.Cell(3, 7).Value = 52.99;
        sheet.Cell(3, 8).FormulaA1 = "5+6";
        workbook.RecalculateAllFormulas();
        using var file = new MemoryStream();
        workbook.SaveAs(file, new SaveOptions { EvaluateFormulasBeforeSaving = true });

        var result = await ImportAsync(file.ToArray(), "bang-gia.xlsx");

        var row = Assert.Single(result.Rows);
        Assert.Equal((3, ProductImportAction.Create), (row.Number, row.Action));
        Assert.StartsWith("0000", row.Sku, StringComparison.Ordinal);
        var product = (await FindAsync(row.Sku))!;
        Assert.Equal((1_290_000m, 52.99m, 11), (product.PriceVnd, product.PriceUsd, product.Stock));
    }

    [Fact]
    public async Task ImportPreservesTiersAndRejectsIncompatiblePricesAsync()
    {
        var sku = $"IMP{_id}-TIER";
        await ImportAsync($"{NewHeader}\n{sku},Máy T {_id},Printer T {_id},{Category},{Brand},1000000,40");
        await using (var scope = api.Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
            var product = await context.Products.SingleAsync(item => item.Sku == sku);
            product.PriceTiers.Add(new ProductPriceTier { CurrencyCode = CurrencyCode.Vnd, MinQuantity = 5, Price = 800000 });
            product.ResellerPrices.Add(new ProductResellerPrice { CurrencyCode = CurrencyCode.Vnd, Level = 2, Price = 850000 });
            await context.SaveChangesAsync();
        }

        Assert.Equal(1, (await ImportAsync($"SKU,Giá VND\n{sku},900000")).UpdatedCount);
        Assert.Equal(0, (await ImportAsync($"SKU,Giá VND\n{sku},700000")).UpdatedCount);
        Assert.Equal(0, (await ImportAsync($"SKU,Giá VND\n{sku},825000")).UpdatedCount);
        var saved = (await FindAsync(sku))!;
        Assert.Equal(900000, saved.PriceVnd);
        Assert.Equal(new ProductPriceTierDto(CurrencyCode.Vnd, 5, 800000), Assert.Single(saved.PriceTiers));
        Assert.Equal(new ProductResellerPriceDto(CurrencyCode.Vnd, 2, 850000), Assert.Single(saved.ResellerPrices));
    }

    [Fact]
    public async Task ExistingSkuIsUpdatedAndNotDuplicatedAsync()
    {
        var sku = $"IMP{_id}-B";
        await ImportAsync($"{NewHeader},Tồn kho\n{sku},Máy B {_id},Printer B {_id},{Category},{Brand},1000000,40,9");
        var before = (await FindAsync(sku))!;

        var result = await ImportAsync($"SKU,Giá VND,Tồn kho\n{sku.ToLowerInvariant()},990000,");

        Assert.Equal((0, 1, 0, 0), CountsOf(result));
        Assert.Equal(
            [new ProductImportChangeDto("Giá VND", "1.000.000 ₫", "990.000 ₫")], Assert.Single(result.Rows).Changes);
        var after = (await FindAsync(sku))!;
        Assert.Equal((before.Id, sku, 990_000m, 40m, 9), (after.Id, after.Sku, after.PriceVnd, after.PriceUsd, after.Stock));
        Assert.Equal((before.Vi, before.En), (after.Vi, after.En));
        Assert.NotEqual(before.Version, after.Version);
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        Assert.Equal(1, await context.Products.CountAsync(product => product.Sku == sku));

        var again = await ImportAsync($"SKU,Giá VND\n{sku},990000");

        Assert.Equal((0, 0, 1, 0), CountsOf(again));
        Assert.Equal(after.Version, (await FindAsync(sku))!.Version);
    }

    [Fact]
    public async Task ImportHandlesVideoAndCompatibilityAndPreservesThemWhenOmittedOrBlankAsync()
    {
        var sku = $"IMP{_id}-VID";
        var createCsv = $"""
            {NewHeader},Video YouTube,Thiết bị tương thích tiếng Việt,Thiết bị tương thích tiếng Anh
            {sku},Máy Video {_id},Video Printer {_id},{Category},{Brand},1000000,40,https://youtu.be/dQw4w9WgXcQ,"Windows 10
            KiotViet","Windows 10
            POS App"
            """;

        var createdResult = await ImportAsync(createCsv);
        Assert.Equal((1, 0, 0, 0), CountsOf(createdResult));
        var created = (await FindAsync(sku))!;
        Assert.Equal("https://www.youtube.com/watch?v=dQw4w9WgXcQ", created.VideoUrl);
        Assert.Equal("Windows 10\nKiotViet", created.Vi.Compatibility);
        Assert.Equal("Windows 10\nPOS App", created.En.Compatibility);

        // Existing file without the new columns must keep the stored values.
        var withoutNewColumns = await ImportAsync($"SKU,Giá VND\n{sku},1100000");
        Assert.Equal((0, 1, 0, 0), CountsOf(withoutNewColumns));
        var afterPriceOnly = (await FindAsync(sku))!;
        Assert.Equal("https://www.youtube.com/watch?v=dQw4w9WgXcQ", afterPriceOnly.VideoUrl);
        Assert.Equal("Windows 10\nKiotViet", afterPriceOnly.Vi.Compatibility);
        Assert.Equal("Windows 10\nPOS App", afterPriceOnly.En.Compatibility);

        // Blank cells in the new columns also keep the stored values.
        var blankCells = await ImportAsync(
            $"SKU,Video YouTube,Thiết bị tương thích tiếng Việt,Thiết bị tương thích tiếng Anh\n{sku},,,");
        Assert.Equal((0, 0, 1, 0), CountsOf(blankCells));

        // Same video in another YouTube URL format is unchanged.
        var sameVideo = await ImportAsync($"SKU,Video YouTube\n{sku},https://www.youtube.com/shorts/dQw4w9WgXcQ");
        Assert.Equal((0, 0, 1, 0), CountsOf(sameVideo));

        // Invalid video URL is rejected with InvalidVideoUrl.
        var badVideo = await ImportAsync($"SKU,Video YouTube\n{sku},https://vimeo.com/123456");
        Assert.Equal((0, 0, 0, 1), CountsOf(badVideo));
        Assert.Equal(ProductImportErrorCode.InvalidVideoUrl, Assert.Single(Assert.Single(badVideo.Rows).Errors).Code);

        // Updating video and compatibility changes the stored values.
        var updatedResult = await ImportAsync(
            $"SKU,Video YouTube,Thiết bị tương thích tiếng Việt\n{sku},https://www.youtube.com/watch?v=a_B-1234567,iOS");
        Assert.Equal((0, 1, 0, 0), CountsOf(updatedResult));
        var updated = (await FindAsync(sku))!;
        Assert.Equal("https://www.youtube.com/watch?v=a_B-1234567", updated.VideoUrl);
        Assert.Equal("iOS", updated.Vi.Compatibility);
        Assert.Equal("Windows 10\nPOS App", updated.En.Compatibility);
    }

    [Fact]
    public async Task InvalidRowsAreReportedAndTheOthersAreSavedAsync()
    {
        var csv = $"""
            {NewHeader},Chỉ báo giá,Tồn kho,Cột lạ
            IMP{_id}-OK,Máy đúng {_id},Good {_id},{Category},{Brand},1000000,40,,5,
            IMP {_id},Máy 1 {_id},One {_id},Không có,Không có,abc,1.290,có thể,-1,
            IMP{_id}-2,,,,,,,,,ghi chú
            IMP{_id}-3,Máy 3 {_id},Three {_id},{Category},{Brand},1000000,40,Có,,
            IMP{_id}-4,Máy 4 {_id},Four {_id},{Category},{Brand},0,40,,2000000,
            ,Máy 5 {_id},Five {_id},{Category},{Brand},1000000,40,,,
            IMP{_id}-6,Máy 6 {_id},Six {_id},{Category},{Brand},1000000,40,,,
            imp{_id}-6,Máy 6 {_id},Six {_id},{Category},{Brand},2000000,40,,,
            """;

        var result = await ImportAsync(csv);

        Assert.Equal((1, 0, 0, 7), CountsOf(result));
        Assert.Equal(["Cột lạ"], result.UnknownColumns);
        Assert.Equal(
            [
                "SKU InvalidSku", "Danh mục UnknownCategory", "Thương hiệu UnknownBrand", "Giá VND InvalidNumber",
                "Giá USD InvalidNumber", "Chỉ báo giá InvalidYesNo", "Tồn kho InvalidNumber",
            ],
            ErrorsIn(3));
        Assert.Equal(
            [
                "Tên tiếng Việt Required", "Tên tiếng Anh Required", "Danh mục Required", "Thương hiệu Required",
                "Giá VND Required", "Giá USD Required",
            ],
            ErrorsIn(4));
        Assert.Equal(["Giá VND PriceNotAllowed", "Giá USD PriceNotAllowed"], ErrorsIn(5));
        Assert.Equal(["Giá VND InvalidPrice", "Tồn kho OutOfRange"], ErrorsIn(6));
        Assert.Equal(["SKU Required"], ErrorsIn(7));
        Assert.Equal(["SKU RepeatedSku"], ErrorsIn(8));
        Assert.Equal(["SKU RepeatedSku"], ErrorsIn(9));
        Assert.NotNull(await FindAsync($"IMP{_id}-OK"));
        Assert.Null(await FindAsync($"IMP{_id}-6"));

        IEnumerable<string> ErrorsIn(int number) =>
            result.Rows.Single(row => row.Number == number).Errors.Select(error => $"{error.Column} {error.Code}");
    }

    [Fact]
    public async Task ReservedSlugsAreRejectedInEitherLanguageAsync()
    {
        var csv = $"""
            {NewHeader},Đường dẫn tiếng Việt,Đường dẫn tiếng Anh
            IMP{_id}-VI,Máy A {_id},Printer A {_id},{Category},{Brand},1000000,40,compare,
            IMP{_id}-EN,Máy B {_id},Printer B {_id},{Category},{Brand},1000000,40,,best-sellers
            IMP{_id}-CASE,Máy C {_id},Printer C {_id},{Category},{Brand},1000000,40,,Filters
            """;

        var result = await ImportAsync(csv);

        Assert.Equal((0, 0, 0, 3), CountsOf(result));
        Assert.Equal(
            ["Đường dẫn tiếng Việt", "Đường dẫn tiếng Anh", "Đường dẫn tiếng Anh"],
            result.Rows.Select(row => Assert.Single(row.Errors).Column));
        foreach (var row in result.Rows)
        {
            Assert.Equal(ProductImportErrorCode.SlugReserved, row.Errors[0].Code);
            Assert.Null(await FindAsync(row.Sku));
        }
    }

    [Fact]
    public async Task EqualNamesGetDifferentSlugsAsync()
    {
        string RowFor(string sku, string slug) =>
            $"{sku},Máy trùng {_id},Same {_id},{Category},{Brand},1000000,40,{slug}";

        var result = await ImportAsync(
            $"{NewHeader},Đường dẫn tiếng Việt\n{RowFor($"S{_id}-1", "")}\n{RowFor($"S{_id}-2", "")}\n"
            + RowFor($"S{_id}-3", $"may-trung-{_id}"));

        Assert.Equal((2, 0, 0, 1), CountsOf(result));
        Assert.Equal($"may-trung-{_id}", (await FindAsync($"S{_id}-1"))!.Vi.Slug);
        Assert.Equal($"s{_id}-2-may-trung-{_id}", (await FindAsync($"S{_id}-2"))!.Vi.Slug);
        Assert.Equal(ProductImportErrorCode.SlugTaken, Assert.Single(result.Rows[2].Errors).Code);
    }

    [Fact]
    public async Task ProductCanBecomeQuoteOnlyUnlessItHasASaleAsync()
    {
        var sku = $"IMP{_id}-Q";
        await ImportAsync($"{NewHeader}\n{sku},Máy Q {_id},Printer Q {_id},{Category},{Brand},1000000,40");
        await using (var scope = api.Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
            var product = await context.Products.SingleAsync(item => item.Sku == sku);
            product.Discounts.Add(new ProductDiscount
            {
                Percent = 10,
                StartAt = DateTimeOffset.UtcNow.AddDays(1),
                EndAt = DateTimeOffset.UtcNow.AddDays(2),
            });
            await context.SaveChangesAsync();
        }

        var refused = await ImportAsync($"SKU,Chỉ báo giá\n{sku},Có");
        Assert.Equal(ProductImportErrorCode.OnSale, Assert.Single(Assert.Single(refused.Rows).Errors).Code);

        await using (var scope = api.Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
            await context.ProductDiscounts.ExecuteDeleteAsync();
        }

        var accepted = await ImportAsync($"SKU,Chỉ báo giá\n{sku},Có");

        Assert.Equal(["Giá VND", "Giá USD", "Chỉ báo giá"], Assert.Single(accepted.Rows).Changes.Select(change => change.Column));
        var saved = (await FindAsync(sku))!;
        Assert.Equal((true, null, null), (saved.IsQuoteOnly, saved.PriceVnd, saved.PriceUsd));
    }

    [Fact]
    public async Task UnusableFilesAreExplainedAsync()
    {
        Assert.Equal(ProductImportFileProblem.NoRows, (await PreviewAsync("")).Problem);
        Assert.Equal(ProductImportFileProblem.NoRows, (await PreviewAsync("SKU,Giá VND\n,\n")).Problem);
        Assert.Equal(ProductImportFileProblem.NoSkuColumn, (await PreviewAsync("Mã,Giá VND\nA,1")).Problem);
        Assert.Equal(ProductImportFileProblem.RepeatedColumn, (await PreviewAsync("SKU,Giá VND,gia vnd\nA,1,2")).Problem);
        Assert.Equal(ProductImportFileProblem.Unreadable, (await PreviewAsync("SKU,\"Giá\nA,1")).Problem);
        Assert.Equal(
            ProductImportFileProblem.TooManyRows,
            (await PreviewAsync("SKU\n" + string.Join('\n', Enumerable.Range(1, ProductImportService.MaxRows + 1)))).Problem);
        Assert.Equal(
            ProductImportFileProblem.NotUtf8,
            (await SendAsync($"{Path}/preview", Encoding.Latin1.GetBytes("SKU,Giá VND\nA,1"), "a.csv")).Problem);
        Assert.Equal(
            ProductImportFileProblem.Unreadable,
            (await SendAsync($"{Path}/preview", "PK\u0003\u0004 not a workbook"u8.ToArray(), "a.xlsx")).Problem);

        // As Excel saves "Unicode Text".
        var utf16 = Encoding.Unicode.GetPreamble().Concat(Encoding.Unicode.GetBytes("SKU\tGiá VND\nA\t1")).ToArray();
        Assert.Null((await SendAsync($"{Path}/preview", utf16, "a.csv")).Problem);
    }

    [Fact]
    public async Task TemplateCanBeFilledInAndImportedAsync()
    {
        using var response = await _client.GetAsync(ToUri($"{Path}/template"));
        Assert.Equal("mau-nhap-san-pham.xlsx", response.Content.Headers.ContentDisposition?.FileName);
        var template = await response.Content.ReadAsByteArrayAsync();
        Assert.Equal(
            ProductImportFileProblem.NoRows, (await SendAsync($"{Path}/preview", template, "mau.xlsx")).Problem);

        using var workbook = new XLWorkbook(new MemoryStream(template));
        var sheet = workbook.Worksheet(1);
        var columns = sheet.Row(1).CellsUsed().ToDictionary(cell => cell.GetText(), cell => cell.Address.ColumnNumber);
        Assert.Equal(ProductImportColumns.All.Count, columns.Count);
        Assert.Contains(Category, workbook.Worksheet(3).Column(1).CellsUsed().Select(cell => cell.GetText()));
        sheet.Cell(2, columns["SKU *"]).Value = $"T{_id}";
        sheet.Cell(2, columns["Tên tiếng Việt *"]).Value = $"Máy mẫu {_id}";
        sheet.Cell(2, columns["Tên tiếng Anh *"]).Value = $"Template {_id}";
        sheet.Cell(2, columns["Danh mục *"]).Value = Category;
        sheet.Cell(2, columns["Thương hiệu *"]).Value = Brand;
        sheet.Cell(2, columns["Chỉ báo giá"]).Value = "Có";
        using var filled = new MemoryStream();
        workbook.SaveAs(filled);

        var result = await ImportAsync(filled.ToArray(), "mau.xlsx");

        Assert.Empty(result.UnknownColumns);
        Assert.Equal((1, 0, 0, 0), CountsOf(result));
        Assert.True((await FindAsync($"T{_id}"))!.IsQuoteOnly);
    }

    [Theory]
    [InlineData(null, HttpStatusCode.Unauthorized)]
    [InlineData(RoleNames.Sales, HttpStatusCode.Forbidden)]
    [InlineData(RoleNames.Warehouse, HttpStatusCode.Forbidden)]
    public async Task OnlyAdministratorsImportAsync(string? role, HttpStatusCode expected)
    {
        using var client = role is null ? api.CreateHttpsClient() : await api.CreateSignedInClientAsync(role);
        using var form = new MultipartFormDataContent { { new ByteArrayContent("SKU"u8.ToArray()), "file", "a.csv" } };

        using var template = await client.GetAsync(ToUri($"{Path}/template"));
        using var import = await client.PostAsync(ToUri(Path), form);

        Assert.Equal((expected, expected), (template.StatusCode, import.StatusCode));
    }

    [Fact]
    public async Task TooLargeFilesAreRefusedAsync()
    {
        using var form = new MultipartFormDataContent
        {
            { new ByteArrayContent(new byte[FileRules.MaxImportBytes + 1]), "file", "a.csv" },
        };

        using var response = await _client.PostAsync(ToUri(Path), form);

        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
    }

    private static Uri ToUri(string path) => new(path, UriKind.Relative);

    private static (int Created, int Updated, int Unchanged, int Invalid) CountsOf(ProductImportDto result) =>
        (result.CreatedCount, result.UpdatedCount, result.UnchangedCount, result.InvalidCount);

    private Task<ProductImportDto> PreviewAsync(string csv) =>
        SendAsync($"{Path}/preview", Encoding.UTF8.GetBytes(csv), "san-pham.csv");

    private Task<ProductImportDto> ImportAsync(string csv) => ImportAsync(Encoding.UTF8.GetBytes(csv), "san-pham.csv");

    private Task<ProductImportDto> ImportAsync(byte[] content, string fileName) => SendAsync(Path, content, fileName);

    private async Task<ProductImportDto> SendAsync(string path, byte[] content, string fileName)
    {
        using var form = new MultipartFormDataContent { { new ByteArrayContent(content), "file", fileName } };
        using var response = await _client.PostAsync(ToUri(path), form);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<ProductImportDto>(_json))!;
    }

    private async Task<ProductDto?> FindAsync(string sku)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var id = await context.Products.Where(product => product.Sku == sku).Select(product => product.Id)
            .SingleOrDefaultAsync();
        return id == 0 ? null : await _client.GetFromJsonAsync<ProductDto>(ToUri($"/api/admin/products/{id}"), _json);
    }
}
