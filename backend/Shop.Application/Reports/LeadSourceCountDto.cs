using Shop.Domain.Leads;

namespace Shop.Application.Reports;

public sealed record LeadSourceCountDto(LeadSource Source, int Total, int Converted);
