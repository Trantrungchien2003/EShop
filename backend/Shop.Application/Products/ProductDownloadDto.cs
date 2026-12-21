namespace Shop.Application.Products;

/// <param name="FileName">The name the file gets on the customer's computer.</param>
public sealed record ProductDownloadDto(int Id, string Title, string FileName, long SizeBytes, string Url);
