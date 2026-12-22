using System.Net;
using System.Net.Http.Json;
using System.Text.Json;
using System.Text.Json.Serialization;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.AI;
using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Chats;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Application.Users;
using Shop.Domain.Brands;
using Shop.Domain.Categories;
using Shop.Domain.Common;
using Shop.Infrastructure.Persistence;
using ChatHandoffReason = Shop.Domain.Chats.ChatHandoffReason;
using StoredChatRole = Shop.Domain.Chats.ChatRole;

namespace Shop.Tests.Api.Controllers;

public class ChatControllerTests(ApiFixture api) : IClassFixture<ApiFixture>, IAsyncLifetime
{
    private static readonly Uri _chatPath = new("/api/chat", UriKind.Relative);

    private static readonly JsonSerializerOptions _jsonOptions = new(JsonSerializerDefaults.Web)
    {
        Converters = { new JsonStringEnumConverter(JsonNamingPolicy.CamelCase) },
    };

    private static int _lastNumber;

    private HttpClient _customer = null!;

    private HttpClient _administrator = null!;

    public async Task InitializeAsync()
    {
        api.Chat.Reset();
        api.ChatProvider.Enabled = true;
        _customer = api.CreateHttpsClient();
        _administrator = await api.CreateSignedInClientAsync(RoleNames.Administrator);
    }

    public Task DisposeAsync()
    {
        _customer.Dispose();
        _administrator.Dispose();
        return Task.CompletedTask;
    }

    [Fact]
    public async Task StatusSaysWhetherTheAssistantIsOnAsync()
    {
        var on = await _customer.GetFromJsonAsync<ChatStatusDto>(new Uri("/api/chat/status", UriKind.Relative));
        Assert.Equal(new ChatStatusDto(true, ChatService.MaxUserMessages), on);

        api.ChatProvider.Enabled = false;
        var off = await _customer.GetFromJsonAsync<ChatStatusDto>(new Uri("/api/chat/status", UriKind.Relative));
        Assert.False(off!.Available);
    }

    [Fact]
    public async Task TheAssistantFindsProductsWithPricesFromTheDatabaseAsync()
    {
        var category = await AddCategoryAsync();
        var printer = await CreateProductAsync(category.Id, category.BrandId);
        var quoteOnly = await CreateProductAsync(category.Id, category.BrandId, isQuoteOnly: true);
        string? toolResult = null;
        api.Chat.ThenCall("search_products", new()
        {
            ["keyword"] = null,
            ["categorySlug"] = category.Slug,
            ["maxPrice"] = null,
            ["onSaleOnly"] = false,
        });
        api.Chat.Then(messages =>
        {
            toolResult = JsonSerializer.Serialize(
                messages.SelectMany(message => message.Contents).OfType<FunctionResultContent>().Single().Result);
            return new ChatResponse(new ChatMessage(ChatRole.Assistant, "  Có hai sản phẩm phù hợp.  "));
        });

        var reply = await SendAsync(null, "Tôi cần máy in nhiệt");

        Assert.Equal("Có hai sản phẩm phù hợp.", reply.Reply);
        Assert.Equal(ChatService.MaxUserMessages - 1, reply.RemainingMessages);
        Assert.Null(reply.Handoff);
        Assert.Equal([printer.Id, quoteOnly.Id], reply.Products.Select(card => card.Id).Order());
        Assert.NotNull(toolResult);
        using var results = JsonDocument.Parse(toolResult);
        var priced = results.RootElement.EnumerateArray()
            .Single(item => item.GetProperty("sku").GetString() == printer.Sku);
        Assert.Equal("1.290.000 ₫", priced.GetProperty("price").GetString());
        Assert.True(priced.GetProperty("inStock").GetBoolean());
        Assert.Equal($"/vi/products/{printer.Vi.Slug}", priced.GetProperty("path").GetString());
        var quoted = results.RootElement.EnumerateArray()
            .Single(item => item.GetProperty("sku").GetString() == quoteOnly.Sku);
        Assert.True(quoted.GetProperty("quoteOnly").GetBoolean());
        Assert.False(quoted.TryGetProperty("price", out _)); // the function results leave out nulls

        var firstCall = api.Chat.Calls[0];
        Assert.Equal(ChatPrompt.Instructions, firstCall[0].Text);
        Assert.Contains("VND", firstCall[1].Text, StringComparison.Ordinal);
        Assert.Equal(ReasoningEffort.Low, api.Chat.Options[0]?.Reasoning?.Effort);
    }

