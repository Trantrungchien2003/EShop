using Microsoft.Extensions.Logging.Abstractions;
using Shop.Application.Files;
using Shop.Infrastructure.Files;

namespace Shop.Tests.Infrastructure.Files;

public sealed class LocalFileStorageTests : IDisposable
{
    private readonly DirectoryInfo _folder = Directory.CreateTempSubdirectory("EShopTests_");

    private readonly LocalFileStorage _storage;

    public LocalFileStorageTests()
    {
        _storage = new(Path.Combine(_folder.FullName, "uploads"), NullLogger<LocalFileStorage>.Instance);
    }

    public void Dispose() => _folder.Delete(recursive: true);

    [Fact]
    public async Task SavedFileCanBeReadAndDeletedAsync()
    {
        var url = await SaveAsync([1, 2, 3]);
        var name = FileUrl.Parse(url)!.Value.Name;

        await using (var content = _storage.OpenRead(FileFolder.Images, name)!)
        {
            Assert.Equal([1, 2, 3], await ReadAsync(content));

            // Someone may be downloading the file at that moment.
            _storage.Delete(url);
        }

        Assert.Null(_storage.OpenRead(FileFolder.Images, name));
        Assert.Null(_storage.OpenRead(FileFolder.Downloads, name));
    }

    [Fact]
    public async Task EqualFilesGetDifferentAddressesAsync()
    {
        Assert.NotEqual(await SaveAsync([1]), await SaveAsync([1]));
    }

    [Theory]
    [InlineData("secret.txt")]
    [InlineData("../secret.txt")]
    [InlineData(@"..\secret.txt")]
    [InlineData("../../secret.txt")]
    [InlineData("00000000000000000000000000000000.webp/../../../secret.txt")]
    public async Task FilesOutsideTheFolderAreNeverTouchedAsync(string name)
    {
        await SaveAsync([1]);
        var secret = Path.Combine(_folder.FullName, "secret.txt");
        await File.WriteAllTextAsync(secret, "secret");

        Assert.Null(_storage.OpenRead(FileFolder.Images, name));
        _storage.Delete(FileUrl.Create(FileFolder.Images, name));
        _storage.Delete($"/images/products/{name}");

        Assert.True(File.Exists(secret));
    }

    [Fact]
    public async Task FailedUploadLeavesNoFileAsync()
    {
        using var content = new MemoryStream([1, 2, 3]);

        await Assert.ThrowsAnyAsync<OperationCanceledException>(() => _storage.SaveAsync(
            FileFolder.Images, ".webp", content, new CancellationToken(canceled: true)));

        Assert.Empty(_folder.EnumerateFiles("*", SearchOption.AllDirectories));
    }

    private static async Task<byte[]> ReadAsync(Stream content)
    {
        using var copy = new MemoryStream();
        await content.CopyToAsync(copy);
        return copy.ToArray();
    }

    private async Task<string> SaveAsync(byte[] bytes)
    {
        using var content = new MemoryStream(bytes);
        return await _storage.SaveAsync(FileFolder.Images, ".webp", content, CancellationToken.None);
    }
}
