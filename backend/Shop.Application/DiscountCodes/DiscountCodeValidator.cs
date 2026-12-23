using Shop.Application.Common;
using Shop.Domain.DiscountCodes;

namespace Shop.Application.DiscountCodes;

internal static class DiscountCodeValidator
{
    internal static void Validate(SaveDiscountCodeRequest request, DiscountCode code, bool used)
    {
        Dictionary<string, string[]> errors = [];
        var normalized = DiscountCode.Normalize(request.Code);
        if (normalized.Length is < 3 or > 30 || normalized.Any(c => !char.IsAsciiLetterOrDigit(c) && c is not '-' and not '_'))
        {
            errors["code"] = ["Use 3 to 30 letters, digits, hyphens or underscores."];
        }
        else if (used && normalized != code.Code)
        {
            errors["code"] = ["A used code cannot be renamed."];
        }

        if (request.Kind is not { } kind || !Enum.IsDefined(kind))
        {
            errors["kind"] = ["Choose percent or amount."];
        }
        else if (kind == DiscountCodeKind.Percent)
        {
            if (request.Percent is not (>= 1 and <= 90))
            {
                errors["percent"] = ["Enter 1 to 90."];
            }
            if (request.AmountVnd != null)
            {
                errors["amountVnd"] = ["Leave empty for a percent code."];
            }
            if (request.AmountUsd != null)
            {
                errors["amountUsd"] = ["Leave empty for a percent code."];
            }
        }
        else
        {
            if (request.Percent != null)
            {
                errors["percent"] = ["Leave empty for an amount code."];
            }
            if (request.AmountVnd == null && request.AmountUsd == null)
            {
                errors["amountVnd"] = errors["amountUsd"] = ["Enter at least one amount."];
            }
            if (request.AmountVnd is decimal vnd && (vnd == 0 || !IsValidMoney(vnd, 0)))
            {
                errors["amountVnd"] = ["Invalid VND amount."];
            }
            if (request.AmountUsd is decimal usd && (usd == 0 || !IsValidMoney(usd, 2)))
            {
                errors["amountUsd"] = ["Invalid USD amount."];
            }
        }

        if (request.MinOrderVnd is decimal minVnd && !IsValidMoney(minVnd, 0))
        {
            errors["minOrderVnd"] = ["Invalid VND minimum."];
        }
        if (request.MinOrderUsd is decimal minUsd && !IsValidMoney(minUsd, 2))
        {
            errors["minOrderUsd"] = ["Invalid USD minimum."];
        }
        if (request.StartAt == null)
        {
            errors["startAt"] = ["Enter a start time."];
        }
        if (request.EndAt == null || request.EndAt <= request.StartAt)
        {
            errors["endAt"] = ["End must follow start."];
        }
        if (request.MaxUses < Math.Max(1, code.UsedCount))
        {
            errors["maxUses"] = ["Limit must be positive and cover existing uses."];
        }
        if (request.Note?.Length > 500)
        {
            errors["note"] = ["Use at most 500 characters."];
        }
        if (code.Id != 0 && request.Version is not { Length: 8 })
        {
            errors["version"] = ["Provide the row version."];
        }
        if (errors.Count != 0)
        {
            throw new InvalidValueException(errors);
        }
    }

    // SQL decimal(18,2), with whole units for VND.
    private static bool IsValidMoney(decimal amount, int decimals) =>
        amount is >= 0m and < 10_000_000_000_000_000m && decimal.Round(amount, decimals) == amount;
}