    [Fact]
    public async Task TheAssistantSearchesByConnectionAndPaperWidthAsync()
    {
        var category = await AddCategoryAsync();
        var lan = await CreateProductAsync(
            category.Id, category.BrandId, specs: new() { ["connectivity"] = ["USB", "LAN"], ["paperWidth"] = ["80mm"] });
        await CreateProductAsync(
            category.Id, category.BrandId, specs: new() { ["connectivity"] = ["USB"], ["paperWidth"] = ["80mm"] });
        await CreateProductAsync(
            category.Id, category.BrandId, specs: new() { ["connectivity"] = ["LAN"], ["paperWidth"] = ["58mm"] });
        string? toolResult = null;
        api.Chat.ThenCall("search_products", new()
        {
            ["keyword"] = null,
            ["categorySlug"] = category.Slug,
            ["maxPrice"] = null,
            ["onSaleOnly"] = false,
            ["connectivity"] = " LAN ",
            ["paperWidth"] = "80mm",
            ["barcodeType"] = null,
        });
        api.Chat.Then(messages =>
        {
            toolResult = JsonSerializer.Serialize(
                messages.SelectMany(message => message.Contents).OfType<FunctionResultContent>().Single().Result);
            return new ChatResponse(new ChatMessage(ChatRole.Assistant, "Có một máy in 80mm cổng LAN."));
        });

        var reply = await SendAsync(null, "Máy in 80mm nào có cổng LAN?");

        using var results = JsonDocument.Parse(toolResult!);
        var found = Assert.Single(results.RootElement.EnumerateArray());
        Assert.Equal(lan.Sku, found.GetProperty("sku").GetString());
        Assert.Equal(
            ["USB", "LAN"],
            found.GetProperty("specs").GetProperty("connectivity").EnumerateArray().Select(value => value.GetString()));
        Assert.Equal([lan.Id], reply.Products.Select(card => card.Id));
    }

    [Fact]
    public async Task TheAssistantSearchesByBarcodeTypeAsync()
    {
        var category = await AddCategoryAsync();
        await CreateProductAsync(category.Id, category.BrandId, specs: new() { ["barcodeTypes"] = ["1D"] });
        var twoD = await CreateProductAsync(category.Id, category.BrandId, specs: new() { ["barcodeTypes"] = ["1D", "2D"] });
        string? toolResult = null;
        api.Chat.ThenCall("search_products", new()
        {
            ["keyword"] = null,
            ["categorySlug"] = category.Slug,
            ["maxPrice"] = null,
            ["onSaleOnly"] = false,
            ["connectivity"] = null,
            ["paperWidth"] = null,
            ["barcodeType"] = "2D",
        });
        api.Chat.Then(messages =>
        {
            toolResult = JsonSerializer.Serialize(
                messages.SelectMany(message => message.Contents).OfType<FunctionResultContent>().Single().Result);
            return new ChatResponse(new ChatMessage(ChatRole.Assistant, "Có một máy quét 2D."));
        });

        await SendAsync(null, "Có máy quét 2D không?");

        using var results = JsonDocument.Parse(toolResult!);
        Assert.Equal(twoD.Sku, Assert.Single(results.RootElement.EnumerateArray()).GetProperty("sku").GetString());
    }

    [Fact]
    public async Task UsdConversationsQuoteDollarsAsync()
    {
        var category = await AddCategoryAsync();
        await CreateProductAsync(category.Id, category.BrandId);
        string? toolResult = null;
        api.Chat.ThenCall("search_products", new()
        {
            ["keyword"] = null,
            ["categorySlug"] = category.Slug,
            ["maxPrice"] = null,
            ["onSaleOnly"] = false,
        });
        api.Chat.Then(messages =>
        {
            toolResult = JsonSerializer.Serialize(
                messages.SelectMany(message => message.Contents).OfType<FunctionResultContent>().Single().Result);
            return new ChatResponse(new ChatMessage(ChatRole.Assistant, "It costs $52.00."));
        });

        await SendAsync(null, "How much is the printer?", Language.En, CurrencyCode.Usd);

        using var results = JsonDocument.Parse(toolResult!);
        Assert.Equal("$52.00", results.RootElement[0].GetProperty("price").GetString());
    }

