using Shop.Domain.Leads;

namespace Shop.Application.Reports;

/// <param name="IsConverted">True when staff created an order from the lead that was not cancelled.</param>
public sealed record ReportLeadRow(LeadSource Source, bool IsConverted);
