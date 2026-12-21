using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Shop.Infrastructure.Persistence;
using Shop.Infrastructure.Persistence.Seeding;

namespace Shop.Infrastructure;

public static class DependencyInjection
{
    // SQL Server 2025, needed for the json column type.
    public const int SqlServerCompatibilityLevel = 170;

    public static IServiceCollection AddInfrastructure(
        this IServiceCollection services,
        IConfiguration configuration)
    {
        var connectionString = configuration.GetConnectionString("ShopDatabase")
            ?? throw new InvalidOperationException("The connection string 'ShopDatabase' is not configured.");

        services.AddDbContext<ShopDbContext>(options => options.UseSqlServer(
            connectionString,
            sqlServer => sqlServer.UseCompatibilityLevel(SqlServerCompatibilityLevel)));
        services.AddSingleton(TimeProvider.System);
        services.AddScoped<SampleDataSeeder>();
        return services;
    }

    /// <summary>Adds the sample products when the catalog is empty. For development only.</summary>
    /// <returns>The number of products added.</returns>
    public static async Task<int> SeedSampleDataAsync(this IServiceProvider services)
    {
        await using var scope = services.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<SampleDataSeeder>().SeedAsync();
    }
}
