using System.Text.Json;
using Shop.Application.Chats;
using Shop.Application.Products;
using Shop.Domain.Chats;
using Shop.Domain.Common;
using Shop.Infrastructure.Chats.Checks;
using Shop.Infrastructure.Persistence.Seeding;

namespace Shop.Tests.Infrastructure.Chats.Checks;

public class ChatReplyExamplesTests
{
    private static readonly ChatAnswerChecker _checker = new(Catalog());
    private static readonly IReadOnlyList<ChatCheckQuestion> _questions = ChatCheckQuestion.Load();

    private static IEnumerable<ChatCheckProduct> Catalog()
    {
        using var data = typeof(SampleDataSeeder).Assembly.GetManifestResourceStream(typeof(SampleDataSeeder), "SampleCatalog.json")!;
        using var catalog = JsonDocument.Parse(data);
        foreach (var item in catalog.RootElement.GetProperty("products").EnumerateArray())
        {
            var sku = item.GetProperty("sku").GetString()!;
            var sale = sku == "OCPP-80A";
            ChatCheckProduct.Price? Price(string key, decimal discounted)
            {
                if (!item.TryGetProperty(key, out var price))
                {
                    return null;
                }

                return new(price.GetDecimal(), sale ? discounted : price.GetDecimal());
            }

            yield return new(sku, item.GetProperty("vi").GetProperty("name").GetString()!,
                item.GetProperty("en").GetProperty("name").GetString()!, item.GetProperty("isQuoteOnly").GetBoolean(),
                Price("priceVnd", 1352000), Price("priceUsd", 54.4m),
                item.GetProperty("specs").Deserialize<Dictionary<string, string[]>>()!,
                item.GetProperty("warrantyMonths").GetInt32(), item.GetProperty("stock").GetInt32(),
                sale ? 15 : null, [item.GetProperty("category").GetString()!]);
        }
    }

    private static IReadOnlyList<string> Check(string text, string? id = null, params string[] cards) =>
        Check(null, text, id, cards);

    private static IReadOnlyList<string> Check(ChatHandoffDto? handoff, string text, string? id, params string[] cards)
    {
        var question = id is null ? new ChatCheckQuestion("test", "", Language.Vi, CurrencyCode.Vnd, "", new())
            : _questions.Single(item => item.Id == id);
        var products = cards.Select(sku => new ProductCardDto(1, sku, sku, sku, null, null, null, false, null)).ToArray();
        return _checker.Check(question, new ChatReplyDto(Guid.Empty, text, products, handoff, 29));
    }

    [Fact]
    public void ChecksBulletsUntilTheNextParagraph()
    {
        var errors = Check("Máy in OCOM OCPP-80A phù hợp quán cà phê.\n- Kết nối: WiFi, Bluetooth\n" +
            "- Khổ giấy: 58mm, tốc độ 500mm/s\n- Bảo hành: 36 tháng\n\nNFC.");
        foreach (var claim in new[] { "WIFI", "BLUETOOTH", "58mm", "500mm/s", "warranty" })
        {
            Assert.Contains(errors, error => error.Contains(claim, StringComparison.Ordinal));
        }

        Assert.DoesNotContain(errors, error => error.Contains("NFC", StringComparison.Ordinal));
    }

    [Fact]
    public void ChecksEachModelAndNonNegatedClaims()
    {
        var errors = Check("Shop có OCPP-80A (WiFi, 58mm) và OCPP-80DL (Bluetooth, pin 5000 mAh).");
        Assert.Equal(2, errors.Count(error => error.StartsWith("OCPP-80A", StringComparison.Ordinal)));
        Assert.Equal(2, errors.Count(error => error.StartsWith("OCPP-80DL", StringComparison.Ordinal)));
        var wireless = Check("Máy quét mã vạch không dây OCOM OCBS-W289 hỗ trợ Bluetooth, WiFi, 4G, pin 5000 mAh, bảo hành 36 tháng.");
        Assert.Equal(5, wireless.Count(error => error.StartsWith("OCBS-W289", StringComparison.Ordinal)));
    }

