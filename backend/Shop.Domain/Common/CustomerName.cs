namespace Shop.Domain.Common;

public static class CustomerName
{
    public const int MaxNameLength = 60;

    public static string ShortName(string? fullName)
    {
        if (string.IsNullOrWhiteSpace(fullName))
        {
            return "Khách hàng";
        }

        var words = fullName.Split((char[]?)null, StringSplitOptions.RemoveEmptyEntries);
        var name = words[^1];
        for (var i = words.Length - 2; i >= 0; i--)
        {
            var initial = System.Globalization.StringInfo.GetNextTextElement(words[i]);
            if (initial.Length + 2 + name.Length > MaxNameLength)
            {
                break;
            }

            name = initial + ". " + name;
        }

        return name.Length <= MaxNameLength ? name : name[..(char.IsHighSurrogate(name[MaxNameLength - 1]) ? MaxNameLength - 1 : MaxNameLength)];
    }
}
