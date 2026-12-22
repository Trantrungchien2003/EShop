using System.Net;
using System.Text;
using Google.GenAI.Types;
using Microsoft.Extensions.AI;

namespace Shop.Tests.Infrastructure.Chats;

/// <summary>
/// Gemini refuses a function-calling round when the model's call comes back without its thought signature, so
/// these tests pin that Google's <see cref="IChatClient"/> keeps the signature through the function-calling loop.
/// </summary>
public class GeminiFunctionCallingTests
{
    private const string Signature = "c2lnbmF0dXJlLTE=";

    [Fact]
    public async Task FunctionCallKeepsItsThoughtSignatureAsync()
    {
        var handler = new ScriptedHandler(
            $$$"""
            {"candidates":[{"content":{"role":"model","parts":[{"functionCall":{"name":"find_products","args":{"query":"may in"}},"thoughtSignature":"{{{Signature}}}"}]},"finishReason":"STOP"}]}
            """,
            """
            {"candidates":[{"content":{"role":"model","parts":[{"text":"Shop has the OCOM OCPP-M15."}]},"finishReason":"STOP"}]}
            """);
        using var gemini = new Google.GenAI.Client(
            enterprise: false,
            apiKey: "test-key",
            clientOptions: new ClientOptions { HttpClientFactory = () => new HttpClient(handler) });
        using var client = gemini.AsIChatClient("gemini-flash-latest").AsBuilder().UseFunctionInvocation().Build();
        var tool = AIFunctionFactory.Create((string query) => $"OCOM OCPP-M15 for {query}", "find_products");

        var response = await client.GetResponseAsync(
            [new ChatMessage(ChatRole.User, "Do you have a receipt printer?")],
            new ChatOptions { Tools = [tool] },
            CancellationToken.None);

        Assert.Equal("Shop has the OCOM OCPP-M15.", response.Text);
        Assert.Equal(2, handler.Requests.Count);
        Assert.Contains(Signature, handler.Requests[1], StringComparison.Ordinal);
        Assert.Contains("functionResponse", handler.Requests[1], StringComparison.Ordinal);
    }

    private sealed class ScriptedHandler(params string[] answers) : HttpMessageHandler
    {
        private int _next;

        public List<string> Requests { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Requests.Add(request.Content is null ? "" : await request.Content.ReadAsStringAsync(cancellationToken));
            return new HttpResponseMessage(HttpStatusCode.OK)
            {
                Content = new StringContent(answers[_next++], Encoding.UTF8, "application/json"),
            };
        }
    }
}
