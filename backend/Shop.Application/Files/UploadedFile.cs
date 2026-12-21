namespace Shop.Application.Files;

/// <param name="FileName">As the browser sent it. Never use it as a path.</param>
/// <param name="Content">Must be seekable.</param>
public sealed record UploadedFile(string FileName, long Length, Stream Content);
