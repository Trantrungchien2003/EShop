using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Shop.Application.Leads;
using Shop.Domain.Common;
using Shop.Domain.Leads;

namespace Shop.Tests.Api.Controllers;

public class LeadsRateLimitTests(LeadsRateLimitTests.LimitedLeadsFixture api)
    : IClassFixture<LeadsRateLimitTests.LimitedLeadsFixture>
{
    private static readonly Uri _leadsPath = new("/api/leads", UriKind.Relative);

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    [Fact]
    public async Task SixthLeadWithinOneMinuteReturnsTooManyRequestsAsync()
    {
        using var client = api.CreateHttpsClient();

        for (var attempt = 0; attempt < 5; attempt++)
        {
            using var ok = await client.PostAsJsonAsync(_leadsPath, NewLead(), _jsonOptions);
            Assert.Equal(HttpStatusCode.NoContent, ok.StatusCode);
        }

        using var limited = await client.PostAsJsonAsync(_leadsPath, NewLead(), _jsonOptions);
        Assert.Equal(HttpStatusCode.TooManyRequests, limited.StatusCode);
    }

    private static SubmitLeadRequest NewLead() => new(
        Guid.NewGuid(),
        Language.Vi,
        LeadSource.ConsultationForm,
        "Khách thử giới hạn",
        "0912345678",
        null,
        "VN",
        null,
        null,
        "Tư vấn",
        HasConsented: true,
        Website: null);

    public sealed class LimitedLeadsFixture : ApiFixture
    {
        protected override int LeadsPerMinute => 5;
    }
}
