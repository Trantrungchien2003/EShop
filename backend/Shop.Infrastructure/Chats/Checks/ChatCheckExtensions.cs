using Microsoft.Extensions.DependencyInjection;
using Shop.Application.Chats;

namespace Shop.Infrastructure.Chats.Checks;

public static class ChatCheckExtensions
{
    public static async Task<int> RunChatCheckAsync(
        this IServiceProvider services, IReadOnlyList<string> args, TextWriter output,
        CancellationToken cancellationToken = default)
    {
        ArgumentNullException.ThrowIfNull(services);
        ArgumentNullException.ThrowIfNull(args);
        ArgumentNullException.ThrowIfNull(output);
        ChatCheckOptions options;
        try
        {
            options = ChatCheckOptions.Parse(args);
        }
        catch (Exception exception) when (exception is ArgumentException or IOException or UnauthorizedAccessException)
        {
            await output.WriteLineAsync(exception.Message);
            return 1;
        }

        return await RunAsync(services, options, output, null, cancellationToken);
    }

    internal static async Task<int> RunAsync(
        IServiceProvider services, ChatCheckOptions options, TextWriter output, ChatCheckDatabase? database,
        CancellationToken cancellationToken)
    {
        await using var scope = services.CreateAsyncScope();
        if (!scope.ServiceProvider.GetRequiredService<ChatService>().IsAvailable)
        {
            await output.WriteLineAsync("The assistant is off: set Ai:Enabled and an API key.");
            return 2;
        }

        var runner = new ChatCheckRunner(services, options, output);
        try
        {
            var result = database is null
                ? await runner.RunAsync(cancellationToken)
                : await database.RunInDatabaseAsync(services, runner, output, cancellationToken);
            return cancellationToken.IsCancellationRequested ? 130 : result;
        }
        catch (Exception exception) when (cancellationToken.IsCancellationRequested)
        {
            if (exception is not OperationCanceledException)
            {
                await output.WriteLineAsync(exception.Message);
            }

            return 130;
        }
    }
}
