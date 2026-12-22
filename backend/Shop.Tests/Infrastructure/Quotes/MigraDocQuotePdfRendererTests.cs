using Microsoft.Extensions.Options;
using PdfSharp.Pdf.IO;
using Shop.Application.Quotes;
using Shop.Domain.Common;
using Shop.Infrastructure.Notifications;
using Shop.Infrastructure.Quotes;

namespace Shop.Tests.Infrastructure.Quotes;

public class MigraDocQuotePdfRendererTests
{
    private static readonly DateTimeOffset _createdAt = new(2026, 12, 22, 6, 30, 0, TimeSpan.Zero);

    [Theory]
    [InlineData(Language.Vi, CurrencyCode.Vnd)]
    [InlineData(Language.En, CurrencyCode.Usd)]
    public void RendersOnePageForAShortQuote(Language language, CurrencyCode currency)
    {
        var quote = Quote(language, currency, lineCount: 3, new QuoteStore(
            "Cửa hàng thử nghiệm", "12 Đường Số 1, Quận 1", "0912345678", "shop@example.com", "0123456789"));

        var pdf = Render(quote);

        Assert.Equal("%PDF-"u8.ToArray(), pdf[..5]);
        Assert.Equal(1, PageCount(pdf));
    }

    [Fact]
    public void BreaksALongQuoteOverSeveralPages()
    {
        var quote = Quote(Language.Vi, CurrencyCode.Vnd, lineCount: 50, new QuoteStore(null, null, null, null, null));

        Assert.True(PageCount(Render(quote)) > 1);
    }

    [Fact]
    public void EmbedsTheFontsItUses()
    {
        var resolver = new QuoteFontResolver();

        var regular = resolver.ResolveTypeface(QuoteFontResolver.FamilyName, bold: false, italic: false);
        var bold = resolver.ResolveTypeface(QuoteFontResolver.FamilyName, bold: true, italic: false);

        Assert.NotEqual(regular.FaceName, bold.FaceName);
        Assert.NotEmpty(resolver.GetFont(regular.FaceName));
        Assert.NotEmpty(resolver.GetFont(bold.FaceName));
    }

    private static byte[] Render(QuoteDocument quote) =>
        new MigraDocQuotePdfRenderer(Options.Create(new SiteOptions { BaseUrl = "https://shop.example.com/" }))
            .Render(quote);

    private static int PageCount(byte[] pdf)
    {
        using var stream = new MemoryStream(pdf);
        using var document = PdfReader.Open(stream, PdfDocumentOpenMode.Import);
        return document.PageCount;
    }

    private static QuoteDocument Quote(Language language, CurrencyCode currency, int lineCount, QuoteStore store)
    {
        var lines = Enumerable.Range(1, lineCount)
            .Select(number => (number % 4) switch
            {
                0 => new QuoteLine($"QO-{number}", $"Máy in nhiệt khổ 80 mm số {number}", 1, QuoteLineStatus.QuoteOnly, null, null, 0, null),
                1 => new QuoteLine($"SALE-{number}", $"Máy quét mã vạch 2D không dây {number}", 2, QuoteLineStatus.InStock, 1_290_000m, 1_097_000m, 15, 2_194_000m),
                2 => new QuoteLine($"OUT-{number}", $"Ngăn kéo đựng tiền {number}", 1, QuoteLineStatus.OutOfStock, 450_000m, 450_000m, 0, 450_000m),
                _ => new QuoteLine($"LOW-{number}", $"Máy POS bán hàng cảm ứng {number}", 5, QuoteLineStatus.NotEnoughStock, 9_900_000m, 9_900_000m, 0, 49_500_000m),
            })
            .ToList();

        return new QuoteDocument(
            language,
            currency,
            _createdAt,
            "Công ty TNHH Thử Nghiệm",
            store,
            lines,
            Subtotal: 60_000_000m,
            Savings: 386_000m,
            Total: 59_614_000m,
            SaleEndsAt: _createdAt.AddDays(7));
    }
}
