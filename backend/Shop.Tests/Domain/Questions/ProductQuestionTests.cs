using Shop.Domain.Common;
using Shop.Domain.Questions;

namespace Shop.Tests.Domain.Questions;

public class ProductQuestionTests
{
    private static ProductQuestion Ask(string name = " Nguyen Van An ", string? email = "an@example.org", string text = " Hello? ") =>
        new(1, Guid.NewGuid(), Language.En, name, email, text, DateTimeOffset.UtcNow);

    [Fact]
    public void ValidatesAndTrims()
    {
        Assert.Throws<ArgumentException>(() => Ask("  "));
        Assert.Throws<ArgumentException>(() => Ask(new string('a', 101)));
        Assert.Throws<ArgumentException>(() => Ask(email: "invalid"));
        Assert.Throws<ArgumentException>(() => Ask(email: new string('a', 251) + "@a.com"));
        Assert.Throws<ArgumentException>(() => Ask(text: " 1234 "));
        Assert.Throws<ArgumentException>(() => Ask(text: new string('x', 1001)));
        var item = Ask();
        Assert.Equal("N. V. An", item.DisplayName);
        Assert.Equal("Nguyen Van An", item.AskerName);
        Assert.Equal("Hello?", item.Question);
        Assert.Equal(item.CreatedAt, item.ConsentAt);
        var now = DateTimeOffset.UtcNow;
        Assert.Throws<ArgumentException>(() => item.Answer(" ", 1, now));
        Assert.Throws<ArgumentException>(() => item.Answer(new string('x', 2001), 1, now));
        Assert.True(item.Answer(" Yes ", 1, now));
        Assert.Equal("Yes", item.AnswerText);
        Assert.False(item.Answer("Edited", 2, now));
        Assert.Equal(2, item.AnsweredByUserId);
        Assert.False(Ask(email: null).Answer("Yes", 1, now));
        item.Reject();
        Assert.Throws<InvalidOperationException>(() => item.Answer("Again", 1, now));
    }
}
