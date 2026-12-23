namespace Shop.Domain.Stock;

public enum StockMovementKind
{
    Opening,
    Receipt,
    Removal,
    Correction,
    OrderConfirmed,
    OrderCancelled,
}
