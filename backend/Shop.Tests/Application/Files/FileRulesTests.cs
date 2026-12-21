using System.Text;
using Shop.Application.Files;

namespace Shop.Tests.Application.Files;

public class FileRulesTests
{
    [Theory]
    [InlineData("FFD8FFE000104A46", ".jpg")]
    [InlineData("89504E470D0A1A0A0000000D", ".png")]
    [InlineData("524946460000000057454250", ".webp")]
    [InlineData("524946460000000057415645", null)] // A WAV sound also starts with RIFF.
    [InlineData("474946383961", null)]
    [InlineData("3C73766720786D6C6E73", null)] // <svg xmlns
    [InlineData("FFD8", null)]
    [InlineData("", null)]
    public async Task ImagesAreRecognizedByTheirContentAsync(string content, string? extension)
    {
        using var stream = new MemoryStream(Convert.FromHexString(content));

        Assert.Equal(extension, await FileRules.FindImageExtensionAsync(stream, CancellationToken.None));
        Assert.Equal(0, stream.Position);
    }

    [Theory]
    [InlineData("driver.zip", "504B0304", ".zip")]
    [InlineData("DRIVER.ZIP", "504B0304", ".zip")]
    [InlineData("driver.rar", "526172211A0701", ".rar")]
    [InlineData("driver.7z", "377ABCAF271C", ".7z")]
    [InlineData("setup.exe", "4D5A9000", ".exe")]
    [InlineData("setup.msi", "D0CF11E0A1B11AE1", ".msi")]
    [InlineData("manual.pdf", "255044462D312E37", ".pdf")]
    [InlineData("manual.pdf", "4D5A9000", null)] // A program that calls itself a document.
    [InlineData("page.html", "3C68746D6C3E", null)]
    [InlineData("driver", "504B0304", null)]
    [InlineData("driver.zip", "", null)]
    public async Task DownloadsNeedAnAcceptedNameAndMatchingContentAsync(
        string fileName, string content, string? extension)
    {
        using var stream = new MemoryStream(Convert.FromHexString(content));

        Assert.Equal(
            extension, await FileRules.FindDownloadExtensionAsync(fileName, stream, CancellationToken.None));
    }

    [Theory]
    [InlineData("Driver máy in.zip", "Driver máy in.zip")]
    [InlineData(@"C:\Users\Me\driver.zip", "driver.zip")]
    [InlineData("../../driver.zip", "driver.zip")]
    [InlineData("a<b>:\"c\"|?*\r\n.zip", "a-b---c------.zip")]
    [InlineData(" driver .zip", "driver.zip")]
    public void FileNamesAreCleaned(string fileName, string expected)
    {
        Assert.Equal(expected, FileRules.CleanFileName(fileName));
    }

    [Fact]
    public void LongFileNamesKeepTheirExtension()
    {
        var name = FileRules.CleanFileName(new StringBuilder().Append('a', 300).Append(".zip").ToString());

        Assert.Equal(FileRules.MaxFileNameLength, name.Length);
        Assert.EndsWith("a.zip", name, StringComparison.Ordinal);
    }
}
