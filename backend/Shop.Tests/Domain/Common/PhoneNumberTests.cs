using Shop.Domain.Common;

namespace Shop.Tests.Domain.Common;

public class PhoneNumberTests
{
    [Theory]
    [InlineData("0912345678", "0912345678")]
    [InlineData("0912 345 678", "0912345678")]
    [InlineData("(024) 3812-3456", "02438123456")]
    [InlineData("+84 912 345 678", "0912345678")]
    [InlineData("+84.28.3812.3456", "02838123456")]
    [InlineData("84 912 345 678", "0912345678")]
    [InlineData("842438123456", "02438123456")]
    [InlineData("0084 (912) 345-678", "0912345678")]
    [InlineData("+1 (202) 555-0123", "+12025550123")]
    [InlineData("00 65 6123 4567", "+6561234567")]
    [InlineData("+44 20 7946 0958", "+442079460958")]
    [InlineData("+12345678", "+12345678")]
    [InlineData("+123456789012345", "+123456789012345")]
    public void NormalizeAcceptsValidVietnameseAndForeignNumbers(string input, string expected) =>
        Assert.Equal(expected, PhoneNumber.Normalize(input));

    [Theory]
    [InlineData(null)]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("0000000000")]
    [InlineData("091234567")]
    [InlineData("091234567890")]
    [InlineData("+840912345678")]
    [InlineData("+841234567")]
    [InlineData("+8412345678901")]
    [InlineData("849123456")]
    [InlineData("+012345678")]
    [InlineData("+1234567")]
    [InlineData("+1234567890123456")]
    [InlineData("091234567a")]
    [InlineData("1234567890")]
    public void NormalizeRejectsInvalidNumbers(string? input) =>
        Assert.Null(PhoneNumber.Normalize(input));
}
