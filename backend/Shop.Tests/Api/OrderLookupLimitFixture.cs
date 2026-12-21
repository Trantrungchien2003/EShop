namespace Shop.Tests.Api;

public class OrderLookupLimitFixture : ApiFixture
{
    protected override int LookupsPerMinute => 3;
}
