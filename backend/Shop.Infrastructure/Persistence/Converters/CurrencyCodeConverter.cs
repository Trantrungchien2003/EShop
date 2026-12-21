using Microsoft.EntityFrameworkCore.Storage.ValueConversion;
using Shop.Domain.Common;

namespace Shop.Infrastructure.Persistence.Converters;

/// <summary>Stores <see cref="CurrencyCode.Vnd"/> as <c>VND</c>.</summary>
public class CurrencyCodeConverter() : ValueConverter<CurrencyCode, string>(
    currency => currency.ToString().ToUpperInvariant(),
    value => Enum.Parse<CurrencyCode>(value, true));
