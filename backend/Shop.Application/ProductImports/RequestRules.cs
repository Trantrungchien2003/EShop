using System.ComponentModel.DataAnnotations;
using System.Reflection;
using System.Text.Json;

namespace Shop.Application.ProductImports;

/// <summary>
/// Checks the attributes on a request that did not come from JSON. ASP.NET Core reads them from the parameters of a
/// record, where <see cref="Validator"/> does not look.
/// </summary>
public static class RequestRules
{
    /// <returns>The first broken rule of each field, in JSON form, for example <c>vi.name</c>.</returns>
    public static IEnumerable<(string Field, ValidationAttribute Rule)> FindBroken(object request, string prefix = "")
    {
        var type = request.GetType();
        foreach (var parameter in type.GetConstructors().Single().GetParameters())
        {
            var value = type.GetProperty(parameter.Name!)!.GetValue(request);
            var field = prefix + JsonNamingPolicy.CamelCase.ConvertName(parameter.Name!);
            if (parameter.GetCustomAttributes<ValidationAttribute>()
                .OrderByDescending(rule => rule is RequiredAttribute)
                .FirstOrDefault(rule => !rule.IsValid(value)) is { } broken)
            {
                yield return (field, broken);
            }
            else if (value is Array items)
            {
                for (var index = 0; index < items.Length; index++)
                {
                    if (items.GetValue(index) is { } item && item.GetType().Assembly == type.Assembly)
                    {
                        foreach (var inner in FindBroken(item, $"{field}[{index}]."))
                        {
                            yield return inner;
                        }
                    }
                }
            }
            else if (value is not null && value.GetType().Assembly == type.Assembly)
            {
                foreach (var inner in FindBroken(value, $"{field}."))
                {
                    yield return inner;
                }
            }
        }
    }
}
