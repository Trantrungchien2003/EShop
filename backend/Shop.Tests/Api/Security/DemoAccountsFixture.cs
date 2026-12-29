using Microsoft.AspNetCore.Hosting;
using Shop.Application.Users;

namespace Shop.Tests.Api.Security;

public class DemoAccountsFixture : ApiFixture
{
    public const string SharedCustomerEmail = "shared-customer@example.com";

    protected override void ConfigureWebHost(IWebHostBuilder builder)
    {
        base.ConfigureWebHost(builder);
        builder.UseSetting("Demo:ViewOnlyAccounts:0", EmailFor(RoleNames.Administrator));
        builder.UseSetting("Demo:SharedAccounts:0", EmailFor(RoleNames.Sales));
        builder.UseSetting("Demo:SharedAccounts:1", SharedCustomerEmail);
    }
}