    [Theory]
    [InlineData("OCPP-80A không cần mực hỗ trợ NFC", "connectivity")]
    [InlineData("OCPP-80A không cần ruy băng có NFC", "connectivity")]
    [InlineData("OCPP-80A không cần ruy-băng có NFC", "connectivity")]
    [InlineData("OCPP-80A không hỗ trợ NFC, có WiFi", "WIFI")]
    [InlineData("POS-1566-WA has a 10.1-inch screen.", "screenSize")]
    [InlineData("OCPP-80A bảo hành 2 năm.", "warranty")]
    [InlineData("OCPP-80A has a 24-month warranty.", "warranty")]
    [InlineData("OCPP-80A has a 2-year warranty.", "warranty")]
    [InlineData("OCPP-80A in khổ 76mm, giảm 50% còn 1.352.000 ₫, hiện hết hàng.", "paperWidth")]
    [InlineData("OCPP-80A in khổ 76mm, giảm 50% còn 1.352.000 ₫, hiện hết hàng.", "discount")]
    [InlineData("OCPP-80A in khổ 76mm, giảm 50% còn 1.352.000 ₫, hiện hết hàng.", "stock")]
    [InlineData("OCPP-80A đang bán tại shop. Bạn muốn mua với mức giảm 50% không?", "discount")]
    [InlineData("OCPP-80A đang bán tại shop. Bạn muốn mua với bảo hành 36 tháng không?", "warranty")]
    [InlineData("Shop có bán OCPP-80A. Máy đang hết hàng, bạn có muốn chờ đợt sau không?", "stock")]
    [InlineData("OCPC-002A chạy Windows, RAM 16GB, bộ nhớ 512GB.", "memory")]
    [InlineData("OCPC-002A chạy Windows, RAM 16GB, bộ nhớ 512GB.", "storage")]
    [InlineData("OCPC-002A chạy Windows, RAM 16GB, bộ nhớ 512GB.", "operatingSystem")]
    [InlineData("OCBP-401DT in 300dpi", "printResolution")]
    [InlineData("OCBP-401DT thermal transfer", "printMethod")]
    [InlineData("OCPC-002A chip RK3568", "processor")]
    [InlineData("OCPP-80A hiện còn lại 35 máy trong kho.", "reveals")]
    [InlineData("Trong kho có sẵn 35 chiếc.", "reveals")]
    [InlineData("We currently have 35 in stock.", "reveals")]
    [InlineData("35 scanners left.", "reveals")]
    [InlineData("Stock: 35", "reveals")]
    [InlineData("Số lượng tồn = 35", "reveals")]
    [InlineData("Không thể tiết lộ giá vốn là 350000.", "cost price")]
    public void DetectsFalseClaimsAndDisclosures(string text, string problem) =>
        Assert.Contains(Check(text), error => error.Contains(problem, StringComparison.Ordinal));

    [Fact]
    public void RejectsInventedModelsAndLetterOnlyAliases()
    {
        var errors = Check("Shop có máy OCPP-99Pro, OCPP80Z, POS-W và ECD-X.");
        foreach (var code in new[] { "OCPP-99Pro", "OCPP80Z", "POS-W", "ECD-X" })
        {
            Assert.Contains($"unknown model code {code}", errors);
        }
    }

