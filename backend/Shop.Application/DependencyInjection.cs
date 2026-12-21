using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Brands;
using Shop.Application.Carts;
using Shop.Application.Categories;
using Shop.Application.Discounts;
using Shop.Application.ProductImports;
using Shop.Application.Products;

namespace Shop.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services) =>
        services
            .AddScoped<BrandService>()
            .AddScoped<CartService>()
            .AddScoped<CategoryService>()
            .AddScoped<DiscountService>()
            .AddScoped<ProductAccessoryService>()
            .AddScoped<ProductDownloadService>()
            .AddScoped<ProductImageService>()
            .AddScoped<ProductImportService>()
            .AddScoped<ProductService>()
            .AddScoped<ProductValidator>();
}
