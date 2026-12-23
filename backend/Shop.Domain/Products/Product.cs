using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Stock;

namespace Shop.Domain.Products;

public class Product
{
    /// <summary>The most stock a product may hold, so the product form can always save it.</summary>
    public const int MaxStock = 1_000_000;

    private readonly List<StockMovement> _stockMovements = [];

    public int Id { get; private set; }

    /// <summary>Changes on every update, so that saving an outdated copy can be refused.</summary>
    public byte[] Version { get; private set; } = [];

    public required string Sku { get; set; }

    public int CategoryId { get; set; }

    public Category? Category { get; set; }

    public int BrandId { get; set; }

    public Brand? Brand { get; set; }

    public int Stock { get; private set; }

    /// <summary>Null disables low-stock alerts. Zero alerts only when the product is out of stock.</summary>
    public int? LowStockLevel
    {
        get;
        set => field = value is < 0 or > MaxStock ? throw new ArgumentOutOfRangeException(nameof(value)) : value;
    }

    public bool TracksSerials { get; set; }

    /// <summary>
    /// Language-neutral values by key, for example <c>connectivity: [USB, LAN]</c>. The keys are in <see cref="SpecKeys"/>.
    /// </summary>
    public Dictionary<string, string[]> Specs { get; set; } = [];

    public int WarrantyMonths { get; set; }

    /// <summary>
    /// The price changes daily: show no price and accept quote requests instead of orders.
    /// </summary>
    public bool IsQuoteOnly { get; set; }

    public bool IsActive { get; set; } = true;

    /// <summary>11-character YouTube video ID, or null when the product has no video.</summary>
    public string? YouTubeVideoId { get; set; }

    public ICollection<ProductTranslation> Translations { get; } = [];

    public ICollection<ProductPrice> Prices { get; } = [];

    public ICollection<ProductPriceTier> PriceTiers { get; } = [];
    public ICollection<ProductResellerPrice> ResellerPrices { get; } = [];

    public ICollection<ProductDiscount> Discounts { get; } = [];

    public ICollection<ProductImage> Images { get; } = [];

    public ICollection<Download> Downloads { get; } = [];

    public ICollection<ProductAccessory> Accessories { get; } = [];

    public IReadOnlyCollection<StockMovement> StockMovements => _stockMovements;

    public StockMovement OpenStock(int quantity, DateTimeOffset now)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(quantity);
        if (Id != 0 || _stockMovements.Count != 0)
        {
            throw new InvalidOperationException("Opening stock is only for new products.");
        }

        return ChangeStock(quantity, StockMovementKind.Opening, null, now);
    }

    public StockMovement ReceiveStock(int quantity, string? note, int userId, DateTimeOffset now)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(quantity);
        return ChangeStock(quantity, StockMovementKind.Receipt, userId, now, note: note);
    }

    public StockMovement RemoveStock(int quantity, RemovalReason reason, string? note, int userId, DateTimeOffset now)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(quantity);
        if (!Enum.IsDefined(reason))
        {
            throw new ArgumentOutOfRangeException(nameof(reason));
        }

        if (reason == RemovalReason.Other)
        {
            ArgumentException.ThrowIfNullOrWhiteSpace(note);
        }

        return ChangeStock(-quantity, StockMovementKind.Removal, userId, now, reason, note);
    }

    public bool CanCorrectStock(int stock) => !TracksSerials || stock == Stock;

    public StockMovement? CorrectStock(int stock, int userId, DateTimeOffset now)
    {
        ArgumentOutOfRangeException.ThrowIfNegative(stock);
        if (stock == Stock)
        {
            return null;
        }

        if (!CanCorrectStock(stock))
        {
            throw new InvalidOperationException("Serial-tracked stock cannot be corrected.");
        }

        return ChangeStock(stock - Stock, StockMovementKind.Correction, userId, now);
    }

    public StockMovement DeductStock(int quantity, int orderId, int userId, DateTimeOffset now)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(quantity);
        return ChangeStock(-quantity, StockMovementKind.OrderConfirmed, userId, now, orderId: orderId);
    }

    public StockMovement RestoreStock(int quantity, int orderId, int userId, DateTimeOffset now)
    {
        ArgumentOutOfRangeException.ThrowIfNegativeOrZero(quantity);
        return ChangeStock(quantity, StockMovementKind.OrderCancelled, userId, now, orderId: orderId);
    }

    private StockMovement ChangeStock(
        int quantity, StockMovementKind kind, int? userId, DateTimeOffset now,
        RemovalReason? reason = null, string? note = null, int? orderId = null)
    {
        var stockAfter = checked(Stock + quantity);
        if (stockAfter < 0)
        {
            throw new InvalidOperationException("Not enough stock.");
        }

        if (note?.Length > StockMovement.MaxNoteLength)
        {
            throw new ArgumentException("Stock note is too long.", nameof(note));
        }

        Stock = stockAfter;
        var movement = new StockMovement
        {
            ProductId = Id,
            Quantity = quantity,
            Kind = kind,
            Reason = reason,
            Note = string.IsNullOrWhiteSpace(note) ? null : note.Trim(),
            OrderId = orderId,
            UserId = userId,
            StockAfter = Stock,
            CreatedAt = now,
        };
        _stockMovements.Add(movement);
        return movement;
    }
}
