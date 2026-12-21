using System.Text.RegularExpressions;
using Microsoft.Extensions.Logging;
using Shop.Application.Files;

namespace Shop.Infrastructure.Files;

/// <summary>Keeps uploaded files in a folder on this computer, outside the folders of the program.</summary>
public partial class LocalFileStorage(string rootPath, ILogger<LocalFileStorage> logger) : IFileStorage
{
    public async Task<string> SaveAsync(
        FileFolder folder, string extension, Stream content, CancellationToken cancellationToken)
    {
        var name = $"{Guid.NewGuid():N}{extension}";
        var path = PathTo(folder, name) ?? throw new ArgumentException("Not a file extension.", nameof(extension));
        Directory.CreateDirectory(Path.GetDirectoryName(path)!);
        try
        {
            await using var file = new FileStream(
                path, FileMode.CreateNew, FileAccess.Write, FileShare.None, bufferSize: 81920, useAsync: true);
            await content.CopyToAsync(file, cancellationToken);
        }
        catch
        {
            // For example a full disk, or an upload that was cancelled.
            Remove(path);
            throw;
        }

        return FileUrl.Create(folder, name);
    }

    public Stream? OpenRead(FileFolder folder, string name)
    {
        var path = PathTo(folder, name);
        return path is not null && File.Exists(path)
            ? new FileStream(
                path, FileMode.Open, FileAccess.Read, FileShare.Read | FileShare.Delete, bufferSize: 81920, useAsync: true)
            : null;
    }

    public void Delete(string url)
    {
        if (FileUrl.Parse(url) is var (folder, name) && PathTo(folder, name) is { } path)
        {
            Remove(path);
        }
    }

    // Names come from the address of a request: anything but our own names could point outside the folder.
    [GeneratedRegex(@"\A[0-9a-f]{32}\.[a-z0-9]{2,5}\z")]
    private static partial Regex StoredName();

    [LoggerMessage(LogLevel.Warning, "The file {Path} is no longer used but could not be deleted.")]
    private static partial void LogNotDeleted(ILogger logger, string path, Exception exception);

    private string? PathTo(FileFolder folder, string name) =>
        StoredName().IsMatch(name)
            ? Path.Combine(rootPath, folder == FileFolder.Images ? "images" : "downloads", name)
            : null;

    private void Remove(string path)
    {
        try
        {
            File.Delete(path);
        }
        catch (Exception exception) when (exception is IOException or UnauthorizedAccessException)
        {
            // A leftover file is harmless, so the request must not fail because of it.
            LogNotDeleted(logger, path, exception);
        }
    }
}
