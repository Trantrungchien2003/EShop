namespace Shop.Application.Warranties;

/// <summary>Public serial lookup. Never include the order or customer details.</summary>
public sealed record WarrantyLookupDto(
    string SerialNumber, string Sku, string ProductName, DateOnly StartDate, DateOnly EndDate, bool IsCovered);
