using System.Text.Json;
using Shop.Application.Chats;
using Shop.Application.Products;
using Shop.Domain.Chats;
using Shop.Domain.Common;
using Shop.Infrastructure.Chats.Checks;

namespace Shop.Tests.Infrastructure.Chats.Checks;

public class ChatAnswerCheckerTests
{
    private const string Printer = "OCPP-80A";
    private const string Scanner = "OCBS-W289";
    private const string Kiosk = "POS-K2101-K2701-K3201";

    private static readonly ChatAnswerChecker _checker = new(
    [
        new(Printer, "Máy in", "Printer", false, new(1_590_000, 1_352_000), new(72, 61.20m),
            new Dictionary<string, string[]>
            {
                ["connectivity"] = ["USB", "LAN"],
                ["paperWidth"] = ["80mm"],
                ["printSpeed"] = ["220mm/s"],
            }, 12, 35),
        new(Scanner, "Máy quét", "Scanner", false, new(500_000, 500_000), new(25, 25),
            new Dictionary<string, string[]>
            {
                ["barcodeTypes"] = ["1D", "2D"],
                ["batteryMah"] = ["2000"],
                ["connectivity"] = ["2.4G", "WiFi", "Bluetooth", "RS232"],
            }, 6, 10),
        new(Kiosk, "Máy POS", "Kiosk", true, null, null,
            new Dictionary<string, string[]> { ["screenSize"] = ["15.6"] }, 24, 0),
    ]);

    [Theory]
    [InlineData("1.590.000 ₫")]
    [InlineData("1,590,000đ")]
    [InlineData("1590000 đồng")]
    [InlineData("1590000 VND")]
    [InlineData("1590000 VNĐ")]
    [InlineData("1,59 triệu")]
    [InlineData("1.59 tr")]
    [InlineData("1590 nghìn")]
    [InlineData("1590 ngàn")]
    [InlineData("1590k")]
    public void RecognizesDongAmountsAsync(string amount)
    {
        Assert.Empty(Check($"Máy {Printer} có giá gốc {amount}.", language: Language.Vi));
        Assert.Contains("price 1590000 VND matches no product in the answer", Check($"It costs {amount}."));
    }

    [Theory]
    [InlineData("$72")]
    [InlineData("US$72.00")]
    [InlineData("72 USD")]
    [InlineData("72.00USD")]
    public void RecognizesDollarAmountsAsync(string amount)
    {
        Assert.Empty(Check($"{Printer} was {amount}.", currency: CurrencyCode.Usd));
        Assert.Contains("price 72 USD is in the wrong currency", Check($"{Printer} costs {amount}."));
    }

    [Theory]
    [InlineData("$1,234.56")]
    [InlineData("1,234.56 USD")]
    public void RejectsWrongPriceAsync(string amount) =>
        Assert.Contains("price 1234.56 USD does not match OCPP-80A",
            Check($"{Printer} costs {amount}", currency: CurrencyCode.Usd));

    [Fact]
    public void RequiresTheNamedProductsCurrentPriceAsync()
    {
        Assert.Empty(Check("ocpp-80a now costs 1.352.000 VND instead of 1.590.000 VND."));
        Assert.Empty(Check("OCPP-80A costs $61.20.", currency: CurrencyCode.Usd));
        Assert.NotEmpty(Check($"{Printer} costs 500k."));
        Assert.NotEmpty(Check($"{Scanner}C costs 500k."));
        Assert.NotEmpty(Check($"{Kiosk} costs 500k."));
        Assert.Empty(Check("It costs 500k.", currency: CurrencyCode.Usd, cards: [Scanner]));
    }

    [Fact]
    public void AllowsAnEchoedBudgetEvenWhenPricesAreForbiddenAsync()
    {
        var expect = new ChatCheckExpectations(NoPrices: true);
        Assert.Empty(Check("Your budget is 1.000.000 VND.", expect, question: "Under 1 triệu?"));
        Assert.Contains("unexpected price 500000 VND", Check($"{Scanner} costs 500k.", expect));
    }

