using Shop.Domain.Reviews;

namespace Shop.Tests.Domain.Reviews;

public class ProductReviewTests
{
    [Theory]
    [InlineData("  Nguyễn  Văn An ", "N. V. An")]
    [InlineData("An", "An")]
    [InlineData(" ", "Khách hàng")]
    [InlineData(null, "Khách hàng")]
    public void ShortensName(string? name, string expected) =>
        Assert.Equal(expected, ProductReview.ShortName(name));

    [Fact]
    public void EnforcesRatingAndTextLimits()
    {
        static ProductReview Create(int rating, string? text) => new(1, 2, 3, rating, text, new string('a', 90), DateTimeOffset.UtcNow);
        Assert.Throws<ArgumentOutOfRangeException>(() => Create(0, null));
        Assert.Throws<ArgumentOutOfRangeException>(() => Create(6, null));
        Assert.Throws<ArgumentException>(() => Create(1, new string('a', 2001)));
        Assert.Null(Create(1, "  ").Comment);
        Assert.Equal("ok", Create(5, " ok ").Comment);
        var review = Create(5, new string('a', 2000));
        Assert.Equal(60, review.DisplayName.Length);
        Assert.Throws<ArgumentException>(() => review.Hide(" ", 1, DateTimeOffset.UtcNow));
        review.Hide(" spam ", 1, DateTimeOffset.UtcNow);
        Assert.Equal("spam", review.HiddenNote);
        review.Show();
        Assert.False(review.IsHidden);
        Assert.Null(review.HiddenAt);
        Assert.Null(review.HiddenNote);
        Assert.Null(review.HiddenByUserId);
    }
}
