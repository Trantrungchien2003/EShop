using System.ComponentModel.DataAnnotations;
using Shop.Application.Customers;

namespace Shop.Application.Users;

public sealed record EditCustomerRequest(
    [MaxLength(CustomerFields.MaxFullNameLength)] string? FullName,
    [MaxLength(CustomerFields.MaxPhoneInputLength)] string? Phone,
    [Required] string ConcurrencyStamp);
