namespace Shop.Application.Payments;

/// <summary>What the return page shows. It never contains the customer's details.</summary>
public sealed record VnPayReturnDto(VnPayReturnStatus Status, string? OrderCode);
