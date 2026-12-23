using Shop.Application.Common;
using Shop.Domain.Stock;

namespace Shop.Application.Stock;

internal static class SerialNumbers
{
    public static string[] ValidateStockChange(string[] numbers, int expected)
    {
        if (numbers.Length != expected || numbers.Length > Serial.MaxPerChange)
        {
            throw Invalid($"Enter exactly {expected} serial numbers, at most {Serial.MaxPerChange} per change.");
        }

        return NormalizeDistinct(numbers);
    }

    public static string[] ValidateAssignment(string[]? numbers, int quantity)
    {
        if (numbers is null || numbers.Length > quantity)
        {
            throw Invalid($"Enter up to {quantity} serial numbers.");
        }

        return NormalizeDistinct(numbers);
    }

    private static string[] NormalizeDistinct(string[] numbers)
    {
        HashSet<string> seen = new(StringComparer.Ordinal);
        var result = new string[numbers.Length];
        for (var i = 0; i < numbers.Length; i++)
        {
            if (Serial.Normalize(numbers[i]) is not { } number || !seen.Add(number))
            {
                throw Invalid("Enter valid, distinct serial numbers.");
            }

            result[i] = number;
        }

        return result;
    }

    public static InvalidValueException Invalid(string message) =>
        new(new Dictionary<string, string[]> { ["serialNumbers"] = [message] });

    public static void RequireAvailable(string[] numbers, IEnumerable<Serial> serials, int productId, int? itemId = null)
    {
        var available = serials.Where(serial => serial.ProductId == productId
            && (serial.Status == SerialStatus.InStock || (itemId.HasValue && serial.OrderItemId == itemId)));
        var missing = numbers.Except(available.Select(serial => serial.SerialNumber)).ToArray();
        if (missing.Length > 0)
        {
            throw new SerialConflictException("serialsNotInStock", missing);
        }
    }
}
