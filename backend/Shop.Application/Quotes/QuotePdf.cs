namespace Shop.Application.Quotes;

/// <summary>A rendered quote ready to send to the browser.</summary>
public sealed record QuotePdf(byte[] Content, string FileName);
