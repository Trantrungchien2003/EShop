namespace Shop.Application.Stock;

public sealed record AssignSerialsRequest(byte[]? Version, string[]? SerialNumbers);
