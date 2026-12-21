using Shop.Domain.Products;

namespace Shop.Tests.Domain.Products;

public class YouTubeVideoTests
{
    [Theory]
    [InlineData("https://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("http://www.youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("https://youtube.com/watch?v=dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("https://m.youtube.com/watch?v=dQw4w9WgXcQ&t=30s", "dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/watch?list=PL123&v=a_B-1234567", "a_B-1234567")]
    [InlineData("https://www.youtube.com/shorts/dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/shorts/dQw4w9WgXcQ/", "dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/embed/dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/live/dQw4w9WgXcQ?feature=share", "dQw4w9WgXcQ")]
    [InlineData("https://youtu.be/dQw4w9WgXcQ", "dQw4w9WgXcQ")]
    [InlineData("http://youtu.be/dQw4w9WgXcQ?si=abc123&t=10", "dQw4w9WgXcQ")]
    [InlineData("  https://WWW.YOUTUBE.COM/watch?v=dQw4w9WgXcQ  ", "dQw4w9WgXcQ")]
    public void ValidLinksReturnVideoId(string url, string expectedId) =>
        Assert.Equal(expectedId, YouTubeVideo.FindId(url));

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("dQw4w9WgXcQ")]
    [InlineData("www.youtube.com/watch?v=dQw4w9WgXcQ")]
    [InlineData("ftp://www.youtube.com/watch?v=dQw4w9WgXcQ")]
    [InlineData("javascript:alert(1)")]
    [InlineData("https://vimeo.com/123456789")]
    [InlineData("https://youtube.com.evil.com/watch?v=dQw4w9WgXcQ")]
    [InlineData("https://evil-youtube.com/watch?v=dQw4w9WgXcQ")]
    [InlineData("https://music.youtube.com/watch?v=dQw4w9WgXcQ")]
    [InlineData("https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ")]
    [InlineData("https://user:pass@www.youtube.com/watch?v=dQw4w9WgXcQ")]
    [InlineData("https://@www.youtube.com/watch?v=dQw4w9WgXcQ")]
    [InlineData("https://youtube.com\\@evil.com/watch?v=dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com:8080/watch?v=dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/watch")]
    [InlineData("https://www.youtube.com/watch?v=")]
    [InlineData("https://www.youtube.com/watch?v=short")]
    [InlineData("https://www.youtube.com/watch?v=123456789012")]
    [InlineData("https://www.youtube.com/watch?v=1234567890$")]
    [InlineData("https://www.youtube.com/watch?v=dQw4w9WgXcQ&v=aaaaaaaaaaa")]
    [InlineData("https://www.youtube.com/watch?fv=dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/dQw4w9WgXcQ")]
    [InlineData("https://www.youtube.com/shorts/dQw4w9WgXcQ/extra")]
    [InlineData("https://youtu.be/")]
    [InlineData("https://youtu.be/dQw4w9WgXcQ/extra")]
    [InlineData("https://youtu.be/watch?v=dQw4w9WgXcQ")]
    public void InvalidLinksReturnNull(string url) =>
        Assert.Null(YouTubeVideo.FindId(url));

    [Fact]
    public void ToUrlBuildsCanonicalWatchLink() =>
        Assert.Equal("https://www.youtube.com/watch?v=dQw4w9WgXcQ", YouTubeVideo.ToUrl("dQw4w9WgXcQ"));
}
