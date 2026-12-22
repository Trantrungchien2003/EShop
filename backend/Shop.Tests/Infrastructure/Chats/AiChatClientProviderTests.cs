using Microsoft.Extensions.AI;
using Microsoft.Extensions.Options;
using Shop.Infrastructure.Chats;

namespace Shop.Tests.Infrastructure.Chats;

public class AiChatClientProviderTests
{
    [Theory]
    [InlineData(AiProvider.Anthropic)]
    [InlineData(AiProvider.Gemini)]
    public void DisabledAssistantHasNoClient(AiProvider provider)
    {
        var options = new AiOptions { Provider = provider, ApiKey = "test-key" };
        using var clients = new AiChatClientProvider(Options.Create(options), TimeProvider.System);

        Assert.Null(clients.GetClient());
    }

    [Fact]
    public void EnabledGeminiUsesTheDeveloperApi()
    {
        var options = new AiOptions { Enabled = true, Provider = AiProvider.Gemini, ApiKey = "test-key" };
        using var clients = new AiChatClientProvider(Options.Create(options), TimeProvider.System);

        var client = clients.GetClient();

        Assert.NotNull(client);
        var metadata = client.GetService<ChatClientMetadata>();
        Assert.Equal(new Uri("https://generativelanguage.googleapis.com/"), metadata?.ProviderUri);
        Assert.Equal(AiOptions.DefaultGeminiModel, metadata?.DefaultModelId);
    }

    [Theory]
    [InlineData(AiProvider.Anthropic)]
    [InlineData(AiProvider.Gemini)]
    public void EnabledClientHasAReplyDeadline(AiProvider provider)
    {
        var options = new AiOptions { Enabled = true, Provider = provider, ApiKey = "test-key" };
        using var clients = new AiChatClientProvider(Options.Create(options), TimeProvider.System);

        Assert.NotNull(clients.GetClient()?.GetService<ReplyDeadlineChatClient>());
    }
}
