using Microsoft.Extensions.Configuration;
using Shop.Infrastructure.Chats;

namespace Shop.Tests.Infrastructure.Chats;

public class AiOptionsTests
{
    [Fact]
    public void DefaultsToClaude()
    {
        var options = new AiOptions();

        Assert.Equal(AiProvider.Anthropic, options.Provider);
        Assert.Equal("claude-opus-5-5", options.EffectiveModel);
    }

    [Fact]
    public void BindsGeminiFromConfigurationAndDefaultsToFlash()
    {
        var configuration = new ConfigurationBuilder()
            .AddInMemoryCollection(new Dictionary<string, string?> { ["Ai:Provider"] = "Gemini" })
            .Build();
        var options = new AiOptions();

        configuration.GetSection(AiOptions.SectionName).Bind(options);

        Assert.Equal(AiProvider.Gemini, options.Provider);
        Assert.Equal("gemini-flash-lite-latest", options.EffectiveModel);
    }

    [Theory]
    [InlineData(AiProvider.Anthropic)]
    [InlineData(AiProvider.Gemini)]
    public void ConfiguredModelOverridesProviderDefault(AiProvider provider)
    {
        var options = new AiOptions { Provider = provider, Model = "custom-model" };

        Assert.Equal("custom-model", options.EffectiveModel);
    }
}