    [Fact]
    public async Task TheConversationIsKeptOnTheServerAsync()
    {
        var first = await SendAsync(null, "Xin chào");
        api.Chat.ThenAnswer("Bạn cần máy gì?");

        var second = await SendAsync(first.SessionId, "Tôi bán cà phê");

        Assert.Equal(first.SessionId, second.SessionId);
        Assert.Equal(ChatService.MaxUserMessages - 2, second.RemainingMessages);
        var history = api.Chat.Calls[^1].Skip(2).Select(message => (message.Role, message.Text)).ToList();
        Assert.Equal(
            [
                (ChatRole.User, "Xin chào"),
                (ChatRole.Assistant, FakeChatClient.DefaultAnswer),
                (ChatRole.User, "Tôi bán cà phê"),
            ],
            history);
    }

    [Fact]
    public async Task AnUnknownSessionStartsANewConversationAsync()
    {
        var unknown = Guid.NewGuid();

        var reply = await SendAsync(unknown, "Xin chào");

        Assert.NotEqual(unknown, reply.SessionId);
        Assert.Equal(ChatService.MaxUserMessages - 1, reply.RemainingMessages);
    }

    [Fact]
    public async Task StaffTakeOverQuotesAndDiscountsAsync()
    {
        api.Chat.ThenCall("request_staff", new()
        {
            ["reason"] = nameof(ChatHandoffReason.Discount),
            ["summary"] = "  Khách muốn giảm giá cho 20 máy in.  ",
        });
        api.Chat.ThenAnswer("Nhân viên sẽ liên hệ bạn.");

        var reply = await SendAsync(null, "Mua 20 máy có giảm giá không?");

        Assert.Equal(new ChatHandoffDto(ChatHandoffReason.Discount, "Khách muốn giảm giá cho 20 máy in."), reply.Handoff);

        using var sales = await api.CreateSignedInClientAsync(RoleNames.Sales);
        var list = await sales.GetFromJsonAsync<PagedResult<AdminChatSummaryDto>>(
            new Uri("/api/admin/chats?handedOff=true", UriKind.Relative), _jsonOptions);
        var summary = Assert.Single(list!.Items, item => item.Id == reply.SessionId);
        Assert.Equal(ChatHandoffReason.Discount, summary.HandoffReason);
        Assert.Equal("Mua 20 máy có giảm giá không?", summary.FirstMessage);

        var detail = await sales.GetFromJsonAsync<AdminChatDetailDto>(
            new Uri($"/api/admin/chats/{reply.SessionId}", UriKind.Relative), _jsonOptions);
        Assert.Equal("Khách muốn giảm giá cho 20 máy in.", detail!.HandoffSummary);
        Assert.Equal(
            [(StoredChatRole.User, "Mua 20 máy có giảm giá không?"), (StoredChatRole.Assistant, "Nhân viên sẽ liên hệ bạn.")],
            detail.Messages.Select(message => (message.Role, message.Content)));
    }

    [Fact]
    public async Task AConversationStopsAfterThirtyMessagesAsync()
    {
        var reply = await SendAsync(null, "1");
        for (var count = 2; count <= ChatService.MaxUserMessages; count++)
        {
            reply = await SendAsync(reply.SessionId, $"{count}");
        }

        Assert.Equal(0, reply.RemainingMessages);
        using var response = await PostAsync(reply.SessionId, "31");

        Assert.Equal(HttpStatusCode.TooManyRequests, response.StatusCode);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("messageLimit", body.RootElement.GetProperty("reason").GetString());
    }

    [Fact]
    public async Task AProviderFailureOffersTheContactOptionsAndSavesNothingAsync()
    {
        api.Chat.ThenFail();
        var before = await CountSessionsAsync();

        using var response = await PostAsync(null, "Xin chào");

        await AssertUnavailableAsync(response);
        Assert.Equal(before, await CountSessionsAsync());
    }

    [Fact]
    public async Task AProviderTimeoutOffersTheContactOptionsAsync()
    {
        // An SDK that gives up on its own reports a cancellation that the browser never asked for.
        api.Chat.Then(_ => throw new TaskCanceledException("The request to the provider timed out."));

        using var response = await PostAsync(null, "Xin chào");

        await AssertUnavailableAsync(response);
    }

