using Microsoft.Data.SqlClient;
using Shop.Infrastructure.Chats.Checks;

namespace Shop.Tests.Infrastructure.Chats.Checks;

public class ChatCheckDatabaseTests
{
    [Fact]
    public void ReplacesOnlyTheDatabaseName()
    {
        var now = new DateTime(2026, 12, 22, 7, 5, 9, DateTimeKind.Local);
        var original = new SqlConnectionStringBuilder("Server=host;Database=My Store;Integrated Security=true;Connect Timeout=9");
        var check = new ChatCheckDatabase([], original.ConnectionString, now);
        original.InitialCatalog = "My Store_ChatCheck_20261222070509";
        Assert.Equal(original.ConnectionString, check.ConnectionString);
    }

    [Fact]
    public void RefusesMissingOrOverlongNames()
    {
        Assert.Contains("database name", Assert.Throws<ArgumentException>(
            () => new ChatCheckDatabase([], "Server=host", DateTime.Now)).Message, StringComparison.Ordinal);
        Assert.Contains("128", Assert.Throws<ArgumentException>(
            () => new ChatCheckDatabase([], $"Database={new string('a', 104)}", DateTime.Now)).Message, StringComparison.Ordinal);
    }

    [Theory]
    [InlineData("--unknown", null, "Unknown option")]
    [InlineData("--help", null, "Unknown option")]
    [InlineData("--only", "bogus", "Unknown question id")]
    [InlineData("--only", " , ", "at least one")]
    [InlineData("--delay", "-1", "non-negative")]
    [InlineData("--retry-wait", "-1", "non-negative")]
    [InlineData("--report", null, "Missing value")]
    public void RejectsBadOptions(string option, string? value, string expected)
    {
        var error = Assert.Throws<ArgumentException>(() =>
            new ChatCheckDatabase(value is null ? [option] : [option, value], "Database=Shop", DateTime.Now));
        Assert.Contains(expected, error.Message, StringComparison.Ordinal);
    }

    [Fact]
    public void PreparesTheReportDirectoryAndIgnoresTrailingCommas()
    {
        var folder = Path.Combine(Path.GetTempPath(), Guid.NewGuid().ToString("N"));
        try
        {
            _ = new ChatCheckDatabase(["--only", "vi-01,", "--report", Path.Combine(folder, "report.md")],
                "Database=Shop", DateTime.Now);
            Assert.True(Directory.Exists(folder));
            Assert.Throws<ArgumentException>(() => new ChatCheckDatabase(["--report", folder], "Database=Shop", DateTime.Now));
        }
        finally
        {
            if (Directory.Exists(folder))
            {
                Directory.Delete(folder);
            }
        }
    }
}
