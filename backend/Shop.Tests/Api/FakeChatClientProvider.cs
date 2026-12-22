using Microsoft.Extensions.AI;
using Shop.Application.Chats;

namespace Shop.Tests.Api;

/// <summary>Gives <see cref="FakeChatClient"/> inside the same function-calling loop the real provider uses.</summary>
public sealed class FakeChatClientProvider(FakeChatClient fake) : IChatClientProvider
{
    private readonly IChatClient _client = fake.AsBuilder().UseFunctionInvocation().Build();

    public bool Enabled { get; set; } = true;

    public IChatClient? GetClient() => Enabled ? _client : null;
}
