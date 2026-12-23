using Microsoft.EntityFrameworkCore;
using Shop.Application.Banners;
using Shop.Application.Common;
using Shop.Domain.Banners;
using Shop.Domain.Common;

namespace Shop.Infrastructure.Persistence.Repositories;

public class BannerRepository(ShopDbContext context) : IBannerRepository
{
    private IOrderedQueryable<Banner> Ordered(BannerStatus? status, DateTimeOffset now)
    {
        var query = context.Banners.AsNoTracking();
        query = status switch
        {
            BannerStatus.Off => query.Where(b => !b.IsActive),
            BannerStatus.Upcoming => query.Where(b => b.IsActive && now < b.StartAt),
            BannerStatus.Running => query.Where(b => b.IsActive && b.StartAt <= now && now < b.EndAt),
            BannerStatus.Ended => query.Where(b => b.IsActive && now >= b.EndAt),
            _ => query
        };
        return query.OrderBy(b => b.SortOrder).ThenBy(b => b.StartAt).ThenBy(b => b.Id);
    }

    public async Task<IReadOnlyList<PublicBanner>> RunningAsync(Language language, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var rows = await Ordered(BannerStatus.Running, now).Where(b => b.ImagePath != null).Take(5)
            .Select(b => new { b.Id, b.ImagePath, b.MobileImagePath, b.EndAt, Text = b.Translations.First(t => t.Language == language) })
            .ToListAsync(cancellationToken);
        return [.. rows.Select(b => new PublicBanner(b.Id, b.Text.Title, b.Text.Subtitle, b.Text.LinkPath, b.ImagePath!, b.MobileImagePath, b.EndAt))];
    }

    public async Task<BannerPage> ListAsync(BannerStatus? status, int page, int pageSize, DateTimeOffset now, CancellationToken cancellationToken)
    {
        var query = Ordered(status, now);
        var total = await query.CountAsync(cancellationToken);
        var rows = await query.Skip((page - 1) * pageSize).Take(pageSize)
            .Select(b => new { Banner = b, Title = b.Translations.First(t => t.Language == Language.Vi).Title }).ToListAsync(cancellationToken);
        var items = rows.Select(x => new BannerSummary(
            x.Banner.Id, x.Title, x.Banner.ImagePath, x.Banner.StartAt, x.Banner.EndAt,
            x.Banner.SortOrder, x.Banner.IsActive, x.Banner.StatusAt(now)));
        return new([.. items], total, page, pageSize);
    }

    public Task<Banner?> FindAsync(int id, CancellationToken cancellationToken) =>
        context.Banners.Include(b => b.Translations).SingleOrDefaultAsync(b => b.Id == id, cancellationToken);
    public void Add(Banner banner) => context.Banners.Add(banner);
    public void Touch(Banner banner) => context.Entry(banner).Property(b => b.SortOrder).IsModified = true;
    public void Remove(Banner banner) => context.Banners.Remove(banner);
    public async Task SaveAsync(CancellationToken cancellationToken)
    {
        try
        {
            await context.SaveChangesAsync(cancellationToken);
        }
        catch (DbUpdateConcurrencyException exception)
        {
            throw new OutdatedVersionException("The banner has changed.", exception);
        }
    }
}
