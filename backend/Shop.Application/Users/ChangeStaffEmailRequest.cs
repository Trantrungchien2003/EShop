using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Users;

public sealed record ChangeStaffEmailRequest([Required, EmailAddress, MaxLength(256)] string Email);
