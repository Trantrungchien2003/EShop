using System.Collections.Frozen;

namespace Shop.Domain.Products;

/// <summary>
/// The keys allowed in <see cref="Product.Specs"/>. The site has a label for each key in every language, so a new
/// key needs a label too.
/// </summary>
public static class SpecKeys
{
    public static FrozenSet<string> All { get; } = FrozenSet.ToFrozenSet(
        [
            "barcodeTypes",
            "batteryMah",
            "billSlots",
            "coinSlots",
            "connectivity",
            "dimensions",
            "memory",
            "operatingSystem",
            "paperWidth",
            "printMethod",
            "printResolution",
            "printSpeed",
            "processor",
            "screenSize",
            "storage",
            "weight",
        ],
        StringComparer.Ordinal);
}
