namespace Shop.Application.Files;

/// <summary>The address of an uploaded file. It goes through the frontend like every other API call.</summary>
public static class FileUrl
{
    private const string Root = "/api/files/";

    public static string Create(FileFolder folder, string name) => $"{PrefixOf(folder)}{name}";

    /// <returns>Null when the address is not one of an uploaded file.</returns>
    public static (FileFolder Folder, string Name)? Parse(string url)
    {
        foreach (var folder in Enum.GetValues<FileFolder>())
        {
            var prefix = PrefixOf(folder);
            if (url.StartsWith(prefix, StringComparison.Ordinal))
            {
                return (folder, url[prefix.Length..]);
            }
        }

        return null;
    }

    private static string PrefixOf(FileFolder folder) =>
        folder == FileFolder.Images ? $"{Root}images/" : $"{Root}downloads/";
}
