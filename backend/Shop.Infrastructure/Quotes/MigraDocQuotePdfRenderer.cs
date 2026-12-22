using System.Globalization;
using Microsoft.Extensions.Options;
using MigraDoc.DocumentObjectModel;
using MigraDoc.DocumentObjectModel.Tables;
using MigraDoc.Rendering;
using Shop.Application.Quotes;
using Shop.Domain.Common;
using Shop.Infrastructure.Notifications;

namespace Shop.Infrastructure.Quotes;

/// <summary>Lays out a quote on A4 pages with MigraDoc, in the storefront's colors and font.</summary>
public sealed class MigraDocQuotePdfRenderer(IOptions<SiteOptions> siteOptions) : IQuotePdfRenderer
{
    private const string DateFormat = "dd/MM/yyyy HH:mm";

    private const double ContentWidthCm = 17.4;

    private const double TotalsWidthCm = 8.8;

    /// <summary>MigraDoc moves a table left by its cell padding, so that the text lines up with the margin.</summary>
    private const double CellPaddingPt = 4;

    private static readonly TimeSpan _vietnamOffset = TimeSpan.FromHours(7);

    private static readonly CultureInfo _vndCulture = CultureInfo.GetCultureInfo("vi-VN");

    private static readonly CultureInfo _usdCulture = CultureInfo.GetCultureInfo("en-US");

    // The .shop-theme colors in frontend/app/globals.css.
    private static readonly Color _ink = Color.FromRgb(0x0b, 0x25, 0x45);

    private static readonly Color _accent = Color.FromRgb(0x19, 0x71, 0xc2);

    private static readonly Color _muted = Color.FromRgb(0x4a, 0x63, 0x80);

    private static readonly Color _rule = Color.FromRgb(0xcf, 0xe2, 0xf7);

    private static readonly Color _headFill = Color.FromRgb(0xee, 0xf5, 0xfd);

    public byte[] Render(QuoteDocument quote)
    {
        ArgumentNullException.ThrowIfNull(quote);

        QuoteFontResolver.Install();
        var texts = QuoteTexts.For(quote.Language);

        var renderer = new PdfDocumentRenderer { Document = CreateDocument(quote, texts) };
        renderer.RenderDocument();

        using var stream = new MemoryStream();
        renderer.PdfDocument.Save(stream, closeStream: false);
        return stream.ToArray();
    }

    private Document CreateDocument(QuoteDocument quote, QuoteTexts texts)
    {
        var document = new Document();
        document.Info.Title = texts.Title;
        if (quote.Store.Name is { } storeName)
        {
            document.Info.Author = storeName;
        }

        var normal = document.Styles[StyleNames.Normal]!;
        normal.Font.Name = QuoteFontResolver.FamilyName;
        normal.Font.Size = 9.5;
        normal.Font.Color = _ink;

        var section = document.AddSection();
        section.PageSetup = document.DefaultPageSetup.Clone();
        section.PageSetup.PageFormat = PageFormat.A4;
        section.PageSetup.TopMargin = Unit.FromCentimeter(1.6);
        section.PageSetup.BottomMargin = Unit.FromCentimeter(2);
        section.PageSetup.LeftMargin = Unit.FromCentimeter(1.8);
        section.PageSetup.RightMargin = Unit.FromCentimeter(1.8);

        var siteUrl = GetSiteUrl();
        AddStore(section, quote.Store, siteUrl, texts);
        AddTitle(section, quote, texts);
        AddLines(section, quote, texts);
        AddTotals(section, quote, texts);
        AddNotes(section, quote, siteUrl, texts);
        AddFooter(section, texts);
        return document;
    }

    private static void AddStore(Section section, QuoteStore store, string? siteUrl, QuoteTexts texts)
    {
        var name = store.Name ?? (siteUrl is null ? null : new Uri(siteUrl).Host);
        if (name is not null)
        {
            var heading = section.AddParagraph(name);
            heading.Format.Font.Size = 14;
            heading.Format.Font.Bold = true;
            heading.Format.Font.Color = _accent;
            heading.Format.SpaceAfter = Unit.FromPoint(3);
        }

        List<string> contactParts = [];
        if (store.Phone is { } phone)
        {
            contactParts.Add($"{texts.Phone}: {phone}");
        }

        if (store.Email is { } email)
        {
            contactParts.Add($"{texts.Email}: {email}");
        }

        string?[] lines =
        [
            store.Address,
            contactParts.Count > 0 ? string.Join("   ·   ", contactParts) : null,
            store.TaxCode is { } taxCode ? $"{texts.TaxCode}: {taxCode}" : null,
            siteUrl,
        ];

        foreach (var line in lines.OfType<string>())
        {
            var paragraph = section.AddParagraph(line);
            paragraph.Format.Font.Size = 8.5;
            paragraph.Format.Font.Color = _muted;
        }
    }

