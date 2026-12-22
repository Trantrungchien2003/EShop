using System.Net;
using System.Text;
using Google.GenAI.Types;
using Microsoft.Extensions.AI;
using Shop.Infrastructure.Chats;

namespace Shop.Tests.Infrastructure.Chats;

/// <summary>
/// Runs Google's <see cref="IChatClient"/> against scripted answers with the options the shop uses. Gemini refuses a
/// function-calling round when the model's call comes back without its thought signature, so the first test pins
/// that the signature survives the function-calling loop.
/// </summary>
public class GeminiFunctionCallingTests
{
    private const string Signature = "c2lnbmF0dXJlLTE=";

    private const string TextAnswer = """
        {"candidates":[{"content":{"role":"model","parts":[{"text":"Shop has the OCOM OCPP-M15."}]},"finishReason":"STOP"}]}
        """;

    [Fact]
    public async Task FunctionCallKeepsItsThoughtSignatureAsync()
    {
        var handler = new ScriptedHandler(
            (HttpStatusCode.OK, $$$"""
                {"candidates":[{"content":{"role":"model","parts":[{"functionCall":{"name":"find_products","args":{"query":"may in"}},"thoughtSignature":"{{{Signature}}}"}]},"finishReason":"STOP"}]}
                """),
            (HttpStatusCode.OK, TextAnswer));
        using var gemini = CreateGemini(handler);
        using var client = gemini.AsIChatClient(AiOptions.DefaultGeminiModel).AsBuilder().UseFunctionInvocation().Build();
        var tool = AIFunctionFactory.Create((string query) => $"OCOM OCPP-M15 for {query}", "find_products");

        var response = await client.GetResponseAsync(
            [new ChatMessage(ChatRole.User, "Do you have a receipt printer?")],
            new ChatOptions { Tools = [tool] },
            CancellationToken.None);

        Assert.Equal("Shop has the OCOM OCPP-M15.", response.Text);
        Assert.Equal(2, handler.Requests.Count);
        // The default model is an alias that only API v1beta serves.
        Assert.Contains(
            $"/v1beta/models/{AiOptions.DefaultGeminiModel}:generateContent", handler.Paths[0], StringComparison.Ordinal);
        Assert.Contains(Signature, handler.Requests[1], StringComparison.Ordinal);
        Assert.Contains("functionResponse", handler.Requests[1], StringComparison.Ordinal);
    }

    [Fact]
    public async Task ABusyModelGetsOneMoreTryAsync()
    {
        var handler = new ScriptedHandler(
            (HttpStatusCode.ServiceUnavailable, Error(503, "UNAVAILABLE")), (HttpStatusCode.OK, TextAnswer));
        using var gemini = CreateGemini(handler);
        using var client = gemini.AsIChatClient(AiOptions.DefaultGeminiModel);

        var response = await client.GetResponseAsync("Xin chào", cancellationToken: CancellationToken.None);

        Assert.Equal("Shop has the OCOM OCPP-M15.", response.Text);
        Assert.Equal(2, handler.Requests.Count);
    }

    [Fact]
    public async Task ARateLimitIsNotTriedAgainAsync()
    {
        var handler = new ScriptedHandler(
            (HttpStatusCode.TooManyRequests, Error(429, "RESOURCE_EXHAUSTED")), (HttpStatusCode.OK, TextAnswer));
        using var gemini = CreateGemini(handler);
        using var client = gemini.AsIChatClient(AiOptions.DefaultGeminiModel);

        await Assert.ThrowsAnyAsync<Exception>(
            () => client.GetResponseAsync("Xin chào", cancellationToken: CancellationToken.None));

        Assert.Single(handler.Requests);
    }

    private static Google.GenAI.Client CreateGemini(ScriptedHandler handler) => new(
        enterprise: false,
        apiKey: "test-key",
        httpOptions: AiChatClientProvider.CreateGeminiHttpOptions(),
        clientOptions: new ClientOptions { HttpClientFactory = () => new HttpClient(handler) });

    private static string Error(int code, string status) =>
        $$$"""{"error":{"code":{{{code}}},"message":"Scripted error.","status":"{{{status}}}"}}""";

    private sealed class ScriptedHandler(params (HttpStatusCode Status, string Body)[] answers) : HttpMessageHandler
    {
        private int _next;

        public List<string> Requests { get; } = [];

        public List<string> Paths { get; } = [];

        protected override async Task<HttpResponseMessage> SendAsync(
            HttpRequestMessage request, CancellationToken cancellationToken)
        {
            Paths.Add(request.RequestUri?.AbsolutePath ?? "");
            Requests.Add(request.Content is null ? "" : await request.Content.ReadAsStringAsync(cancellationToken));
            var (status, body) = answers[_next++];
            return new HttpResponseMessage(status) { Content = new StringContent(body, Encoding.UTF8, "application/json") };
        }
    }
}
