using System.Collections.Frozen;

namespace Shop.Application.ProductImports;

/// <summary>
/// The header for each key in <see cref="Domain.Products.SpecKeys"/>. The product form uses the same words, from
/// <c>frontend/features/products/spec-labels.ts</c>.
/// </summary>
public static class SpecHeaders
{
    public static FrozenDictionary<string, string> All { get; } = new Dictionary<string, string>
    {
        ["connectivity"] = "Cổng kết nối",
        ["barcodeTypes"] = "Loại mã vạch",
        ["paperWidth"] = "Khổ giấy",
        ["printMethod"] = "Công nghệ in",
        ["printSpeed"] = "Tốc độ in",
        ["printResolution"] = "Độ phân giải in",
        ["screenSize"] = "Kích thước màn hình (inch)",
        ["operatingSystem"] = "Hệ điều hành",
        ["processor"] = "Bộ xử lý",
        ["memory"] = "RAM",
        ["storage"] = "Bộ nhớ trong",
        ["batteryMah"] = "Dung lượng pin (mAh)",
        ["billSlots"] = "Số ngăn tiền giấy",
        ["coinSlots"] = "Số ngăn tiền xu",
        ["dimensions"] = "Kích thước",
        ["weight"] = "Trọng lượng",
    }.ToFrozenDictionary();
}
