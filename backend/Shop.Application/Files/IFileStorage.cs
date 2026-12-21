namespace Shop.Application.Files;

/// <summary>Keeps uploaded files under names that visitors cannot guess.</summary>
public interface IFileStorage
{
    /// <param name="extension">With the dot, for example <c>.webp</c>.</param>
    /// <returns>The address of the file on the site.</returns>
    Task<string> SaveAsync(
        FileFolder folder, string extension, Stream content, CancellationToken cancellationToken);

    /// <returns>Null when there is no such file.</returns>
    Stream? OpenRead(FileFolder folder, string name);

    /// <summary>Does nothing for addresses of other files, such as the pictures of the sample products.</summary>
    void Delete(string url);
}
