using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Payments;

/// <param name="Query">The query string VNPay added to the return address, without the leading question mark.</param>
public sealed record VnPayReturnRequest([Required, MaxLength(4000)] string? Query);
