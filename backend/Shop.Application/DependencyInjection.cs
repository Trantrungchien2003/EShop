using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Brands;
using Shop.Application.Categories;

namespace Shop.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services) =>
        services
            .AddScoped<BrandService>()
            .AddScoped<CategoryService>();
}
