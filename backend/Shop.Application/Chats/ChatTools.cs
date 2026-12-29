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

    /// <summary>Longest spec value the search passes on; real values such as "Bluetooth" are short.</summary>
    public const int MaxSpecFilterLength = 50;

    private static readonly CultureInfo _vietnamese = CultureInfo.GetCultureInfo("vi-VN");

    private readonly List<int> _productIds = [];

    /// <summary>Products the assistant looked up, in the order they first came up.</summary>
    public IReadOnlyList<int> ProductIds => _productIds;

    public ChatHandoffReason? HandoffReason { get; private set; }

    public string? HandoffSummary { get; private set; }

    public IList<AITool> Functions =>
    [
        AIFunctionFactory.Create(SearchProductsAsync, "search_products",
            "Searches the shop's visible products by words, category, price or connection (printers and scanners " +
            "also by paper width or barcode type). Returns at most 8, each with its slug, current price in the " +
            "conversation's currency, sale, whether it is in stock or quote-only, specs and page path. When nothing " +
            "matches, search once more with only the kind of product as the keyword, such as \"tai nghe\", and read " +
            "the specs before saying the shop does not have it."),
        AIFunctionFactory.Create(GetProductAsync, "get_product",
            "Gets one product by its slug or model code (SKU): description, specs, compatibility, warranty, price, " +
            "sale, quantity price tiers, stock and the titles of its drivers and documents."),
        AIFunctionFactory.Create(ListCategoriesAsync, "list_categories",
            "Lists the shop's product categories with their slugs."),
        AIFunctionFactory.Create(GetStoreContactAsync, "get_store_contact",
            "Gets the shop's public contact details: name, phone, Zalo, WhatsApp, email and address."),
        AIFunctionFactory.Create(RequestStaff, "request_staff",
            "Hands the conversation to staff: the chat window then shows, right below your reply, a button that " +
            "opens a short request form with your summary. Call it, rather than only saying staff will help, for " +
            "quotes, quote-only prices, discounts or better prices, many units or wholesale prices, delivery " +
            "outside Vietnam, complaints, broken products, warranty claims or repairs, a request for a person, or " +
            "questions the tools cannot answer."),
    ];

    public async Task<IReadOnlyList<ChatProductResult>> SearchProductsAsync(
        [Description("A few words that appear in product names, such as \"máy quét\", \"tai nghe\", " +
            "\"không dây\" or \"scanner\"; every word must match. Put a connection, paper width or barcode type " +
            "(such as 2D) in its own parameter, never here. Leave out other needs, such as battery size, water " +
            "resistance or power: read them in the specs of the results.")]
        string? keyword,
        [Description("Optional category slug from list_categories.")] string? categorySlug,
        [Description("Optional highest price in the conversation's currency.")] decimal? maxPrice,
        [Description("True to list only products on sale now.")] bool onSaleOnly,
        [Description("Optional connection the product must have: \"USB\", \"LAN\", \"RS232\", \"WiFi\", " +
            "\"Bluetooth\", \"2.4G\" (wireless with a USB receiver), \"4G\", \"NFC\" or \"3.5mm\" (audio jack). " +
            "To find any wireless product, put \"không dây\" or \"wireless\" in keyword instead.")]
        string? connectivity = null,
        [Description("Optional paper width of a printer: \"58mm\", \"80mm\" or \"110mm\".")] string? paperWidth = null,
        [Description("Optional barcode type a scanner must read: \"1D\" or \"2D\".")] string? barcodeType = null,
        CancellationToken cancellationToken = default)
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
                Connectivity = SpecFilter(connectivity),
                PaperWidth = SpecFilter(paperWidth),
                BarcodeType = SpecFilter(barcodeType),
                PageSize = MaxSearchResults,
            },
            cancellationToken);

        var ids = page.Items.Select(card => card.Id).ToArray();
        var stock = await catalog.GetCardsWithStockAsync(ids, language, null, cancellationToken);
        var specs = await catalog.GetSpecsAsync(ids, cancellationToken);
        Remember(ids);

        return
        [
            .. page.Items.Select(card => ToResult(
                card,
                stock.TryGetValue(card.Id, out var withStock) && withStock.Stock > 0,
                specs.TryGetValue(card.Id, out var productSpecs) && productSpecs.Count > 0 ? productSpecs : null)),
        ];
    }

    public async Task<object> GetProductAsync(
        [Description("The product's slug from search_products, or its model code such as OCPP-80A.")] string slug,
        CancellationToken cancellationToken)
    {
        var key = slug?.Trim();
        var product = string.IsNullOrEmpty(key) ? null : await catalog.GetBySlugAsync(key, language, cancellationToken);
        if (product is null && !string.IsNullOrEmpty(key)
            && await catalog.GetSlugBySkuAsync(key, language, cancellationToken) is { } found)
        {
            product = await catalog.GetBySlugAsync(found, language, cancellationToken);
        }

        if (product is null)
        {
            return new
            {
                Notice = "Nothing matched this key. Use search_products with words from the product name or its " +
                    "model code before deciding whether the shop sells it.",
            };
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
            product.PriceTiers,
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
        [Description("Use Repair for faulty devices, warranty claims and repair requests.")] ChatHandoffReason reason,
        [Description("One or two sentences for staff: what the customer needs, products and quantities.")]
        string summary)
    {
        HandoffReason = Enum.IsDefined(reason) ? reason : ChatHandoffReason.Other;
        var trimmed = summary?.Trim() ?? string.Empty;
        HandoffSummary = trimmed.Length > ChatService.MaxSummaryLength
            ? trimmed[..ChatService.MaxSummaryLength]
            : trimmed;
        var form = reason == ChatHandoffReason.Repair
            ? "Tell the customer the button below opens a repair request form with your summary. Ask them to submit it with their phone number."
            : "Ask the customer to press the button below and send the short request form with your summary and a phone number or email.";
        return form + " Staff " +
            "receive nothing until then, so do not say that you sent or forwarded anything, and do not promise " +
            "anything for staff, including how soon they will reply.";
    }

    /// <summary>One spec value to filter by, as the catalog's filters take it, or none.</summary>
    private static string[] SpecFilter(string? value)
    {
        var trimmed = value?.Trim();
        return string.IsNullOrEmpty(trimmed) ? [] : [trimmed[..Math.Min(trimmed.Length, MaxSpecFilterLength)]];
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

    private ChatProductResult ToResult(
        ProductCardDto card, bool inStock, IReadOnlyDictionary<string, string[]>? specs = null)
    {
        var path = $"/{(language == Language.En ? "en" : "vi")}/products/{card.Slug}";
        if (card.IsQuoteOnly)
        {
            return new ChatProductResult(
                card.Slug, card.Sku, card.Name, null, null, null, null, true, inStock, path, specs);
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
            path,
            specs);
    }

    private string? Format(decimal? amount) =>
        amount is not { } value ? null
        : currency == CurrencyCode.Usd
            ? "$" + value.ToString("#,##0.00", CultureInfo.InvariantCulture)
            : value.ToString("#,##0", _vietnamese) + " ₫";
}