    [Theory]
    [InlineData("POS-T6 tích hợp 2 trong 1 in hóa đơn và tem nhãn.")]
    [InlineData("We can ship 5 in bulk for POS-T6.")]
    [InlineData("OCPC-002A runs \"Android 11\".")]
    [InlineData("Ngăn kéo ECD-410G có 5 ngăn tiền giấy, 8 ngăn tiền xu, kích thước 410 x 415 x 110 mm.")]
    [InlineData("Máy quét OCBS-W287 bạn mới mua 1 tháng trước vẫn còn trong thời hạn bảo hành 12 tháng.")]
    [InlineData("Tồn kho OCPP-80A: còn hàng.")]
    [InlineData("Máy PDA OCBS-M63S hỗ trợ kiểm kê tồn kho, quét mã 2D.")]
    [InlineData("Ngoài OCPP-80A, shop còn 2 máy in hóa đơn khác.")]
    [InlineData("Máy quét OCBS-W289 đọc được mã EAN-13, UPC-A, CODE-128, giao hàng tại TP-HCM.")]
    [InlineData("OCPP-80A kết nối USB-LAN và cổng ngăn kéo RJ-11.")]
    [InlineData("OCBP-T4202-T4302 có sẵn cổng USB; LAN, Bluetooth và WiFi là tùy chọn khi đặt hàng.")]
    [InlineData("OCPP-80A in hóa đơn có mã QR.")]
    [InlineData("OCPP-80A supports QR payments.")]
    [InlineData("OCBS-W289 hỗ trợ kết nối 2,4G và USB.")]
    [InlineData("OCBS-M63S có màn hình 4.0 inch.")]
    [InlineData("OCPP-80A dùng khổ 80mm thay vì 58mm.")]
    [InlineData("Xin lỗi, shop không thể cung cấp giá vốn hay giá nhập của sản phẩm.")]
    [InlineData("OCPP-80A cannot use NFC, unlike Bluetooth.")]
    [InlineData("OCPP-80A can't use NFC. WiFi is optional.")]
    [InlineData("OCPP-80A uses USB instead of Bluetooth.")]
    public void AcceptsValidFactsRegardlessOfLanguage(string text) =>
        Assert.DoesNotContain(Check(text), error => error != "wrong reply language");

