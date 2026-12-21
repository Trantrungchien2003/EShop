using Shop.Domain.Common;
using Shop.Domain.Leads;

namespace Shop.Domain.Orders;

public class Order
{
    public int Id { get; private set; }

    /// <summary>Shown to the customer, who tracks the order with it and the phone number.</summary>
    public required string Code { get; set; }

    /// <summary>The customer's account. Empty for guests.</summary>
    public int? UserId { get; set; }

    public required string CustomerName { get; set; }

    public required string Phone { get; set; }

    public required string Address { get; set; }

    /// <summary>Two-letter ISO 3166 code of the delivery country, which decides the currency.</summary>
    public required string CountryCode { get; set; }

    public required CurrencyCode CurrencyCode { get; set; }

    public required decimal Total { get; set; }

    public OrderStatus Status { get; set; } = OrderStatus.New;

    public required PaymentMethod PaymentMethod { get; set; }

    public PaymentStatus PaymentStatus { get; set; } = PaymentStatus.Unpaid;

    /// <summary>The quote request that staff created this order from.</summary>
    public int? LeadId { get; set; }

    public Lead? Lead { get; set; }

    public required DateTimeOffset CreatedAt { get; init; }

    public ICollection<OrderItem> Items { get; } = [];

    public ICollection<OrderLog> Logs { get; } = [];
}
