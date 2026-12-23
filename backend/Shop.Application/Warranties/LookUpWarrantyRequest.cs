using System.ComponentModel.DataAnnotations;
using Shop.Domain.Common;

namespace Shop.Application.Warranties;

public sealed record LookUpWarrantyRequest(
    [Required(AllowEmptyStrings = true)] string SerialNumber,
    [Required, EnumDataType(typeof(Language))] Language? Language);
