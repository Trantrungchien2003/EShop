using System.Globalization;
using System.Text.RegularExpressions;
using Shop.Application.Carts;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Application.Stores;
using Shop.Domain.Common;

namespace Shop.Application.Quotes;

/// <summary>Prices a set of products and renders the quote a customer downloads as a PDF.</summary>
public partial class QuoteService(
    ICatalogRepository catalog,
    IStoreSettingsRepository storeSettings,
    IQuotePdfRenderer renderer,
    TimeProvider timeProvider)
{
    public const int MaxCustomerNameLength = 100;

    /// <summary>Vietnam has no daylight saving time, so its offset never changes.</summary>
    private static readonly TimeSpan _vietnamOffset = TimeSpan.FromHours(7);

    public async Task<QuotePdf> CreatePdfAsync(QuoteRequest request, CancellationToken cancellationToken)
    {
        ArgumentNullException.ThrowIfNull(request);

        var customerName = Validate(request);
        var language = request.Language!.Value;
        var currency = request.Currency!.Value;

        var productIds = request.Items.Select(item => item.ProductId).ToArray();
        var productsById = await catalog.GetCardsWithStockAsync(productIds, language, cancellationToken);
        var settings = await storeSettings.FindAsync(cancellationToken);

        var store = settings is null
            ? new QuoteStore(null, null, null, null, null)
            : new QuoteStore(
                settings.StoreName,
                language == Language.Vi ? settings.AddressVi ?? settings.AddressEn : settings.AddressEn ?? settings.AddressVi,
                settings.Phone,
                settings.Email,
                settings.TaxCode);

        var createdAt = timeProvider.GetUtcNow();
        var quote = QuoteCalculator.Calculate(
            language, currency, createdAt, customerName, store, request.Items, productsById);

        if (quote.Lines.Count == 0)
        {
            throw new InvalidValueException(new Dictionary<string, string[]>
            {
                ["items"] = ["None of these products can be quoted."],
            });
        }

        var date = createdAt.ToOffset(_vietnamOffset).ToString("yyyyMMdd", CultureInfo.InvariantCulture);
        var fileName = language == Language.Vi ? $"bao-gia-{date}.pdf" : $"quote-{date}.pdf";
        return new QuotePdf(renderer.Render(quote), fileName);
    }

    /// <returns>The customer name with its spaces tidied, or null when it is empty.</returns>
    private static string? Validate(QuoteRequest request)
    {
        Dictionary<string, string[]> errors = [];

        if (request.Language is not { } language || !Enum.IsDefined(language))
        {
            errors["language"] = ["A valid language is required."];
        }

        if (request.Currency is not { } currency || !Enum.IsDefined(currency))
        {
            errors["currency"] = ["A valid currency is required."];
        }

        if (request.Items is { Length: 0 })
        {
            errors["items"] = ["A quote needs at least one product."];
        }
        else
        {
            CartService.ValidateItems(request.Items, errors);
        }

        var customerName = string.IsNullOrWhiteSpace(request.CustomerName)
            ? null
            : Whitespace().Replace(request.CustomerName.Trim(), " ");
        if (customerName is { Length: > MaxCustomerNameLength })
        {
            errors["customerName"] = [$"The name must be at most {MaxCustomerNameLength} characters."];
        }

        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        return customerName;
    }

    /// <summary>Line breaks and tabs too, so a name cannot break the layout of the PDF.</summary>
    [GeneratedRegex(@"\s+", RegexOptions.CultureInvariant)]
    private static partial Regex Whitespace();
}