    [Fact]
    public async Task ATurnedOffAssistantAnswersUnavailableAsync()
    {
        api.ChatProvider.Enabled = false;

        using var response = await PostAsync(null, "Xin chào");

        await AssertUnavailableAsync(response);
        Assert.Empty(api.Chat.Calls);
    }

    [Theory]
    [InlineData("   ")]
    [InlineData(null)]
    public async Task AnEmptyMessageIsRefusedAsync(string? message)
    {
        using var response = await PostAsync(null, message);

        await AssertErrorAsync(response, "message");
    }

    [Fact]
    public async Task ALongMessageIsRefusedAsync()
    {
        using var response = await PostAsync(null, new string('a', ChatService.MaxMessageLength + 1));

        await AssertErrorAsync(response, "message");
        Assert.Empty(api.Chat.Calls);
    }

    private static async Task AssertUnavailableAsync(HttpResponseMessage response)
    {
        Assert.Equal(HttpStatusCode.ServiceUnavailable, response.StatusCode);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.Equal("unavailable", body.RootElement.GetProperty("reason").GetString());
    }

    private static async Task AssertErrorAsync(HttpResponseMessage response, string field)
    {
        Assert.Equal(HttpStatusCode.BadRequest, response.StatusCode);
        using var body = JsonDocument.Parse(await response.Content.ReadAsStringAsync());
        Assert.True(body.RootElement.GetProperty("errors").TryGetProperty(field, out _));
    }

    private static int NextNumber() => Interlocked.Increment(ref _lastNumber);

    private Task<HttpResponseMessage> PostAsync(
        Guid? sessionId, string? message, Language language = Language.Vi, CurrencyCode currency = CurrencyCode.Vnd) =>
        _customer.PostAsJsonAsync(_chatPath, new SendChatMessageRequest(sessionId, language, currency, message), _jsonOptions);

    private async Task<ChatReplyDto> SendAsync(
        Guid? sessionId, string message, Language language = Language.Vi, CurrencyCode currency = CurrencyCode.Vnd)
    {
        using var response = await PostAsync(sessionId, message, language, currency);
        Assert.Equal(HttpStatusCode.OK, response.StatusCode);
        return (await response.Content.ReadFromJsonAsync<ChatReplyDto>(_jsonOptions))!;
    }

    private async Task<int> CountSessionsAsync()
    {
        await using var scope = api.Services.CreateAsyncScope();
        return await scope.ServiceProvider.GetRequiredService<ShopDbContext>().ChatSessions.CountAsync();
    }

    private async Task<ProductDto> CreateProductAsync(
        int categoryId, int brandId, bool isQuoteOnly = false, Dictionary<string, string[]>? specs = null)
    {
        var number = NextNumber();
        var request = new SaveProductRequest(
            $"CHAT-{number:D4}",
            categoryId,
            brandId,
            10,
            12,
            isQuoteOnly,
            true,
            isQuoteOnly ? null : 1_290_000m,
            isQuoteOnly ? null : 52m,
            specs ?? [],
            new($"Máy chat {number}", $"may-chat-{number}", "Mô tả"),
            new($"Chat device {number}", $"chat-device-{number}", "Description"));
        using var response = await _administrator.PostAsJsonAsync(
            new Uri("/api/admin/products", UriKind.Relative), request);
        response.EnsureSuccessStatusCode();
        return (await response.Content.ReadFromJsonAsync<ProductDto>())!;
    }

    private async Task<(int Id, int BrandId, string Slug)> AddCategoryAsync()
    {
        await using var scope = api.Services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        var key = Guid.NewGuid().ToString("N");
        var category = new Category
        {
            IsActive = true,
            Translations =
            {
                new CategoryTranslation { Language = Language.Vi, Name = $"Chat {key}", Slug = $"chat-vi-{key}" },
                new CategoryTranslation { Language = Language.En, Name = $"Chat {key}", Slug = $"chat-en-{key}" },
            },
        };
        var brand = new Brand { Name = $"ChatBrand {key}", Slug = $"chat-brand-{key}" };
        context.Categories.Add(category);
        context.Brands.Add(brand);
        await context.SaveChangesAsync();
        return (category.Id, brand.Id, $"chat-vi-{key}");
    }
}
