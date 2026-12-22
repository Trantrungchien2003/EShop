namespace Shop.Application.Leads;

public sealed record LeadProductDetailDto(int Id, string Sku, string Name, bool IsQuoteOnly);
