using System.ComponentModel.DataAnnotations;

namespace Shop.Application.Users;

public sealed record ChangeStaffRoleRequest([Required] string Role);