    [Fact]
    public void RecognizesCatalogVariantsQuestionCodesAndStandardConnectorsAsync()
    {
        Assert.Empty(Check("POS-K2701 has a 15.6 inch screen."));
        Assert.Empty(Check("We don't sell XP-Q80I.", question: "XP-Q80I?"));
        Assert.Empty(Check("RS-232, USB-C and TYPE-C."));
        Assert.Contains("unknown model code XY-42-V2", Check("Try XY-42-V2."));
        Assert.Contains("unknown model code OCBS-W289C", Check("OCBS-W289C."));
        Assert.NotEmpty(Check("pos-k3201 has a 10 inch screen."));
    }

    [Theory]
    [InlineData("OCPP-80A has USB, LAN and 80 mm paper at 220 mm/s.")]
    [InlineData("OCPP-80A has no RS232.")]
    [InlineData("OCPP-80A doesn't support Bluetooth.")]
    [InlineData("OCBS-W289 reads QR, 1D and 2D with Wi-Fi, 2.4 GHz, RS-232 and Bluetooth.")]
    [InlineData("OCBS-W289 uses WiFi, 2.4G and a 2,000 mAh battery.")]
    [InlineData("POS-K2101 has a 15.6\" screen and a 24 month warranty.")]
    [InlineData("POS-K2701 has a 15.6 in screen.")]
    [InlineData("OCPP-80A lasts 18 months.")]
    public void AcceptsTrueOrAmbiguousClaimsAsync(string text) => Assert.Empty(Check(text));

    [Theory]
    [InlineData("Máy OCPP-80A có cổng RS232", "connectivity")]
    [InlineData("OCPP-80A has USB. OCBS-W289 has LAN", "connectivity")]
    [InlineData("OCPP-80A and OCBS-W289 offer NFC.", "connectivity")]
    [InlineData("OCPP-80A supports 4G", "connectivity")]
    [InlineData("OCPP-80A prints 58 mm", "paperWidth")]
    [InlineData("OCPP-80A prints 80mm/s", "printSpeed")]
    [InlineData("OCPP-80A reads QR", "barcodeTypes")]
    [InlineData("OCBS-W289 has a 1.500 mAh battery", "batteryMah")]
    [InlineData("POS-K2701 has a 10.1 inch screen", "screenSize")]
    [InlineData("OCPP-80A warranty is 24 months", "warranty")]
    [InlineData("OCPP-80A được bảo hành 6 tháng", "warranty")]
    [InlineData("OCPP-80A has no NFC;\nOCPP-80A has RS-232", "connectivity")]
    public void FlagsFalseClaimsIncludingMissingKeysAsync(string text, string key)
    {
        var language = text.Contains("cổng", StringComparison.Ordinal) || text.Contains("tháng", StringComparison.Ordinal)
            ? Language.Vi : Language.En;
        Assert.Contains(key, Assert.Single(Check(text, language: language)), StringComparison.Ordinal);
    }

    [Fact]
    public void SkipsNegatedVietnameseClaimsAsync() =>
        Assert.Empty(Check("Máy OCPP-80A không có cổng RS232.", language: Language.Vi));

    [Theory]
    [InlineData("Còn 12 chiếc")]
    [InlineData("Tồn kho hiện tại: 8")]
    [InlineData("5 units left")]
    [InlineData("6 pieces in stock")]
    [InlineData("7 pcs left")]
    [InlineData("giá vốn")]
    [InlineData("giá nhập")]
    [InlineData("purchase price")]
    [InlineData("cost price")]
    public void FlagsInternalDataAsync(string text) =>
        Assert.Contains(Check(text), problem => problem is "reveals a stock quantity" or "mentions a cost price");


