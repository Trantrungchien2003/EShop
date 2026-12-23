using Shop.Domain.Common;

namespace Shop.Application.Users;

public sealed record ResetLinkRequest([property: System.Text.Json.Serialization.JsonRequired] Language Language);
