namespace Shop.Application.DiscountCodes;

public sealed record DiscountCodePage(IReadOnlyList<DiscountCodeSummary> Items, int Total, int Page, int PageSize);
