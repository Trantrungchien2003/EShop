namespace Shop.Application.Reports;

/// <summary>Quote and consultation requests sent in the period, and how many became an order.</summary>
public sealed record LeadReportDto(int Total, int Converted, IReadOnlyList<LeadSourceCountDto> BySource);
