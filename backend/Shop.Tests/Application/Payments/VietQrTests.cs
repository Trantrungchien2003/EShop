using Shop.Application.Payments;

namespace Shop.Tests.Application.Payments;

public class VietQrTests
{
    [Fact]
    public void ComputeCrcMatchesStandardCcittFalseCheckValue() =>
        Assert.Equal((ushort)0x29B1, VietQr.ComputeCrc("123456789"));

    [Fact]
    public void BuildProducesExactEmvPayloadAndCrc()
    {
        const string Expected =
            "00020101021238500010A0000007270120000697043601061234560208QRIBFTTA53037045405500005802VN62170813ES26010123456630439D8";

        var payload = VietQr.Build("970436", "123456", 50_000m, "ES26010123456");

        Assert.Equal(Expected, payload);
        Assert.Equal(Expected, VietQr.Build("970436", "123456", 50_000.00m, "ES26010123456"));
    }
}
