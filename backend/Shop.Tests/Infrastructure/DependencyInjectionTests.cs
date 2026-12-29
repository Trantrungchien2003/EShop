using Microsoft.AspNetCore.DataProtection;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Shop.Infrastructure;

namespace Shop.Tests.Infrastructure;

public sealed class DependencyInjectionTests : IDisposable
{
    private readonly DirectoryInfo _root = Directory.CreateTempSubdirectory("shop-keys-");

    [Fact]
    public void SessionKeysOutliveARestartWhenAFolderIsSet()
    {
        using var before = BuildServices();
        using var after = BuildServices();

        var cookie = CreateProtector(before).Protect("session");

        Assert.Equal("session", CreateProtector(after).Unprotect(cookie));
        Assert.NotEmpty(_root.GetFiles("private/keys/key-*.xml"));
    }

    public void Dispose() => _root.Delete(recursive: true);

    private ServiceProvider BuildServices()
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?>
            {
                ["ConnectionStrings:ShopDatabase"] = "Server=unused",
                ["FileStorage:RootPath"] = "uploads",
                ["DataProtection:KeysPath"] = "private/keys",
            })
            .Build();

        return new ServiceCollection()
            .AddLogging()
            .AddInfrastructure(configuration, _root.FullName, enableBackgroundJobs: false)
            .BuildServiceProvider();
    }

    private static IDataProtector CreateProtector(ServiceProvider services) =>
        services.GetRequiredService<IDataProtectionProvider>().CreateProtector("test");
}
