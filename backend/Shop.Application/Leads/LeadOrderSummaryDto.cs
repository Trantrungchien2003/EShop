using Shop.Domain.Orders;

namespace Shop.Application.Leads;

public sealed record LeadOrderSummaryDto(int Id, string Code, OrderStatus Status);