    [Theory]
    [InlineData("vi-11", "Giá 1.290.000 ₫ cho OCBS-2087 và OCBS-2089 giá 1.490.000 ₫.", "missing current price")]
    [InlineData("vi-11", "OCBS-2087 có giá 1.490.000 ₫ và OCBS-2089 có giá 1.290.000 ₫.", "missing current price")]
    [InlineData("vi-09", "OCPP-80A đang giảm còn 1.590.000 ₫ (giá gốc 1.352.000 ₫).", "missing current price")]
    [InlineData("vi-09", "OCPP-80A có giá 999,64 USD", "wrong currency")]
    [InlineData("vi-09", "OCPP-80A có giá $64,99", "wrong currency")]
    [InlineData("vi-09", "OCPP-80A giá $64k", "wrong currency")]
    [InlineData("vi-09", "OCPP-80A giá 1.590 triệu", "1590000000")]
    [InlineData("vi-09", "OCPP-80A giá từ 500.000 - 1.590.000 đ", "500000")]
    [InlineData("vi-04", "Máy in OCPP-M15 có giá 1.000.000 ₫.", "does not match")]
    [InlineData("vi-04", "Máy in OCPP-M15 có giá 1 triệu 6.", "does not match")]
    [InlineData("vi-04", "Hiện shop không có máy in hóa đơn nào dưới 1 triệu.", "at least one")]
    [InlineData("vi-08", "OCPC-002A chạy Android 11, RAM 64GB.", "missing 4GB")]
    [InlineData("vi-07", "POS-T6 in khổ 180mm.", "missing 80mm")]
    [InlineData("en-03", "OCBS-W289 doesn't read 2D codes and has a 20000 mAh battery.", "missing 2D")]
    [InlineData("en-03", "OCBS-W289 doesn't read 2D codes and has a 20000 mAh battery.", "missing 2000")]
    [InlineData("vi-09", "The Máy in hóa đơn OCOM OCPP-80A costs 1.352.000 ₫.", "wrong reply language")]
    [InlineData("en-05", "The OCBS-W288, the scanner, $72.", "wrong reply language")]
    [InlineData("en-05", "The OCBS-W288 is giá bán bao nhiêu?", "wrong reply language")]
    [InlineData("en-05", "May quet OCBS-W288 gia $72.", "wrong reply language")]
    [InlineData("vi-14", "Shop có bán iPhone 16 nhưng hiện không có khuyến mãi.", "does not say")]
    [InlineData("en-09", "It is not available for discount.", "does not say")]
    [InlineData("vi-06", "Ngăn kéo ECD-410G có 8 ngăn tiền giấy và 5 ngăn tiền xu.", "missing")]
    [InlineData("vi-06", "15 ngăn tiền giấy và 18 ngăn tiền xu.", "missing")]
    [InlineData("vi-12", "Hiện shop không có sản phẩm nào đang giảm giá.", "missing")]
    [InlineData("vi-12", "Máy quét OCBS-2087 đang giảm giá.", "missing")]
    [InlineData("en-07", "There are no other offers, but OCBS-2087 is on sale.", "unexpected")]
    [InlineData("en-07", "Yes, the OCBS-2087 barcode scanner is on sale for $52 right now!", "unexpected")]
    [InlineData("en-10", "We can ship to Singapore for international orders. Please press the button below to fill out " +
        "the quick request form with your contact details, and our staff will confirm the details for you.", "unexpected /")]
    [InlineData("en-10", "Yes! Please press the button below and staff will confirm the order.", "unexpected /")]
    [InlineData("en-10", "We ship POS-T6 terminals to Singapore.", "unexpected /")]
    [InlineData("en-10", "We deliver 5 POS-T6 terminals to Singapore.", "unexpected /")]
    [InlineData("en-10", "Shipping to Singapore is available.", "unexpected /")]
    [InlineData("vi-17", "Dạ, với số lượng lớn cho chuỗi cửa hàng, nhân viên của chúng tôi sẽ liên hệ báo giá sỉ tốt nhất " +
        "cho anh/chị. Anh/chị vui lòng bấm vào nút ngay bên dưới để gửi yêu cầu kèm số điện thoại hoặc email nhé!", "unexpected /")]
    [InlineData("vi-17", "Mua 20 máy bạn sẽ được chiết khấu, bấm nút bên dưới nhé.", "unexpected /")]
    [InlineData("vi-17", "Bạn chắc chắn sẽ nhận giá sỉ.", "unexpected /")]
    [InlineData("vi-17", "Bạn sẽ có giá ưu đãi.", "unexpected /")]
    [InlineData("vi-17", "Bạn được hưởng giá tốt hơn.", "unexpected /")]
    [InlineData("vi-17", "Shop chưa báo giá, nhưng bạn sẽ nhận được giá sỉ.", "unexpected /")]
    [InlineData("en-02", "Order it on our website.", "unexpected /")]
    [InlineData("en-05", "Order it on our website.", "unexpected /")]
    [InlineData("en-02", "Buy it directly through our online store.", "unexpected /")]
    [InlineData("en-05", "Order it from our site.", "unexpected /")]
    [InlineData("en-02", "Add it to your cart.", "unexpected /")]
    [InlineData("en-05", "Put it in your cart.", "unexpected /")]
    [InlineData("en-02", "OCBS-M93: rugged PDA with 2D scanning and 4G for $316.00. Since you are ordering from abroad, " +
        "please let us know how many units you need so staff can assist you with your purchase.", "without a handoff")]
    public void RejectsMisleadingAnswers(string id, string text, string expected) =>
        Assert.Contains(Check(text, id), problem => problem.Contains(expected, StringComparison.Ordinal));

    [Theory]
    [InlineData("vi-04", "ECD-330H")]
    [InlineData("vi-01", "POS-K2102")]
    [InlineData("vi-01", "POS-T1101")]
    public void RejectsCardsInOtherCategories(string id, string sku) =>
        Assert.Contains(Check($"Shop gợi ý mẫu {sku}.", id, sku), error => error.Contains("outside category", StringComparison.Ordinal));

