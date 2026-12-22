using Microsoft.AspNetCore.Mvc;
using Shop.Application.Reports;

namespace Shop.Api.Controllers.Admin;

/// <summary>Sales reports; administrators only, because they show the whole shop's takings.</summary>
[ApiController]
[Route("api/admin/reports")]
public class ReportsController(ReportService reports) : ControllerBase
{
    [HttpGet("sales")]
    public Task<SalesReportDto> GetSalesAsync(
        [FromQuery] SalesReportQuery query, CancellationToken cancellationToken) =>
        reports.GetSalesAsync(query, cancellationToken);
}
