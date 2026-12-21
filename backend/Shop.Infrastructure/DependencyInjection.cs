using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Shop.Infrastructure.Persistence;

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

        return services.AddDbContext<ShopDbContext>(options => options.UseSqlServer(
            connectionString,
            sqlServer => sqlServer.UseCompatibilityLevel(SqlServerCompatibilityLevel)));
    }
}
