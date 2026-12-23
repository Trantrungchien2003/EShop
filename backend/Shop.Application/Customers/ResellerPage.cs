namespace Shop.Application.Customers;

public sealed record ResellerPage(ResellerDto[] Items, int TotalCount, int Page, int PageSize);
