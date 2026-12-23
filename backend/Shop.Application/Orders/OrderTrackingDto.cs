using Shop.Domain.Common;
using Shop.Domain.Orders;

namespace Shop.Application.Orders;

/// <summary>Customer-safe view of an order, without personal contact details or internal notes.</summary>
public sealed record OrderTrackingDto(
    string Code,
    OrderStatus Status,
    DateTimeOffset CreatedAt,
    Language Language,
    CurrencyCode Currency,
    PaymentMethod PaymentMethod,
    PaymentStatus PaymentStatus,
    IReadOnlyList<OrderTrackingItemDto> Items,
    decimal ItemsTotal,
    decimal? ShippingFee,
    decimal Total,
    decimal AmountDue,
    IReadOnlyList<OrderHistoryEntryDto> History,
    BankTransferInfoDto? BankTransfer,

    /// <summary>Whether the customer can pay the amount due online now (VNPay, after staff confirm the shipping fee).</summary>
    bool CanPayOnline,
    string? DiscountCode,
    decimal DiscountAmount);