    private static void AddTitle(Section section, QuoteDocument quote, QuoteTexts texts)
    {
        var title = section.AddParagraph(texts.Title);
        title.Format.Alignment = ParagraphAlignment.Center;
        title.Format.Font.Size = 18;
        title.Format.Font.Bold = true;
        title.Format.SpaceBefore = Unit.FromPoint(16);
        title.Format.SpaceAfter = Unit.FromPoint(10);

        AddField(section, texts.CreatedAt, $"{FormatDate(quote.CreatedAt)} ({texts.VietnamTime})");
        if (quote.CustomerName is { } customerName)
        {
            AddField(section, texts.To, customerName);
        }

        AddField(section, texts.Currency, quote.Currency == CurrencyCode.Vnd ? "VND" : "USD");
        section.LastParagraph!.Format.SpaceAfter = Unit.FromPoint(10);
    }

    private static void AddField(Section section, string label, string value)
    {
        var paragraph = section.AddParagraph();
        paragraph.AddFormattedText($"{label}: ", TextFormat.Bold);
        paragraph.AddText(value);
        paragraph.Format.SpaceAfter = Unit.FromPoint(2);
    }

    private static void AddLines(Section section, QuoteDocument quote, QuoteTexts texts)
    {
        var table = section.AddTable();
        table.Borders.Color = _rule;
        table.Borders.Width = 0.5;
        table.TopPadding = Unit.FromPoint(4);
        table.BottomPadding = Unit.FromPoint(4);
        table.LeftPadding = Unit.FromPoint(CellPaddingPt);
        table.RightPadding = Unit.FromPoint(CellPaddingPt);

        table.AddColumn(Unit.FromCentimeter(1));
        table.AddColumn(Unit.FromCentimeter(6.8));
        table.AddColumn(Unit.FromCentimeter(1.2)).Format.Alignment = ParagraphAlignment.Right;
        table.AddColumn(Unit.FromCentimeter(4.4)).Format.Alignment = ParagraphAlignment.Right;
        table.AddColumn(Unit.FromCentimeter(4)).Format.Alignment = ParagraphAlignment.Right;

        var head = table.AddRow();
        head.HeadingFormat = true;
        head.Shading.Color = _headFill;
        head.Format.Font.Bold = true;
        head.VerticalAlignment = VerticalAlignment.Center;
        string[] headings = [texts.Number, texts.Product, texts.Quantity, texts.UnitPrice, texts.LineTotal];
        for (var index = 0; index < headings.Length; index++)
        {
            head.Cells[index].AddParagraph(headings[index]);
        }

        for (var index = 0; index < quote.Lines.Count; index++)
        {
            var line = quote.Lines[index];
            var row = table.AddRow();
            row.KeepWith = 0;

            row.Cells[0].AddParagraph((index + 1).ToString(CultureInfo.InvariantCulture));

            var product = row.Cells[1];
            product.AddParagraph(line.Name).Format.Font.Bold = true;
            AddSmall(product, $"{texts.Sku}: {line.Sku}");
            if (StatusText(line.Status, texts) is { } status)
            {
                AddSmall(product, status);
            }

            row.Cells[2].AddParagraph(line.Quantity.ToString(CultureInfo.InvariantCulture));

            if (line.UnitPrice is { } unitPrice && line.LineTotal is { } lineTotal)
            {
                row.Cells[3].AddParagraph(FormatMoney(unitPrice, quote.Currency));
                if (line.DiscountPercent > 0 && line.OriginalUnitPrice is { } originalUnitPrice)
                {
                    AddSmall(
                        row.Cells[3],
                        $"{texts.OriginalPrice} {FormatMoney(originalUnitPrice, quote.Currency)}, \u2212{line.DiscountPercent}%");
                }

                row.Cells[4].AddParagraph(FormatMoney(lineTotal, quote.Currency));
            }
            else
            {
                row.Cells[3].AddParagraph(texts.ContactForPrice);
                row.Cells[4].AddParagraph("\u2014");
            }
        }
    }

