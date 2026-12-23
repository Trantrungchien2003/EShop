using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Articles;
using Shop.Application.Banners;
using Shop.Application.Brands;
using Shop.Application.Carts;
using Shop.Application.Categories;
using Shop.Application.Chats;
using Shop.Application.Customers;
using Shop.Application.DiscountCodes;
using Shop.Application.Discounts;
using Shop.Application.Leads;
using Shop.Application.Orders;
using Shop.Application.Payments;
using Shop.Application.ProductImports;
using Shop.Application.Products;
using Shop.Application.Questions;
using Shop.Application.Quotes;
using Shop.Application.Repairs;
using Shop.Application.Reports;
using Shop.Application.Reviews;
using Shop.Application.Stock;
using Shop.Application.Stores;
using Shop.Application.Warranties;
using Shop.Application.Wishlists;

namespace Shop.Application;

public static class DependencyInjection
{
    public static IServiceCollection AddApplication(this IServiceCollection services) =>
        services
            .AddScoped<AdminOrderService>()
            .AddScoped<AdminRepairService>()
            .AddScoped<BrandService>()
            .AddScoped<CartService>()
            .AddScoped<CategoryMenuService>()
            .AddScoped<ArticleService>()
            .AddScoped<ArticleValidator>()
            .AddScoped<BannerService>()
            .AddScoped<CategoryService>()
            .AddScoped<DiscountCodeService>()
            .AddScoped<ChatService>()
            .AddScoped<DiscountService>()
            .AddScoped<LeadService>()
            .AddScoped<OrderService>()
            .AddScoped<PaymentService>()
            .AddScoped<ProductAccessoryService>()
            .AddScoped<ProductDownloadService>()
            .AddScoped<ProductImageService>()
            .AddScoped<ProductImportService>()
            .AddScoped<ProductService>()
            .AddScoped<ProductDescriptionDraftService>()
            .AddScoped<ProductValidator>()
            .AddScoped<QuoteService>()
            .AddScoped<RepairService>()
            .AddScoped<ReportService>()
            .AddScoped<SerialAssignmentService>()
            .AddScoped<StockService>()
            .AddScoped<StoreSettingsService>()
            .AddScoped<WarrantyService>()
            .AddScoped<CustomerService>()
            .AddScoped<QuestionService>()
            .AddScoped<ReviewService>()
            .AddScoped<WishlistService>();
}
