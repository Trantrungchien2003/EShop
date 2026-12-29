using System.Globalization;
using Shop.Application.Products;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Application.ProductImports;

/// <summary>The columns of an import file, in the order of the template.</summary>
public static class ProductImportColumns
{
    public const string SkuField = "sku";

    public const string CategoryField = "categoryId";

    public const string BrandField = "brandId";

    public const string PriceVndField = "priceVnd";

    public const string PriceUsdField = "priceUsd";

    public const string QuoteOnlyField = "isQuoteOnly";

    public const string ActiveField = "isActive";

    public const string VideoUrlField = "videoUrl";

    public const string Yes = "Có";

    public const string No = "Không";

    // 1.290.000 as in the rest of the admin pages.
    private static readonly NumberFormatInfo _vietnamese =
        new() { NumberGroupSeparator = ".", NumberDecimalSeparator = "," };

    public static IReadOnlyList<ProductImportColumn> All { get; } =
    [
        Text(SkuField, "SKU", "Mã sản phẩm, không trùng nhau. SKU đã có thì sản phẩm được cập nhật.", "ACH-H70",
            (request, text) => request with { Sku = text }, request => request.Sku, isRequired: true),
        Text("vi.name", "Tên tiếng Việt", "Tối đa 200 ký tự.", "Tai nghe chụp tai chống ồn ACHOEN ACH-H70",
            (request, text) => request with { Vi = request.Vi with { Name = text } },
            request => request.Vi.Name,
            isRequired: true),
        Text("en.name", "Tên tiếng Anh", "Tối đa 200 ký tự.", "ACHOEN ACH-H70 noise-cancelling over-ear headphones",
            (request, text) => request with { En = request.En with { Name = text } },
            request => request.En.Name,
            isRequired: true),
        new(CategoryField, "Danh mục", "Chọn trong danh sách. Danh mục phải có sẵn trên website.", "Tai nghe",
            (request, cell, options) =>
                options.Categories.Find(cell.Text) is { } id ? request with { CategoryId = id } : null,
            ProductImportErrorCode.UnknownCategory,
            (request, options) => options.Categories.LabelOf(request.CategoryId),
            IsRequired: true),
        new(BrandField, "Thương hiệu", "Chọn trong danh sách. Thương hiệu phải có sẵn trên website.", "ACHOEN",
            (request, cell, options) => options.Brands.Find(cell.Text) is { } id ? request with { BrandId = id } : null,
            ProductImportErrorCode.UnknownBrand,
            (request, options) => options.Brands.LabelOf(request.BrandId),
            IsRequired: true),
        new(PriceVndField, "Giá VND", "Bắt buộc, trừ sản phẩm chỉ báo giá. Không có số lẻ.", "1290000",
            (request, cell, _) =>
                ImportNumbers.ReadPrice(cell, CurrencyCode.Vnd) is { } price ? request with { PriceVnd = price } : null,
            ProductImportErrorCode.InvalidNumber,
            (request, _) => request.PriceVnd is { } price ? $"{price.ToString("#,0.##", _vietnamese)} ₫" : string.Empty),
        new(PriceUsdField, "Giá USD", "Bắt buộc, trừ sản phẩm chỉ báo giá. Không tự quy đổi từ VND.", "52.5",
            (request, cell, _) =>
                ImportNumbers.ReadPrice(cell, CurrencyCode.Usd) is { } price ? request with { PriceUsd = price } : null,
            ProductImportErrorCode.InvalidNumber,
            (request, _) => request.PriceUsd is { } price
                ? $"${price.ToString("#,0.00", CultureInfo.InvariantCulture)}"
                : string.Empty),
        YesNo(QuoteOnlyField, "Chỉ báo giá",
            "Có: không nhập giá, khách gửi yêu cầu báo giá. Sản phẩm mới bỏ trống: Không.", No,
            (request, value) => request with { IsQuoteOnly = value }, request => request.IsQuoteOnly),
        Integer("stock", "Tồn kho", "Từ 0 đến 1.000.000. Sản phẩm mới bỏ trống: 0.", "20",
            (request, value) => request with { Stock = value }, request => request.Stock),
        Integer("warrantyMonths", "Bảo hành (tháng)", "Từ 0 đến 120. Sản phẩm mới bỏ trống: 12.", "12",
            (request, value) => request with { WarrantyMonths = value }, request => request.WarrantyMonths),
        YesNo(ActiveField, "Hiển thị", "Không: khách không thấy sản phẩm. Sản phẩm mới bỏ trống: Có.", Yes,
            (request, value) => request with { IsActive = value }, request => request.IsActive),
        Text("vi.description", "Mô tả tiếng Việt", "Có thể xuống dòng bằng Alt+Enter.", string.Empty,
            (request, text) => request with { Vi = request.Vi with { Description = text } },
            request => request.Vi.Description),
        Text("en.description", "Mô tả tiếng Anh", "Có thể xuống dòng bằng Alt+Enter.", string.Empty,
            (request, text) => request with { En = request.En with { Description = text } },
            request => request.En.Description),
        Text("vi.compatibility", "Thiết bị tương thích tiếng Việt",
            "Mỗi dòng một mục, xuống dòng bằng Alt+Enter. Tối đa 5.000 ký tự.", string.Empty,
            (request, text) => request with { Vi = request.Vi with { Compatibility = text } },
            request => request.Vi.Compatibility),
        Text("en.compatibility", "Thiết bị tương thích tiếng Anh",
            "Mỗi dòng một mục, xuống dòng bằng Alt+Enter. Tối đa 5.000 ký tự.", string.Empty,
            (request, text) => request with { En = request.En with { Compatibility = text } },
            request => request.En.Compatibility),
        Text(VideoUrlField, "Video YouTube",
            "Link YouTube, ví dụ https://www.youtube.com/watch?v=dQw4w9WgXcQ", string.Empty,
            (request, text) => request with { VideoUrl = text },
            request => request.VideoUrl is { Length: > 0 } url
                ? YouTubeVideo.FindId(url) is { } id ? YouTubeVideo.ToUrl(id) : url
                : string.Empty),
        Text("vi.slug", "Đường dẫn tiếng Việt",
            "Sản phẩm mới bỏ trống: tự tạo từ tên. Đổi đường dẫn sẽ làm link cũ không mở được.",
            "may-in-hoa-don-ocom-ocpp-80a",
            (request, text) => request with { Vi = request.Vi with { Slug = text } }, request => request.Vi.Slug),
        Text("en.slug", "Đường dẫn tiếng Anh",
            "Sản phẩm mới bỏ trống: tự tạo từ tên. Đổi đường dẫn sẽ làm link cũ không mở được.",
            "ocom-ocpp-80a-receipt-printer",
            (request, text) => request with { En = request.En with { Slug = text } }, request => request.En.Slug),
        .. SpecHeaders.All.OrderBy(spec => spec.Key, StringComparer.Ordinal).Select(spec => Spec(spec.Key, spec.Value)),
    ];

    private static ProductImportColumn Text(
        string field,
        string header,
        string help,
        string example,
        Func<SaveProductRequest, string, SaveProductRequest> write,
        Func<SaveProductRequest, string> show,
        bool isRequired = false) =>
        new(field, header, help, example,
            (request, cell, _) => write(request, cell.Text),
            ProductImportErrorCode.UnreadableCell,
            (request, _) => show(request),
            isRequired);

    private static ProductImportColumn Integer(
        string field,
        string header,
        string help,
        string example,
        Func<SaveProductRequest, int, SaveProductRequest> write,
        Func<SaveProductRequest, int> show) =>
        new(field, header, help, example,
            (request, cell, _) => ImportNumbers.ReadInteger(cell) is { } value ? write(request, value) : null,
            ProductImportErrorCode.InvalidNumber,
            (request, _) => show(request).ToString("#,0", _vietnamese));

    private static ProductImportColumn YesNo(
        string field,
        string header,
        string help,
        string example,
        Func<SaveProductRequest, bool, SaveProductRequest> write,
        Func<SaveProductRequest, bool> show) =>
        new(field, header, help, example,
            (request, cell, _) => ReadYesNo(cell.Text) is { } value ? write(request, value) : null,
            ProductImportErrorCode.InvalidYesNo,
            (request, _) => show(request) ? Yes : No);

    private static ProductImportColumn Spec(string key, string header) =>
        new($"specs.{key}", header, "Nhiều giá trị cách nhau bằng dấu phẩy. Số lẻ dùng dấu chấm.",
            key == "connectivity" ? "USB, LAN" : string.Empty,
            (request, cell, _) => request with
            {
                Specs = new(request.Specs)
                {
                    [key] = cell.Text.Split(',', StringSplitOptions.RemoveEmptyEntries | StringSplitOptions.TrimEntries),
                },
            },
            ProductImportErrorCode.InvalidSpec,
            (request, _) => string.Join(", ", request.Specs.GetValueOrDefault(key, [])));

    private static bool? ReadYesNo(string text) => SearchText.Normalize(text) switch
    {
        "co" or "x" or "yes" or "true" or "1" => true,
        "khong" or "no" or "false" or "0" => false,
        _ => null,
    };
}
