namespace Shop.Tests.Api;

public class SignInLimitFixture : ApiFixture
{
    protected override int SignInsPerMinute => 3;
}
