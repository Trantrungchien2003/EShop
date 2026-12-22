using System.Globalization;

namespace Shop.Infrastructure.Chats.Checks;

internal sealed record ChatCheckOptions(
    TimeSpan Delay, TimeSpan RetryWait, bool Keep, string ReportPath, IReadOnlyList<ChatCheckQuestion> Questions)
{
    public static ChatCheckOptions Parse(IReadOnlyList<string> args)
    {
        var seconds = 12;
        var retry = 60;
        var keep = false;
        string? report = null;
        string[]? only = null;
        for (var index = 0; index < args.Count; index++)
        {
            var option = args[index];
            if (option == "--keep")
            {
                keep = true;
                continue;
            }

            if (option is not ("--delay" or "--retry-wait" or "--only" or "--report"))
            {
                throw new ArgumentException($"Unknown option {option}.", nameof(args));
            }

            if (++index == args.Count || args[index].StartsWith("--", StringComparison.Ordinal))
            {
                throw new ArgumentException($"Missing value for {option}.", nameof(args));
            }

            var value = args[index];
            switch (option)
            {
                case "--delay":
                    seconds = ParseSeconds(value, option);
                    break;
                case "--retry-wait":
                    retry = ParseSeconds(value, option);
                    break;
                case "--only":
                    only = value.Split(',', StringSplitOptions.TrimEntries | StringSplitOptions.RemoveEmptyEntries);
                    if (only.Length == 0)
                    {
                        throw new ArgumentException("Expected at least one id for --only.", nameof(args));
                    }

                    break;
                case "--report":
                    report = value;
                    break;
            }
        }

        var path = ReportPathOutsideRepository(report ?? Path.Combine(Path.GetTempPath(),
            FormattableString.Invariant($"chat-check-{DateTime.Now:yyyyMMdd-HHmmss}.md")));
        var questions = ChatCheckQuestion.Load();
        if (only is not null)
        {
            var unknown = only.Except(questions.Select(question => question.Id), StringComparer.OrdinalIgnoreCase);
            if (unknown.Any())
            {
                throw new ArgumentException($"Unknown question id: {string.Join(", ", unknown)}.", nameof(args));
            }

            questions = [.. questions.Where(question => only.Contains(question.Id, StringComparer.OrdinalIgnoreCase))];
        }

        return new(TimeSpan.FromSeconds(seconds), TimeSpan.FromSeconds(retry), keep, path, questions);
    }

    private static int ParseSeconds(string value, string option)
    {
        if (!int.TryParse(value, NumberStyles.None, CultureInfo.InvariantCulture, out var seconds)
            || seconds > (uint.MaxValue - 1) / 1000)
        {
            throw new ArgumentException($"Expected non-negative seconds for {option}.", nameof(value));
        }

        return seconds;
    }

    private static string ReportPathOutsideRepository(string report)
    {
        var file = new FileInfo(report);
        if (Path.EndsInDirectorySeparator(report) || Directory.Exists(file.FullName) || file.Directory is null)
        {
            throw new ArgumentException("The report must be a file, not a directory.", nameof(report));
        }

        if (file.LinkTarget is not null)
        {
            throw new ArgumentException("The report cannot be a symbolic link.", nameof(report));
        }

        if (IsInRepository(file.Directory))
        {
            throw new ArgumentException("The report must be outside the repository.", nameof(report));
        }

        file.Directory.Create();
        return file.FullName;
    }

    private static bool IsInRepository(DirectoryInfo? directory, bool followLinks = true)
    {
        for (var folder = directory; folder is not null; folder = folder.Parent)
        {
            if (Path.Exists(Path.Combine(folder.FullName, ".git")) || File.Exists(Path.Combine(folder.FullName, "Shop.slnx"))
                || followLinks && folder.LinkTarget is not null
                    && folder.ResolveLinkTarget(true) is DirectoryInfo target && IsInRepository(target, followLinks: false))
            {
                return true;
            }
        }

        return false;
    }
}
