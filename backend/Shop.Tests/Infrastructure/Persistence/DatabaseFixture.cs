using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Shop.Infrastructure;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Infrastructure.Persistence;

/// <summary>
/// Migrates a temporary database and drops it afterwards. Set SHOP_TEST_SERVER to a connection string to use a server other than localhost.
/// </summary>
public sealed class DatabaseFixture : IAsyncLifetime
{
    private readonly string _connectionString = new SqlConnectionStringBuilder(
        Environment.GetEnvironmentVariable("SHOP_TEST_SERVER")
            ?? "Server=localhost;Trusted_Connection=True;TrustServerCertificate=True")
    {
        InitialCatalog = $"EShopTests_{Guid.NewGuid():N}",
    }.ConnectionString;

    public ShopDbContext CreateContext() => new(
        new DbContextOptionsBuilder<ShopDbContext>()
            .UseSqlServer(
                _connectionString,
                options => options.UseCompatibilityLevel(DependencyInjection.SqlServerCompatibilityLevel))
            .Options);

    public async Task InitializeAsync()
    {
        await using var context = CreateContext();
        await context.Database.MigrateAsync();
    }

    public async Task DisposeAsync()
    {
        await using var context = CreateContext();
        await context.Database.EnsureDeletedAsync();
    }
}