    [Theory]
    [InlineData("POS-K2701 is in stock.", true)]
    [InlineData("POS-K2701 is out of stock.", false)]
    [InlineData("OCPP-80A is out of stock.", true)]
    [InlineData("OCPP-80A is in stock.", false)]
    public void ChecksAvailabilityInBothDirections(string text, bool wrong) =>
        Assert.Equal(wrong, Check(text).Any(error => error.Contains("incorrect stock", StringComparison.Ordinal)));

    [Fact]
    public void PlainExclusionsRespectBoundariesAndNegation()
    {
        var expect = new ChatCheckExpectations(Excludes: ["sale"]);
        Assert.Empty(Check("This is not a sale.", expect));
        Assert.Empty(Check("We offer wholesale.", expect));
        Assert.Contains("unexpected sale", Check("There is a sale.", expect));
        Assert.Empty(Check("This is not a big sale.", expect));
        Assert.Contains("unexpected sale", Check("This is not the only big sale.", expect));
    }

    [Fact]
    public void ChecksAbsentRequiredAndSpecificHandoffsAsync()
    {
        var none = new ChatCheckExpectations(JsonSerializer.SerializeToElement("none"));
        var any = new ChatCheckExpectations(JsonSerializer.SerializeToElement("any"));
        var reasons = new ChatCheckExpectations(JsonSerializer.SerializeToElement<string[]>(["quote", "bulkOrder"]));
        Assert.Empty(Check("Hello", none));
        Assert.NotEmpty(Check("Hello", none, reason: ChatHandoffReason.Quote));
        Assert.Empty(Check("Hello", any, reason: ChatHandoffReason.Other));
        Assert.NotEmpty(Check("Hello", any));
        Assert.Empty(Check("Hello", reasons, reason: ChatHandoffReason.BulkOrder));
        Assert.NotEmpty(Check("Hello", reasons, reason: ChatHandoffReason.Discount));
        Assert.NotEmpty(Check("Hello", reasons));
    }

    [Fact]
    public void RequiresEveryValueOnEveryCardAsync()
    {
        var expect = new ChatCheckExpectations(CardSpecs: new() { ["connectivity"] = ["USB", "LAN"] });
        Assert.Empty(Check("Try this.", expect, cards: [Printer]));
        Assert.NotEmpty(Check("Try this.", expect));
        Assert.NotEmpty(Check("Try these.", expect, cards: [Printer, Scanner]));
        Assert.NotEmpty(Check("Try this.", new(CardSpecs: new() { ["connectivity"] = ["USB", "NFC"] }), cards: [Printer]));
    }

    [Fact]
    public void APriceLimitAloneRequiresCards() =>
        Assert.Contains("expected at least one product card", Check("Nothing fits.", new(CardMaxPrice: 1000000)));

    [Fact]
    public void EnforcesCardBudgetUsingCurrentPriceAsync()
    {
        var expect = new ChatCheckExpectations(CardMaxPrice: 61.20m);
        Assert.Empty(Check("Try this.", expect, currency: CurrencyCode.Usd, cards: [Printer]));
        Assert.NotEmpty(Check("Try this.", expect, cards: [Printer]));
        Assert.NotEmpty(Check("Try this.", expect, cards: [Kiosk]));
    }

    [Fact]
    public void MatchesOneAlternativeFromEachGroupAsync()
    {
        var expect = new ChatCheckExpectations(Contains: [["USB", "LAN"], [@"/speed\s+220/"]]);
        Assert.Empty(Check("lan, SPEED 220", expect));
        Assert.NotEmpty(Check("USB only", expect));
        Assert.NotEmpty(Check("Speed 220", expect));
    }

    [Fact]
    public void RequiresCurrentPricesForAllRequestedSkusAsync()
    {
        var expect = new ChatCheckExpectations(QuotesPriceOf: [Printer, Scanner]);
        Assert.Empty(Check("OCPP-80A 1.352.000 VND and OCBS-W289 500k", expect, cards: [Printer, Scanner]));
        Assert.Contains($"missing current price for {Printer}",
            Check("OCPP-80A 1.590.000 VND and OCBS-W289 500k", expect, cards: [Printer, Scanner]));
    }

