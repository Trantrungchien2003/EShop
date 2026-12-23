namespace Shop.Application.Repairs;

public sealed record AdminRepairListDto(IReadOnlyList<AdminRepairSummaryDto> Items, int Total, int Page, int PageSize);
