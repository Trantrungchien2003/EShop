using Shop.Domain.Common;
using Shop.Infrastructure.Chats.Checks;

namespace Shop.Tests.Infrastructure.Chats.Checks;

public class ChatAmountTests
{
    [Theory]
    [InlineData("USD 64", 64)]
    [InlineData("64$", 64)]
    [InlineData("500$", 500)]
    [InlineData("USD 999", 999)]
    [InlineData("999,64 USD", 999.64)]
    [InlineData("$64,99", 64.99)]
    [InlineData("$64k", 64000)]
    [InlineData("$61.20", 61.2)]
    [InlineData("$61,20", 61.2)]
    [InlineData("61,20 USD", 61.2)]
    [InlineData("$1,234.56", 1234.56)]
    public void ReadsDollars(string text, double value) =>
        Assert.Equal(new(CurrencyCode.Usd, (decimal)value), Assert.Single(ChatAmount.Find(text)).Amount);

    [Theory]
    [InlineData("1.590 triệu", 1590000000)]
    [InlineData("1.590k", 1590000)]
    [InlineData("1.590 nghìn đồng", 1590000)]
    [InlineData("1 triệu 590 nghìn", 1590000)]
    [InlineData("1 triệu 5 nghìn", 1005000)]
    [InlineData("1,59 triệu đồng", 1590000)]
    [InlineData("1,59tr", 1590000)]
    [InlineData("1tr6", 1600000)]
    [InlineData("15tr5", 15500000)]
    [InlineData("1 triệu 6", 1600000)]
    [InlineData("1.590.000d", 1590000)]
    [InlineData("1.590.000đ", 1590000)]
    [InlineData("1,590,000.00 VND", 1590000)]
    [InlineData("1.590.000,00 đ", 1590000)]
    [InlineData("500 VND", 500)]
    [InlineData("VND 9.999.999", 9999999)]
    [InlineData("₫9.999.999", 9999999)]
    [InlineData("1,590 thousand", 1590000)]
    [InlineData("1.59 million", 1590000)]
    [InlineData("giá 4K", 4000)]
    public void ReadsDong(string text, int value) =>
        Assert.Equal(new(CurrencyCode.Vnd, value), Assert.Single(ChatAmount.Find(text)).Amount);

    [Fact]
    public void ReadsBothEndsOfARange() =>
        Assert.Equal([500000m, 1590000m], ChatAmount.Find("OCPP-80A giá từ 500.000 - 1.590.000 đ")
            .Select(item => item.Amount.Value));

    [Theory]
    [InlineData("OCBS-W288 hỗ trợ quét trên màn hình 4K")]
    [InlineData("2K")]
    [InlineData("Đầu in OCPP-80A bền 1 triệu lần cắt")]
    [InlineData("2 million cuts, 3 million times, 4 million hours")]
    [InlineData("2 triệu giờ, 3 triệu mã, 4 triệu ký tự")]
    [InlineData("500 d")]
    [InlineData("abc999,64 USD")]
    public void IgnoresCountsAndPartialNumbers(string text) => Assert.Empty(ChatAmount.Find(text));
}