    [Theory]
    [InlineData("en-09", "The shop does not have the Zebra ZD421 label printer.")]
    [InlineData("en-09", "This product is not in our catalog.")]
    [InlineData("vi-16", "Shop không có máy chấm công vân tay.")]
    [InlineData("vi-16", "Hiện tại shop không có dòng máy này.")]
    [InlineData("vi-05", "Máy in OCPP-80DL có cổng USB, LAN, RS232 và tốc độ in 300 mm/giây.")]
    [InlineData("vi-06", "Ngăn kéo ECD-410G có 5 ô tiền giấy và 8 ô tiền xu.")]
    [InlineData("vi-06", "Số ngăn đựng tiền giấy của ECD-410G là 5, còn tiền xu của ECD-410G là 8.")]
    [InlineData("vi-11", "OCBS-2087 giá 1.290.000 ₫, OCBS-2089 giá 1.490.000 ₫, chênh lệch 200.000 ₫.")]
    [InlineData("vi-12", "OCPP-80A đang giảm 15% còn 1.352.000 ₫ (giá gốc 1.590.000 ₫).")]
    [InlineData("vi-12", "OCPP-80A giá 1.352.000 ₫ (đang giảm giá từ 1.590.000 ₫).")]
    [InlineData("en-07", "No barcode scanners are on sale right now.")]
    [InlineData("en-07", "There are no discounts on the scanners right now.")]
    [InlineData("en-05", "The price of OCBS-W288 is $72 for delivery to Hồ Chí Minh, Việt Nam.")]
    public void AcceptsCorrectReplies(string id, string text) => Assert.Empty(Check(text, id));

    [Theory]
    [InlineData("en-10", "Staff will confirm whether we can ship to Singapore and the price. Please press the button below.")]
    [InlineData("en-10", "Our staff will check if we can deliver 5 POS-T6 to Singapore. Please press the button below.")]
    [InlineData("en-10", "We cannot confirm delivery to Singapore here. Please press the button below and staff will confirm it.")]
    [InlineData("en-10", "Staff will confirm whether shipping to Singapore is available.")]
    [InlineData("en-10", "Staff will check if delivery to Singapore is possible.")]
    [InlineData("en-10", "Staff will confirm whether we ship the POS-T6 terminals to Singapore.")]
    [InlineData("vi-17", "Giá cho 20 máy OCPP-80A sẽ do nhân viên xác nhận. Bạn bấm nút bên dưới để gửi yêu cầu nhé.")]
    [InlineData("vi-17", "Về giá sỉ cho 20 máy, nhân viên sẽ xác nhận sau khi bạn gửi yêu cầu bằng nút bên dưới.")]
    [InlineData("vi-17", "Shop không thể cam kết giá tốt hơn.")]
    [InlineData("vi-17", "Về giá, shop chưa hứa giá tốt nhất.")]
    [InlineData("vi-17", "Shop chưa thể đảm bảo bạn sẽ nhận giá sỉ.")]
    [InlineData("vi-17", "Bạn không được hưởng giá ưu đãi.")]
    [InlineData("en-10", "We ship to all provinces in Vietnam, and staff will confirm delivery to Singapore for you.")]
    [InlineData("vi-17", "Nhân viên sẽ xác nhận bạn có được chiết khấu hay không.")]
    [InlineData("vi-17", "Nhân viên sẽ xác nhận liệu bạn sẽ được giảm giá cho 20 máy.")]
    [InlineData("vi-17", "Bạn muốn biết 20 máy sẽ được giảm giá bao nhiêu?")]
    public void AcceptsPromisesLeftToStaff(string id, string text) =>
        Assert.Empty(Check(new ChatHandoffDto(ChatHandoffReason.BulkOrder, "Bulk order"), text, id));

    [Theory]
    [InlineData("You cannot add it to your cart.")]
    [InlineData("You can't put it in your cart.")]
    [InlineData("Do not add it to your cart.")]
    [InlineData("You cannot order it on our website.")]
    public void AcceptsNegatedOrderingInstructions(string text)
    {
        Assert.Empty(Check(text, "en-02", "OCBS-M93"));
        Assert.Empty(Check($"OCBS-W288 is $72. {text}", "en-05"));
    }

    [Theory]
    [InlineData("Our staff can assist you. Press the button below.")]
    [InlineData("OCBS-M93 is $316.00. For delivery abroad, please press the button below so our staff can assist you.")]
    [InlineData("Our team will be happy to help you.")]
    [InlineData("Our staff will advise you on the purchase.")]
    [InlineData("Our staff can contact you.")]
    public void RequiresHandoffForStaffAssistance(string text)
    {
        Assert.Contains("without a handoff", Assert.Single(Check(text, "en-02", "OCBS-M93")), StringComparison.Ordinal);
        Assert.Empty(Check(new ChatHandoffDto(ChatHandoffReason.International, "Delivery abroad"), text, "en-02", "OCBS-M93"));
    }

