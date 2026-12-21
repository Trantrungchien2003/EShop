using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Shop.Domain.Common;

namespace Shop.Infrastructure.Persistence.Converters;

/// <summary>Stores <see cref="Language.Vi"/> as <c>vi</c>.</summary>
public class LanguageConverter() : ValueConverter<Language, string>(
    language => language.ToString().ToLowerInvariant(),
    value => Enum.Parse<Language>(value, true));
