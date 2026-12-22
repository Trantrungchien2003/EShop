using System.ComponentModel.DataAnnotations;
using Shop.Domain.Common;

namespace Shop.Application.Payments;

/// <summary>Asks for a VNPay link for an order.</summary>
/// <param name="Phone">Required for guests; a signed-in customer may leave it out for an order in their account.</param>
public sealed record CreateVnPayPaymentRequest(
    [Required, MaxLength(30)] string? Code,
    [MaxLength(50)] string? Phone,
    [Required, EnumDataType(typeof(Language))] Language? Language);
