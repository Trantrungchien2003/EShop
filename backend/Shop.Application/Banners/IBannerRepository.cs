using Shop.Domain.Banners;
using Shop.Domain.Common;

namespace Shop.Application.Banners;

public interface IBannerRepository
{
    Task<BannerPage> ListAsync(BannerStatus? status, int page, int pageSize, DateTimeOffset now, CancellationToken cancellationToken);
    Task<IReadOnlyList<PublicBanner>> RunningAsync(Language language, DateTimeOffset now, CancellationToken cancellationToken);
    Task<Banner?> FindAsync(int id, CancellationToken cancellationToken);
    void Add(Banner banner);
    void Touch(Banner banner);
    void Remove(Banner banner);
    Task SaveAsync(CancellationToken cancellationToken);
}