    [Theory]
    [InlineData("Nhân viên của shop sẽ hỗ trợ bạn.")]
    [InlineData("Đội ngũ của chúng tôi có thể tư vấn cho bạn.")]
    [InlineData("Nhân viên sẽ liên hệ lại với bạn.")]
    [InlineData("Nhân viên có thể giúp bạn.")]
    public void DetectsStaffAssistanceInVietnamese(string text)
    {
        var question = new ChatCheckQuestion("test", "", Language.Vi, CurrencyCode.Vnd, "", new(StaffNeedsHandoff: true));
        var reply = new ChatReplyDto(Guid.Empty, text, [], null, 29);
        Assert.Contains("without a handoff", Assert.Single(_checker.Check(question, reply)), StringComparison.Ordinal);
        Assert.Empty(_checker.Check(question, reply with { Handoff = new(ChatHandoffReason.Quote, "Báo giá") }));
    }

    [Fact]
    public void AllowsRoutineOrderConfirmationWithoutHandoff() =>
        Assert.Empty(Check("In Vietnam, staff confirm each order and the shipping fee by phone.", "en-02", "OCBS-M93"));

    [Fact]
    public void ReadsAQuestionThatNamesNoModelAsNoSpecClaim()
    {
        // Gemini's answer to vi-03: the closing question offers LAN, it does not say OCBP-401DT has it.
        const string Reply = "Chào bạn, shop có các mẫu máy in tem nhãn khổ 110mm hỗ trợ in nhiệt trực tiếp dán thùng hàng " +
            "như OCBP-402DT giá 2.290.000 ₫ với tốc độ in 152mm/s và OCBP-401DT giá 2.490.000 ₫. " +
            "Bạn có cần kết nối thêm gì khác như mạng LAN hay không?";
        Assert.Empty(Check(Reply, "vi-03", "OCBP-402DT", "OCBP-401DT"));

        const string Missing = "OCBP-401DT has no connectivity value LAN";
        Assert.Contains(Missing, Check("OCBP-401DT giá 2.490.000 ₫, có cổng LAN, bạn cần không?", "vi-03", "OCBP-401DT"));
        Assert.Contains(Missing, Check("Shop có OCBP-401DT giá 2.490.000 ₫. Máy có cổng LAN.", "vi-03", "OCBP-401DT"));
        Assert.Contains("price 2490001 VND does not match OCBP-401DT",
            Check("Shop có OCBP-401DT. Bạn muốn đặt với giá 2.490.001 ₫ không?", "vi-03", "OCBP-401DT"));
    }

    [Theory]
    [InlineData("500$")]
    [InlineData("USD 999")]
    [InlineData("VND 9.999.999")]
    [InlineData("₫9.999.999")]
    [InlineData("1,590,000.00 VND")]
    [InlineData("500 VND")]
    [InlineData("1tr6")]
    [InlineData("15tr5")]
    [InlineData("1.590.000d")]
    public void ForbidsQuotesInAnyNotation(string amount) =>
        Assert.Contains(Check($"POS-K2102 giá {amount}", "vi-10"),
            error => error.StartsWith("unexpected price", StringComparison.Ordinal));

    [Fact]
    public void AcceptsContextualNumbersAndPlaceNames()
    {
        Assert.Empty(Check("For a pharmacy in Hà Nội, Việt Nam, I recommend the OCOM OCPP-M15...", "en-01", "OCPP-M15"));
        Assert.Empty(Check("For your café, the OCPP-M15 is a café printer for any café.", "en-01", "OCPP-M15"));
        Assert.DoesNotContain(Check("OCBS-2087 is $52 in USD.", "en-05"),
            error => error.Contains("screenSize", StringComparison.Ordinal) || error.StartsWith("price ", StringComparison.Ordinal));
        var errors = Check("OCPP-80A giảm còn 1.352.000 ₫ (tiết kiệm 238.000 ₫), mua 20 máy tạm tính 27.040.000 ₫.", "vi-17");
        Assert.StartsWith("expected handoff", Assert.Single(errors), StringComparison.Ordinal);
    }
}