    private static void AddTotals(Section section, QuoteDocument quote, QuoteTexts texts)
    {
        var table = section.AddTable();
        // Ends where the table of products ends.
        table.Rows.LeftIndent = Unit.FromPoint(Unit.FromCentimeter(ContentWidthCm - TotalsWidthCm).Point - CellPaddingPt);
        table.TopPadding = Unit.FromPoint(3);
        table.BottomPadding = Unit.FromPoint(3);
        table.LeftPadding = Unit.FromPoint(CellPaddingPt);
        table.RightPadding = Unit.FromPoint(CellPaddingPt);
        table.AddColumn(Unit.FromCentimeter(TotalsWidthCm - 4)).Format.Alignment = ParagraphAlignment.Right;
        table.AddColumn(Unit.FromCentimeter(4)).Format.Alignment = ParagraphAlignment.Right;

        var first = AddTotalRow(table, texts.Subtotal, FormatMoney(quote.Subtotal, quote.Currency));
        first.TopPadding = Unit.FromPoint(8);

        if (quote.Savings > 0)
        {
            AddTotalRow(table, texts.Discount, $"\u2212{FormatMoney(quote.Savings, quote.Currency)}");
        }

        var total = AddTotalRow(table, texts.Total, FormatMoney(quote.Total, quote.Currency));
        total.Format.Font.Bold = true;
        total.Format.Font.Size = 11;
        total.Cells[1].Format.Font.Color = _accent;
        total.Borders.Top.Color = _rule;
        total.Borders.Top.Width = 0.5;

        if (quote.Lines.Any(line => line.Status == QuoteLineStatus.QuoteOnly))
        {
            var note = section.AddParagraph(texts.TotalExcludesQuoteOnly);
            note.Format.Alignment = ParagraphAlignment.Right;
            note.Format.Font.Size = 8.5;
            note.Format.Font.Color = _muted;
            note.Format.SpaceBefore = Unit.FromPoint(2);
        }
    }

    private static Row AddTotalRow(Table table, string label, string amount)
    {
        var row = table.AddRow();
        row.Cells[0].AddParagraph(label);
        row.Cells[1].AddParagraph(amount);
        return row;
    }

    private static void AddNotes(Section section, QuoteDocument quote, string? siteUrl, QuoteTexts texts)
    {
        var heading = section.AddParagraph(texts.Notes);
        heading.Format.Font.Bold = true;
        heading.Format.SpaceBefore = Unit.FromPoint(16);
        heading.Format.SpaceAfter = Unit.FromPoint(3);
        heading.Format.KeepWithNext = true;

        List<string> notes = [texts.PricesAtCreation];
        if (quote.SaleEndsAt is { } saleEndsAt)
        {
            notes.Add(string.Format(CultureInfo.InvariantCulture, texts.SaleEndsAt, FormatDate(saleEndsAt)));
        }

        notes.Add(texts.Shipping);

        var orderAt = siteUrl ?? quote.Store.Phone;
        if (orderAt is not null)
        {
            notes.Add(string.Format(CultureInfo.InvariantCulture, texts.OrderAt, orderAt));
        }

        foreach (var note in notes)
        {
            var paragraph = section.AddParagraph($"\u2022  {note}");
            paragraph.Format.LeftIndent = Unit.FromCentimeter(0.4);
            paragraph.Format.FirstLineIndent = Unit.FromCentimeter(-0.4);
            paragraph.Format.SpaceAfter = Unit.FromPoint(2);
        }
    }

    private static void AddFooter(Section section, QuoteTexts texts)
    {
        var footer = section.Footers.Primary.AddParagraph();
        footer.Format.Alignment = ParagraphAlignment.Center;
        footer.Format.Font.Size = 8;
        footer.Format.Font.Color = _muted;
        footer.AddText($"{texts.Page} ");
        footer.AddPageField();
        footer.AddText("/");
        footer.AddNumPagesField();
    }

    private static void AddSmall(Cell cell, string text)
    {
        var paragraph = cell.AddParagraph(text);
        paragraph.Format.Font.Size = 8;
        paragraph.Format.Font.Color = _muted;
        paragraph.Format.SpaceBefore = Unit.FromPoint(1);
    }

    private static string? StatusText(QuoteLineStatus status, QuoteTexts texts) => status switch
    {
        QuoteLineStatus.OutOfStock => texts.OutOfStock,
        QuoteLineStatus.NotEnoughStock => texts.NotEnoughStock,
        QuoteLineStatus.QuoteOnly => texts.QuoteOnly,
        _ => null,
    };

    /// <summary>Like the storefront: VND as "1.290.000 ₫" and USD as "$52.50" in either language.</summary>
    private static string FormatMoney(decimal amount, CurrencyCode currency) => currency == CurrencyCode.Vnd
        ? amount.ToString("C0", _vndCulture)
        : amount.ToString("C2", _usdCulture);

    private static string FormatDate(DateTimeOffset value) =>
        value.ToOffset(_vietnamOffset).ToString(DateFormat, CultureInfo.InvariantCulture);

    private string? GetSiteUrl()
    {
        var baseUrl = siteOptions.Value.BaseUrl;
        return Uri.TryCreate(baseUrl, UriKind.Absolute, out var uri) ? uri.GetLeftPart(UriPartial.Authority) : null;
    }
}
