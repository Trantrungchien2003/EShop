using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.AspNetCore.TestHost;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.DependencyInjection.Extensions;
using Microsoft.Extensions.Logging;
using Microsoft.Extensions.Options;
using Shop.Application.Carts;
using Shop.Application.Leads;
using Shop.Application.Notifications;
using Shop.Application.Orders;
using Shop.Application.Products;
using Shop.Application.Stores;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Chats;
using Shop.Domain.Common;
using Shop.Domain.Leads;
using Shop.Domain.Orders;
using Shop.Infrastructure.Notifications;
using Shop.Infrastructure.Persistence;

namespace Shop.Tests.Api.Notifications;

public class NotificationsTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly Uri _ordersPath = new("/api/orders", UriKind.Relative);

    private static readonly Uri _leadsPath = new("/api/leads", UriKind.Relative);

    private static readonly Uri _adminStorePath = new("/api/admin/store", UriKind.Relative);

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private static int _lastNumber;

    private HttpClient _customer = null!;

    private HttpClient _administrator = null!;

    private int _categoryId;

    private int _brandId;

    public async Task InitializeAsync()
    {
        _customer = api.CreateHttpsClient();
        _administrator = await api.CreateSignedInClientAsync(RoleNames.Administrator);
        (_categoryId, _brandId) = await AddCategoryAndBrandAsync();
    }

    public Task DisposeAsync()
    {
        _customer.Dispose();
        _administrator.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task NotificationsAreQueuedOncePerNewOrderAndNewLeadAndNotOnDuplicatesOrHoneypotAsync()
    {
        api.Notifications.Clear();
        var product = await CreateProductAsync(priceVnd: 750_000m);

        var orderRequestId = Guid.NewGuid();
        var orderRequest = new PlaceOrderRequest(
            orderRequestId,
            Language.Vi,
            "Khách đặt hàng",
            "0912345678",
            "buyer@example.com",
            "VN",
            "Hà Nội",
            "123 Phố Huế",
            null,
            PaymentMethod.CashOnDelivery,
            HasConsented: true,
            [new(product.Id, 1)],
            ExpectedTotal: 750_000m);

        using (var first = await _customer.PostAsJsonAsync(_ordersPath, orderRequest, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.Created, first.StatusCode);
        }

        using (var retry = await _customer.PostAsJsonAsync(_ordersPath, orderRequest, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.OK, retry.StatusCode);
        }

        Assert.Single(api.Notifications.OrderPlacedIds);

        var leadRequestId = Guid.NewGuid();
        var leadRequest = new SubmitLeadRequest(
            leadRequestId,
            Language.Vi,
            LeadSource.QuoteForm,
            "Khách báo giá",
            "0912345678",
            null,
            "VN",
            product.Id,
            5,
            "Báo giá giúp mình",
            HasConsented: true,
            Website: null);

        using (var firstLead = await _customer.PostAsJsonAsync(_leadsPath, leadRequest, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, firstLead.StatusCode);
        }

        using (var retryLead = await _customer.PostAsJsonAsync(_leadsPath, leadRequest, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, retryLead.StatusCode);
        }

        using (var spamLead = await _customer.PostAsJsonAsync(
            _leadsPath, leadRequest with { RequestId = Guid.NewGuid(), Website = "http://bot.example" }, _jsonOptions))
        {
            Assert.Equal(HttpStatusCode.NoContent, spamLead.StatusCode);
        }

        Assert.Single(api.Notifications.LeadReceivedIds);
    }

    [Fact]
    public async Task QueueFailureIsLoggedAndNeverFailsOrderOrLeadRequestsAsync()
    {
        var product = await CreateProductAsync(priceVnd: 600_000m);
        await using var failingApi = api.WithWebHostBuilder(builder => builder.ConfigureTestServices(services =>
        {
            services.RemoveAll<INotificationScheduler>();
            services.AddSingleton<INotificationScheduler, ThrowingNotificationScheduler>();
        }));
        using var client = failingApi.CreateClient(new() { BaseAddress = new Uri("https://localhost") });

        using var orderResponse = await client.PostAsJsonAsync(
            _ordersPath,
            new PlaceOrderRequest(
                Guid.NewGuid(),
                Language.Vi,
                "Khách không lỗi",
                "0912345678",
                "buyer@example.com",
                "VN",
                "Hà Nội",
                "123 Phố Huế",
                null,
                PaymentMethod.CashOnDelivery,
                HasConsented: true,
                [new(product.Id, 1)],
                ExpectedTotal: 600_000m),
            _jsonOptions);
        Assert.Equal(HttpStatusCode.Created, orderResponse.StatusCode);

        using var leadResponse = await client.PostAsJsonAsync(
            _leadsPath,
            new SubmitLeadRequest(
                Guid.NewGuid(),
                Language.Vi,
                LeadSource.ConsultationForm,
                "Khách tư vấn",
                "0912345678",
                null,
                "VN",
                null,
                null,
                "Cần tư vấn",
                HasConsented: true,
                Website: null),
            _jsonOptions);
        Assert.Equal(HttpStatusCode.NoContent, leadResponse.StatusCode);
    }

    [Fact]
    public async Task NotificationJobsSelectRecipientsAndLanguageEncodeHtmlAndSkipWhenNoRecipientAsync()
    {
        var product = await CreateProductAsync(priceVnd: 1_000_000m);
        var (viOrderId, enOrderId, noEmailOrderId, leadId) = await SeedOrdersAndLeadAsync(product.Id, product.Sku);

        // 1. Both NotificationEmail and Email empty -> nothing sent to staff.
        await SaveStoreEmailsAsync(notificationEmail: null, email: null);
        api.SentEmails.Clear();
        await RunJobsAsync(async jobs =>
        {
            await jobs.SendOrderNotificationToStaffAsync(viOrderId, CancellationToken.None);
            await jobs.SendLeadNotificationToStaffAsync(leadId, CancellationToken.None);
            await jobs.SendOrderConfirmationToCustomerAsync(noEmailOrderId, CancellationToken.None);
        });
        Assert.Empty(api.SentEmails.Messages);

        // 2. Fallback to StoreSettings.Email when NotificationEmail is empty.
        await SaveStoreEmailsAsync(notificationEmail: null, email: "store@example.com");
        api.SentEmails.Clear();
        await RunJobsAsync(jobs => jobs.SendOrderNotificationToStaffAsync(viOrderId, CancellationToken.None));
        var fallbackStaffEmail = Assert.Single(api.SentEmails.Messages);
        Assert.Equal("store@example.com", fallbackStaffEmail.To);

        // 3. NotificationEmail takes precedence over Email; HTML is encoded and links are included.
        await SaveStoreEmailsAsync(notificationEmail: "alerts@example.com", email: "store@example.com");
        api.SentEmails.Clear();
        await RunJobsAsync(async jobs =>
        {
            await jobs.SendOrderNotificationToStaffAsync(viOrderId, CancellationToken.None);
            await jobs.SendLeadNotificationToStaffAsync(leadId, CancellationToken.None);
            await jobs.SendOrderConfirmationToCustomerAsync(viOrderId, CancellationToken.None);
            await jobs.SendOrderConfirmationToCustomerAsync(enOrderId, CancellationToken.None);
        });

        Assert.Equal(4, api.SentEmails.Messages.Count);

        var staffOrder = api.SentEmails.Messages[0];
        Assert.Equal("alerts@example.com", staffOrder.To);
        Assert.Contains($"https://shop.example/admin/orders/{viOrderId}", staffOrder.HtmlBody, StringComparison.Ordinal);
        Assert.DoesNotContain("<script>", staffOrder.HtmlBody, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("&lt;script&gt;", staffOrder.HtmlBody, StringComparison.Ordinal);

        var staffLead = api.SentEmails.Messages[1];
        Assert.Equal("alerts@example.com", staffLead.To);
        Assert.Contains($"https://shop.example/admin/leads/{leadId}", staffLead.HtmlBody, StringComparison.Ordinal);
        Assert.DoesNotContain("<img", staffLead.HtmlBody, StringComparison.OrdinalIgnoreCase);
        Assert.Contains("&lt;img", staffLead.HtmlBody, StringComparison.Ordinal);
        Assert.DoesNotContain("\n", staffLead.Subject, StringComparison.Ordinal);
        Assert.DoesNotContain("\r", staffLead.Subject, StringComparison.Ordinal);

        var viCustomer = api.SentEmails.Messages[2];
        Assert.Equal("vi-customer@example.com", viCustomer.To);
        Assert.Contains("https://shop.example/vi/order-tracking", viCustomer.HtmlBody, StringComparison.Ordinal);
        Assert.Contains("Phí vận chuyển", viCustomer.TextBody, StringComparison.Ordinal);

        var enCustomer = api.SentEmails.Messages[3];
        Assert.Equal("en-customer@example.com", enCustomer.To);
        Assert.Contains("https://shop.example/en/order-tracking", enCustomer.HtmlBody, StringComparison.Ordinal);
        Assert.Contains("shipping fee", enCustomer.TextBody, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task TheStaffEmailForARequestFromTheChatLinksTheConversationAsync()
    {
        var sessionId = Guid.NewGuid();
        int number;
        int leadId;
        await using (var scope = api.Services.CreateAsyncScope())
        {
            var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
            var now = DateTimeOffset.UtcNow;
            var session = new ChatSession
            {
                Id = sessionId,
                Language = Language.Vi,
                Currency = CurrencyCode.Vnd,
                HandoffReason = ChatHandoffReason.BulkOrder,
                HandoffSummary = "Khách muốn mua 5 máy in.",
                CreatedAt = now,
                UpdatedAt = now,
            };
            context.ChatSessions.Add(session);
            var lead = new Lead
            {
                RequestId = Guid.NewGuid(),
                Language = Language.Vi,
                Source = LeadSource.Chat,
                ChatSessionId = sessionId,
                Name = "Chat Buyer",
                Phone = "0912345678",
                CountryCode = "VN",
                Message = "Khách muốn mua 5 máy in.",
                ConsentAt = now,
                CreatedAt = now,
            };
            context.Leads.Add(lead);
            await context.SaveChangesAsync();
            leadId = lead.Id;
            number = session.Number;
        }

        await SaveStoreEmailsAsync(notificationEmail: "alerts@example.com", email: null);
        api.SentEmails.Clear();
        await RunJobsAsync(jobs => jobs.SendLeadNotificationToStaffAsync(leadId, CancellationToken.None));

        var email = Assert.Single(api.SentEmails.Messages);
        Assert.Contains("trợ lý AI", email.Subject, StringComparison.Ordinal);
        Assert.Contains($"https://shop.example/admin/chats/{number}", email.TextBody, StringComparison.Ordinal);
        Assert.DoesNotContain(sessionId.ToString(), email.TextBody, StringComparison.OrdinalIgnoreCase);
        Assert.Contains($"https://shop.example/admin/chats/{number}", email.HtmlBody, StringComparison.Ordinal);
        Assert.DoesNotContain(sessionId.ToString(), email.HtmlBody, StringComparison.OrdinalIgnoreCase);
    }

    [Fact]
    public async Task SmtpEmailSenderWithEmptyHostLogsOneInformationLineWithoutPersonalDataAsync()
    {
        var logger = new CapturingLogger<SmtpEmailSender>();
        var sender = new SmtpEmailSender(Options.Create(new EmailOptions { Host = "" }), logger);

        await sender.SendAsync(
            new EmailMessage("secret-user@example.com", "Order Secret", "Body", "<p>Body</p>"),
            CancellationToken.None);

        var entry = Assert.Single(logger.Entries);
        Assert.Equal(LogLevel.Information, entry.Level);
        Assert.DoesNotContain("secret-user@example.com", entry.Message, StringComparison.OrdinalIgnoreCase);
        Assert.DoesNotContain("Order Secret", entry.Message, StringComparison.OrdinalIgnoreCase);
    }

    private async Task RunJobsAsync(Func<NotificationJobs, Task> action)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var jobs = scope.ServiceProvider.GetRequiredService<NotificationJobs>();
        await action(jobs);
    }

    private async Task SaveStoreEmailsAsync(string? notificationEmail, string? email)
    {
        using var response = await _administrator.PutAsJsonAsync(
            _adminStorePath,
            new StoreSettingsDto(Email: email, NotificationEmail: notificationEmail));
        response.EnsureSuccessStatusCode();
    }

    private async Task<(int ViOrderId, int EnOrderId, int NoEmailOrderId, int LeadId)> SeedOrdersAndLeadAsync(
        int productId, string sku)
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var now = DateTimeOffset.UtcNow;

        var viOrder = BuildOrder(Language.Vi, CurrencyCode.Vnd, "VN", "<b><script>alert(1)</script></b>", "vi-customer@example.com", productId, sku, 1_000_000m, now);
        var enOrder = BuildOrder(Language.En, CurrencyCode.Usd, "US", "English Buyer", "en-customer@example.com", productId, sku, 40m, now);
        var noEmailOrder = BuildOrder(Language.Vi, CurrencyCode.Vnd, "VN", "No Email Buyer", null, productId, sku, 1_000_000m, now);
        var lead = new Lead
        {
            RequestId = Guid.NewGuid(),
            Language = Language.Vi,
            Source = LeadSource.QuoteForm,
            Name = "Buyer\r\nBcc:evil@example.com",
            Phone = "0912345678",
            CountryCode = "VN",
            ProductId = productId,
            Quantity = 2,
            Message = "<img src=x onerror=alert(1)>",
            ConsentAt = now,
            CreatedAt = now,
        };

        context.AddRange(viOrder, enOrder, noEmailOrder, lead);
        await context.SaveChangesAsync();
        return (viOrder.Id, enOrder.Id, noEmailOrder.Id, lead.Id);
    }

    private static Order BuildOrder(
        Language language,
        CurrencyCode currency,
        string countryCode,
        string customerName,
        string? email,
        int productId,
        string sku,
        decimal unitPrice,
        DateTimeOffset now)
    {
        var order = new Order
        {
            RequestId = Guid.NewGuid(),
            Code = OrderCode.Create(now),
            Language = language,
            CustomerName = customerName,
            Phone = "0912345678",
            Email = email,
            CountryCode = countryCode,
            Province = "Hà Nội",
            Address = "123 Phố Huế",
            CurrencyCode = currency,
            PaymentMethod = PaymentMethod.BankTransfer,
            ConsentAt = now,
            CreatedAt = now,
        };
        order.Items.Add(new OrderItem
        {
            ProductId = productId,
            Sku = sku,
            ProductName = "Máy in & POS <test>",
            Quantity = 1,
            OriginalUnitPrice = unitPrice,
            DiscountPercent = 0,
            UnitPrice = unitPrice,
        });
        order.RecalculateTotal();
        order.Logs.Add(new OrderLog { Kind = OrderLogKind.Status, Status = OrderStatus.New, CreatedAt = now });
        return order;
    }

    private async Task<ProductDto> CreateProductAsync(decimal priceVnd)
    {
        var number = Interlocked.Increment(ref _lastNumber);
        var request = new SaveProductRequest(
            $"NOTIF-{number:D4}",
            _categoryId,
            _brandId,
            10,
            12,
            false,
            true,
            priceVnd,
            40m,
            [],
            new($"Sản phẩm thông báo {number}", $"san-pham-thong-bao-{number}", string.Empty),
            new($"Notification product {number}", $"notification-product-{number}", string.Empty));
        using var response = await _administrator.PostAsJsonAsync(
            new Uri("/api/admin/products", UriKind.Relative), request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
    }

    private async Task<(int CategoryId, int BrandId)> AddCategoryAndBrandAsync()
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var key = Guid.NewGuid().ToString("N");
        var category = new Category
        {
            Translations =
            {
                new CategoryTranslation { Language = Language.Vi, Name = key, Slug = key },
                new CategoryTranslation { Language = Language.En, Name = key, Slug = key },
            },
        };
        var brand = new Brand { Name = key, Slug = key };
        context.AddRange(category, brand);
        await context.SaveChangesAsync();
        return (category.Id, brand.Id);
    }

    private sealed class ThrowingNotificationScheduler : INotificationScheduler
    {
        public void OrderPlaced(int orderId) => throw new InvalidOperationException("Queue unavailable.");

        public void LeadReceived(int leadId) => throw new InvalidOperationException("Queue unavailable.");

        public void PasswordResetRequested(string email, Language language) =>
            throw new InvalidOperationException("Queue unavailable.");
    }

    private sealed class CapturingLogger<T> : ILogger<T>
    {
        public List<(LogLevel Level, string Message)> Entries { get; } = [];

        public IDisposable? BeginScope<TState>(TState state)
            where TState : notnull => null;

        public bool IsEnabled(LogLevel logLevel) => true;

        public void Log<TState>(
            LogLevel logLevel,
            EventId eventId,
            TState state,
            Exception? exception,
            Func<TState, Exception?, string> formatter) =>
            Entries.Add((logLevel, formatter(state, exception)));
    }
}
