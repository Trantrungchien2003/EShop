using Microsoft.AspNetCore.Identity;
using Microsoft.AspNetCore.Identity.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore;
using Shop.Domain.Articles;
using Shop.Domain.Banners;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Chats;
using Shop.Domain.Common;
using Shop.Domain.Customers;
using Shop.Domain.DiscountCodes;
using Shop.Domain.Leads;
using Shop.Domain.Orders;
using Shop.Domain.Payments;
using Shop.Domain.Products;
using Shop.Domain.Questions;
using Shop.Domain.Repairs;
using Shop.Domain.Reviews;
using Shop.Domain.Stock;
using Shop.Domain.Stores;
using Shop.Domain.Warranties;
using Shop.Domain.Wishlists;
using Shop.Infrastructure.Persistence.Converters;
using Shop.Infrastructure.Users;

namespace Shop.Infrastructure.Persistence;

public class ShopDbContext(DbContextOptions<ShopDbContext> options)
    : IdentityDbContext<User, IdentityRole<int>, int>(options)
{
    // Do not use a Vietnamese collation: it treats "th" or "nh" as one letter,
    // so LIKE '%may in t%' would not find "may in thermal".
    private const string Collation = "Latin1_General_100_CI_AS";

    public DbSet<Article> Articles => Set<Article>();
    public DbSet<ArticleTranslation> ArticleTranslations => Set<ArticleTranslation>();
    public DbSet<ArticleImage> ArticleImages => Set<ArticleImage>();

    public DbSet<Banner> Banners => Set<Banner>();

    public DbSet<BannerTranslation> BannerTranslations => Set<BannerTranslation>();

    public DbSet<Brand> Brands => Set<Brand>();

    public DbSet<DiscountCode> DiscountCodes => Set<DiscountCode>();

    public DbSet<Category> Categories => Set<Category>();

    public DbSet<CategoryTranslation> CategoryTranslations => Set<CategoryTranslation>();

    public DbSet<ChatMessage> ChatMessages => Set<ChatMessage>();

    public DbSet<ChatSession> ChatSessions => Set<ChatSession>();

    public DbSet<Download> Downloads => Set<Download>();

    public DbSet<Lead> Leads => Set<Lead>();

    public DbSet<OrderItem> OrderItems => Set<OrderItem>();

    public DbSet<OrderLog> OrderLogs => Set<OrderLog>();

    public DbSet<Order> Orders => Set<Order>();

    public DbSet<OnlinePayment> OnlinePayments => Set<OnlinePayment>();

    public DbSet<Product> Products => Set<Product>();

    public DbSet<ProductAccessory> ProductAccessories => Set<ProductAccessory>();

    public DbSet<ProductDiscount> ProductDiscounts => Set<ProductDiscount>();

    public DbSet<ProductImage> ProductImages => Set<ProductImage>();

    public DbSet<ProductPrice> ProductPrices => Set<ProductPrice>();

    public DbSet<ProductPriceTier> ProductPriceTiers => Set<ProductPriceTier>();
    public DbSet<ProductResellerPrice> ProductResellerPrices => Set<ProductResellerPrice>();

    public DbSet<ProductTranslation> ProductTranslations => Set<ProductTranslation>();

    public DbSet<RepairTicket> RepairTickets => Set<RepairTicket>();

    public DbSet<RepairTicketLog> RepairTicketLogs => Set<RepairTicketLog>();

    public DbSet<Serial> Serials => Set<Serial>();

    public DbSet<StockMovement> StockMovements => Set<StockMovement>();

    public DbSet<StoreSettings> StoreSettings => Set<StoreSettings>();

    public DbSet<Warranty> Warranties => Set<Warranty>();

    public DbSet<CustomerNote> CustomerNotes => Set<CustomerNote>();

    public DbSet<ProductQuestion> ProductQuestions => Set<ProductQuestion>();
    public DbSet<ProductReview> ProductReviews => Set<ProductReview>();

    public DbSet<WishlistItem> WishlistItems => Set<WishlistItem>();

    protected override void OnModelCreating(ModelBuilder builder)
    {
        base.OnModelCreating(builder);
        builder.UseCollation(Collation);
        builder.Entity<IdentityUserRole<int>>().ToTable("UserRoles");
        builder.Entity<IdentityUserClaim<int>>().ToTable("UserClaims");
        builder.Entity<IdentityUserLogin<int>>().ToTable("UserLogins");
        builder.Entity<IdentityUserToken<int>>().ToTable("UserTokens");
        builder.Entity<IdentityRoleClaim<int>>().ToTable("RoleClaims");
        builder.ApplyConfigurationsFromAssembly(typeof(ShopDbContext).Assembly);
    }

    protected override void ConfigureConventions(ModelConfigurationBuilder configurationBuilder)
    {
        // Set on every column too, because a hosting provider may create the database with its own collation.
        configurationBuilder.Properties<string>().UseCollation(Collation);
        configurationBuilder.Properties<decimal>().HavePrecision(18, 2);
        configurationBuilder.Properties<Language>()
            .HaveConversion<LanguageConverter>().HaveMaxLength(2).AreFixedLength().AreUnicode(false);
        configurationBuilder.Properties<CurrencyCode>()
            .HaveConversion<CurrencyCodeConverter>().HaveMaxLength(3).AreFixedLength().AreUnicode(false);
        configurationBuilder.Properties<Enum>()
            .HaveConversion<string>().HaveMaxLength(20).AreUnicode(false);
    }
}
