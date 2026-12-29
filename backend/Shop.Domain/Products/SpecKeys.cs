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
            "batteryLifeHours",
            "batteryMah",
            "billSlots",
            "cableLengthM",
            "coinSlots",
            "connectivity",
            "dimensions",
            "driverSizeMm",
            "keyboardLayout",
            "maxDpi",
            "maxPowerWatts",
            "memory",
            "operatingSystem",
            "paperWidth",
            "ports",
            "printMethod",
            "printResolution",
            "printSpeed",
            "processor",
            "screenSize",
            "storage",
            "waterResistance",
            "weight",
        ],
        StringComparer.Ordinal);
}
