using Shop.Application.Common;
using Shop.Application.Stock;
using Shop.Domain.Stock;

namespace Shop.Application.Warranties;

public class WarrantyService(ISerialRepository serials, TimeProvider timeProvider)
{
    public Task<WarrantyLookupDto?> LookUpAsync(LookUpWarrantyRequest request, CancellationToken cancellationToken) =>
        Serial.Normalize(request.SerialNumber) is { } number && request.Language is { } language
            ? serials.LookUpWarrantyAsync(number, language, VietnamTime.Today(timeProvider), cancellationToken)
            : Task.FromResult<WarrantyLookupDto?>(null);
}
