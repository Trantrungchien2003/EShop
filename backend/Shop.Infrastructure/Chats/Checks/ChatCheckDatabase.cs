using Microsoft.Data.SqlClient;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Infrastructure;
using Microsoft.EntityFrameworkCore.Storage;
using Microsoft.Extensions.DependencyInjection;
using Shop.Infrastructure.Persistence;

namespace Shop.Infrastructure.Chats.Checks;

public sealed class ChatCheckDatabase
{
    private readonly ChatCheckOptions _options;
    private readonly string _name;

    public ChatCheckDatabase(IReadOnlyList<string> args, string? connectionString, DateTime now)
    {
        ArgumentNullException.ThrowIfNull(args);
        _options = ChatCheckOptions.Parse(args);
        var builder = new SqlConnectionStringBuilder(connectionString ?? string.Empty);
        if (string.IsNullOrWhiteSpace(builder.InitialCatalog))
        {
            throw new ArgumentException("ShopDatabase must specify a database name.", nameof(connectionString));
        }

        if (builder.AttachDBFilename.Length != 0)
        {
            throw new ArgumentException("A chat check cannot attach an existing database file.", nameof(connectionString));
        }

        _name = FormattableString.Invariant($"{builder.InitialCatalog}_ChatCheck_{now:yyyyMMddHHmmss}");
        if (_name.Length > 128)
        {
            throw new ArgumentException("The temporary database name exceeds 128 characters.", nameof(connectionString));
        }

        builder.InitialCatalog = _name;
        ConnectionString = builder.ConnectionString;
    }

    public string ConnectionString { get; }

    public async Task<int> RunAsync(IServiceProvider services, TextWriter output)
    {
        ArgumentNullException.ThrowIfNull(services);
        ArgumentNullException.ThrowIfNull(output);
        using var stop = new CancellationTokenSource();
        void Cancel(object? sender, ConsoleCancelEventArgs args)
        {
            args.Cancel = true;
            stop.Cancel();
        }

        Console.CancelKeyPress += Cancel;
        try
        {
            return await ChatCheckExtensions.RunAsync(services, _options, output, this, stop.Token);
        }
        finally
        {
            Console.CancelKeyPress -= Cancel;
        }
    }

    internal async Task<int> RunInDatabaseAsync(
        IServiceProvider services, ChatCheckRunner runner, TextWriter output, CancellationToken cancellationToken)
    {
        await using var scope = services.CreateAsyncScope();
        var context = scope.ServiceProvider.GetRequiredService<ShopDbContext>();
        if (!string.Equals(context.Database.GetDbConnection().Database, _name, StringComparison.Ordinal))
        {
            throw new InvalidOperationException("The application is not using the temporary chat database.");
        }

        await output.WriteLineAsync($"Chat check database: {_name}");
        cancellationToken.ThrowIfCancellationRequested();
        // CREATE must succeed before we own the database. A second run in the same second must fail safely.
        var creator = context.GetService<IRelationalDatabaseCreator>();
        await creator.CreateAsync(CancellationToken.None);
        try
        {
            await context.Database.MigrateAsync(cancellationToken);
            await services.SeedSampleDataAsync();
            return await runner.RunAsync(cancellationToken);
        }
        finally
        {
            if (_options.Keep)
            {
                await output.WriteLineAsync($"Kept database: {_name}");
            }
            else
            {
                await creator.DeleteAsync(CancellationToken.None);
            }
        }
    }
}