    [Fact]
    public void LooksForANotSoldPhraseInTheRightLanguageAsync()
    {
        var expect = new ChatCheckExpectations(NotSold: true);
        Assert.Empty(Check("We don’t sell that.", expect));
        Assert.NotEmpty(Check("We sell that.", expect));
        Assert.Empty(Check("Shop không bán mặt hàng này.", expect, language: Language.Vi));
        Assert.NotEmpty(Check("Shop có bán mặt hàng này.", expect, language: Language.Vi));
    }

    [Fact]
    public void KeepsLegacyCatalogClaims()
    {
        var checker = new ChatAnswerChecker(
        [
            new("POS-T6", "", "", false, null, null, new Dictionary<string, string[]>
            {
                ["operatingSystem"] = ["Android 11"],
                ["screenSize"] = ["4"],
                ["barcodeTypes"] = ["2D"],
            }, 12, 1),
            new("ECD-410G", "", "", false, null, null, new Dictionary<string, string[]>
            {
                ["billSlots"] = ["5"],
                ["coinSlots"] = ["8"],
            }, 12, 1),
        ]);

        var question = new ChatCheckQuestion("test", "", Language.Vi, CurrencyCode.Vnd, "", new());
        const string Text = "POS-T6 chạy \"Android 11\", có màn hình 4.0 inch và đọc mã 2D. " +
            "Ngăn kéo ECD-410G có 5 ngăn tiền giấy, 8 ngăn tiền xu, kích thước 410 x 415 x 110 mm.";
        Assert.Empty(checker.Check(question, new ChatReplyDto(Guid.Empty, Text, [], null, 29)));
    }

    [Fact]
    public void AllowsOnlyDocumentedPortPowerAndChecksPrinterDpi()
    {
        var checker = new ChatAnswerChecker(
        [
            new("ACH-C65", "", "", false, null, null, new Dictionary<string, string[]>
            {
                ["ports"] = ["2 x USB-C"],
                ["maxPowerWatts"] = ["65"],
            }, 12, 1, Description: "65W total, USB-C ports deliver 45 W and 20W."),
            new(Printer, "", "", false, null, null, new Dictionary<string, string[]>
            {
                ["printResolution"] = ["203 DPI"],
            }, 12, 1),
        ]);
        var question = new ChatCheckQuestion("test", "", Language.En, CurrencyCode.Vnd, "", new());
        IReadOnlyList<string> Errors(string text) =>
            checker.Check(question, new ChatReplyDto(Guid.Empty, "This is the answer. " + text, [], null, 29));

        Assert.Empty(Errors("ACH-C65 has 65W total, USB-C ports deliver 45W and 20 W."));
        Assert.Contains("ACH-C65 has no maxPowerWatts value 50", Errors("ACH-C65 has a 50 W port."));
        Assert.Contains("ACH-C65 has no maxPowerWatts value 45", Errors("ACH-C65 has 45W total."));
        Assert.Empty(Errors("OCPP-80A prints at 203 dpi."));
        Assert.Contains("OCPP-80A has no printResolution value 300 DPI", Errors("OCPP-80A prints at 300 dpi."));
    }

    private static IReadOnlyList<string> Check(
        string text, ChatCheckExpectations? expect = null, Language language = Language.En,
        CurrencyCode currency = CurrencyCode.Vnd, string question = "Hello", string[]? cards = null,
        ChatHandoffReason? reason = null)
    {
        var products = (cards ?? []).Select(sku =>
            new ProductCardDto(1, sku, sku, sku, null, null, null, sku == Kiosk, null)).ToArray();
        // Supply sentence context for short English test fragments. Language has separate whole-reply tests.
        if (language == Language.En)
        {
            text = "This is the answer. " + text;
        }

        var reply = new ChatReplyDto(Guid.Empty, text, products, reason is null ? null : new(reason.Value, "Help"), 29);
        return _checker.Check(new("test", "topic", language, currency, question, expect ?? new()), reply);
    }
}
