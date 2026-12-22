using System.ComponentModel;
using System.Globalization;
using Microsoft.Extensions.AI;
using Shop.Application.Products;
using Shop.Application.Stores;
using Shop.Domain.Chats;
using Shop.Domain.Common;

namespace Shop.Application.Chats;

/// <summary>
/// The functions the assistant may call during one message. They read only what customers may see, through
/// <see cref="ICatalogRepository"/>, and remember which products came up and whether staff should take over.
/// </summary>
public sealed class ChatTools(
    ICatalogRepository catalog,
    StoreSettingsService store,
    Language language,
    CurrencyCode currency)
{
    public const int MaxSearchResults = 8;

    public const int MaxDescriptionLength = 3000;

    private static readonly CultureInfo _vietnamese = CultureInfo.GetCultureInfo("vi-VN");

    private readonly List<int> _productIds = [];

    /// <summary>Products the assistant looked up, in the order they first came up.</summary>
    public IReadOnlyList<int> ProductIds => _productIds;

    public ChatHandoffReason? HandoffReason { get; private set; }

    public string? HandoffSummary { get; private set; }

    public IList<AITool> Functions =>
    [
        AIFunctionFactory.Create(SearchProductsAsync, "search_products",
            "Searches the shop's visible products. Returns at most 8, each with its slug, current price in the " +
            "conversation's currency, sale, whether it is in stock or quote-only, and its page path."),
        AIFunctionFactory.Create(GetProductAsync, "get_product",
            "Gets one product by its slug: description, specs, compatibility, warranty, price, sale, stock and " +
            "the titles of its drivers and documents."),
        AIFunctionFactory.Create(ListCategoriesAsync, "list_categories",
            "Lists the shop's product categories with their slugs."),
        AIFunctionFactory.Create(GetStoreContactAsync, "get_store_contact",
            "Gets the shop's public contact details: name, phone, Zalo, WhatsApp, email and address."),
        AIFunctionFactory.Create(RequestStaff, "request_staff",
            "Asks staff to take over. The chat window then shows a short form for the customer's name and phone. " +
            "Use it for quotes, quote-only prices, discounts, large or international orders, complaints, " +
            "warranty claims, a request for a person, or questions the tools cannot answer."),
    ];

    public async Task<IReadOnlyList<ChatProductResult>> SearchProductsAsync(
        [Description("Words to search for in product names, such as \"máy in 80mm\" or \"2D scanner\".")]
        string? keyword,
        [Description("Optional category slug from list_categories.")] string? categorySlug,
        [Description("Optional highest price in the conversation's currency.")] decimal? maxPrice,
        [Description("True to list only products on sale now.")] bool onSaleOnly,
        CancellationToken cancellationToken)
    {
        int? categoryId = null;
        if (!string.IsNullOrWhiteSpace(categorySlug))
        {
            var categories = await catalog.GetCategoriesAsync(cancellationToken);
            var category = categories.FirstOrDefault(item =>
                string.Equals(item.Vi.Slug, categorySlug.Trim(), StringComparison.OrdinalIgnoreCase)
                || string.Equals(item.En.Slug, categorySlug.Trim(), StringComparison.OrdinalIgnoreCase));
            if (category is null)
            {
                return [];
            }

            categoryId = category.Id;
        }

        var search = keyword?.Trim();
        var page = await catalog.SearchAsync(
            new CatalogQuery
            {
                Language = language,
                Search = string.IsNullOrEmpty(search) ? null : search[..Math.Min(search.Length, 100)],
                CategoryId = categoryId,
                MaxPrice = maxPrice is > 0 ? maxPrice : null,
                Currency = currency,
                OnSale = onSaleOnly,
                PageSize = MaxSearchResults,
            },
            cancellationToken);

        var ids = page.Items.Select(card => card.Id).ToArray();
        var stock = await catalog.GetCardsWithStockAsync(ids, language, cancellationToken);
        Remember(ids);

        return
        [
            .. page.Items.Select(card => ToResult(
                card, stock.TryGetValue(card.Id, out var withStock) && withStock.Stock > 0)),
        ];
    }

    public async Task<ChatProductDetail?> GetProductAsync(
        [Description("The product's slug from search_products.")] string slug,
        CancellationToken cancellationToken)
    {
        if (string.IsNullOrWhiteSpace(slug))
        {
            return null;
        }

        var product = await catalog.GetBySlugAsync(slug.Trim(), language, cancellationToken);
        if (product is null)
        {
            return null;
        }

        Remember([product.Id]);
        var text = language == Language.En ? product.En : product.Vi;
        var description = text.Description.Length > MaxDescriptionLength
            ? text.Description[..MaxDescriptionLength] + "…"
            : text.Description;
        var card = new ProductCardDto(
            product.Id, product.Sku, text.Name, text.Slug, null, product.PriceVnd, product.PriceUsd,
            product.IsQuoteOnly, product.Sale);
        var category = product.Category is null
            ? null
            : language == Language.En ? product.Category.En.Name : product.Category.Vi.Name;

        return new ChatProductDetail(
            ToResult(card, product.InStock),
            product.Brand,
            category,
            description,
            text.Compatibility,
            product.Specs,
            product.WarrantyMonths,
            [.. product.Downloads.Select(download => download.Title)]);
    }

    public async Task<IReadOnlyList<ChatCategoryResult>> ListCategoriesAsync(CancellationToken cancellationToken)
    {
        var categories = await catalog.GetCategoriesAsync(cancellationToken);
        return
        [
            .. categories.Select(category => language == Language.En
                ? new ChatCategoryResult(category.En.Name, category.En.Slug)
                : new ChatCategoryResult(category.Vi.Name, category.Vi.Slug)),
        ];
    }

    public async Task<ChatStoreContact> GetStoreContactAsync(CancellationToken cancellationToken)
    {
        var contact = await store.GetContactAsync(cancellationToken);
        return new ChatStoreContact(
            contact.StoreName,
            contact.Phone,
            contact.ZaloPhone,
            contact.WhatsAppPhone,
            contact.Email,
            language == Language.En ? contact.Address.En ?? contact.Address.Vi : contact.Address.Vi);
    }

    public string RequestStaff(
        [Description("Why staff should take over.")] ChatHandoffReason reason,
        [Description("One or two sentences for staff: what the customer needs, products and quantities.")]
        string summary)
    {
        HandoffReason = Enum.IsDefined(reason) ? reason : ChatHandoffReason.Other;
        var trimmed = summary?.Trim() ?? string.Empty;
        HandoffSummary = trimmed.Length > ChatService.MaxSummaryLength
            ? trimmed[..ChatService.MaxSummaryLength]
            : trimmed;
        return "The chat window now shows a form for the customer's name and phone number. Tell the customer " +
            "that a staff member will contact them after they send it, and do not promise anything for staff.";
    }

    private void Remember(IEnumerable<int> ids)
    {
        foreach (var id in ids)
        {
            if (!_productIds.Contains(id))
            {
                _productIds.Add(id);
            }
        }
    }

    private ChatProductResult ToResult(ProductCardDto card, bool inStock)
    {
        var path = $"/{(language == Language.En ? "en" : "vi")}/products/{card.Slug}";
        if (card.IsQuoteOnly)
        {
            return new ChatProductResult(card.Slug, card.Sku, card.Name, null, null, null, null, true, inStock, path);
        }

        var price = currency == CurrencyCode.Usd ? card.PriceUsd : card.PriceVnd;
        var salePrice = card.Sale is null ? (decimal?)null
            : currency == CurrencyCode.Usd ? card.Sale.PriceUsd : card.Sale.PriceVnd;
        return new ChatProductResult(
            card.Slug,
            card.Sku,
            card.Name,
            Format(salePrice ?? price),
            salePrice is null ? null : Format(price),
            card.Sale?.Percent,
            card.Sale?.EndAt,
            false,
            inStock,
            path);
    }

    private string? Format(decimal? amount) =>
        amount is not { } value ? null
        : currency == CurrencyCode.Usd
            ? "$" + value.ToString("#,##0.00", CultureInfo.InvariantCulture)
            : value.ToString("#,##0", _vietnamese) + " ₫";
}
