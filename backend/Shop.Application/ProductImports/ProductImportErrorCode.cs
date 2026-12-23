namespace Shop.Application.ProductImports;

/// <summary>What is wrong with a cell. The site has a Vietnamese message for each code.</summary>
public enum ProductImportErrorCode
{
    Required,
    InvalidNumber,
    InvalidPrice,
    PriceTierConflict,
    InvalidYesNo,
    InvalidSku,
    InvalidSlug,
    InvalidSpec,
    InvalidVideoUrl,
    OutOfRange,
    TooLong,
    UnreadableCell,
    UnknownCategory,
    UnknownBrand,
    RepeatedSku,
    SlugTaken,
    SlugReserved,
    PriceNotAllowed,
    OnSale,
    StockTracksSerials,
    ResellerPriceConflict,
}
