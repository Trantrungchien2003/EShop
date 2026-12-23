using Shop.Application.Common;
using Shop.Application.Files;
using Shop.Domain.Banners;
using Shop.Domain.Common;

namespace Shop.Application.Banners;

public class BannerService(IBannerRepository repository, IFileStorage files, TimeProvider clock)
{
    public Task<BannerPage> ListAsync(BannerStatus? status, int page, int pageSize, CancellationToken cancellationToken) =>
        repository.ListAsync(status, page, pageSize, clock.GetUtcNow(), cancellationToken);

    public Task<IReadOnlyList<PublicBanner>> RunningAsync(Language language, CancellationToken cancellationToken) =>
        repository.RunningAsync(language, clock.GetUtcNow(), cancellationToken);

    public async Task<BannerDetail?> GetAsync(int id, CancellationToken cancellationToken) =>
        await repository.FindAsync(id, cancellationToken) is { } banner ? Detail(banner) : null;

    public async Task<BannerDetail?> SaveAsync(int? id, SaveBannerRequest request, CancellationToken cancellationToken)
    {
        var errors = new Dictionary<string, string[]>();
        if (request.EndAt <= request.StartAt)
        {
            errors["endAt"] = ["End must be after start."];
        }
        if (!BannerTranslation.IsValidLink(Language.Vi, request.Vi.LinkPath))
        {
            errors["vi.linkPath"] = ["Invalid Vietnamese link."];
        }
        if (!BannerTranslation.IsValidLink(Language.En, request.En.LinkPath))
        {
            errors["en.linkPath"] = ["Invalid English link."];
        }
        if (errors.Count > 0)
        {
            throw new InvalidValueException(errors);
        }

        Banner banner;
        if (id.HasValue)
        {
            var existing = await repository.FindAsync(id.Value, cancellationToken);
            if (existing is null) return null;
            if (request.Version is null || !existing.Version.SequenceEqual(request.Version))
            {
                throw new OutdatedVersionException();
            }
            banner = existing;
            // A translation-only edit must also advance the parent row version.
            repository.Touch(banner);
        }
        else
        {
            banner = new Banner { CreatedAt = clock.GetUtcNow() };
            repository.Add(banner);
        }
        banner.StartAt = request.StartAt;
        banner.EndAt = request.EndAt;
        banner.SortOrder = request.SortOrder;
        banner.IsActive = request.IsActive;
        Apply(Language.Vi, request.Vi);
        Apply(Language.En, request.En);
        await repository.SaveAsync(cancellationToken);
        return Detail(banner);

        void Apply(Language language, BannerText text)
        {
            var translation = banner.Translations.SingleOrDefault(t => t.Language == language);
            if (translation is null)
            {
                translation = new BannerTranslation { Language = language };
                banner.Translations.Add(translation);
            }
            translation.Title = text.Title.Trim();
            translation.Subtitle = string.IsNullOrWhiteSpace(text.Subtitle) ? null : text.Subtitle.Trim();
            translation.LinkPath = string.IsNullOrEmpty(text.LinkPath) ? null : text.LinkPath;
        }
    }

    public async Task<bool> DeleteAsync(int id, CancellationToken cancellationToken)
    {
        var banner = await repository.FindAsync(id, cancellationToken);
        if (banner is null) return false;
        repository.Remove(banner);
        await repository.SaveAsync(cancellationToken);
        if (banner.ImagePath is { } desktop) files.Delete(desktop);
        if (banner.MobileImagePath is { } mobile) files.Delete(mobile);
        return true;
    }

    public async Task<BannerDetail?> ChangeImageAsync(int id, string kind, UploadedFile? file, CancellationToken cancellationToken)
    {
        if (kind != "mobile" && (kind != "desktop" || file is null))
        {
            throw new InvalidValueException(new Dictionary<string, string[]> { ["kind"] = ["Invalid image kind."] });
        }
        var banner = await repository.FindAsync(id, cancellationToken);
        if (banner is null) return null;
        var old = kind == "mobile" ? banner.MobileImagePath : banner.ImagePath;
        string? url = null;
        if (file is not null)
        {
            var extension = await FileRules.ValidateImageAsync(file, cancellationToken);
            url = await files.SaveAsync(FileFolder.Images, extension, file.Content, cancellationToken);
        }
        if (kind == "mobile") banner.MobileImagePath = url;
        else banner.ImagePath = url;
        try
        {
            await repository.SaveAsync(cancellationToken);
        }
        catch
        {
            if (url is not null) files.Delete(url);
            throw;
        }
        if (old is not null) files.Delete(old);
        return Detail(banner);
    }

    private BannerDetail Detail(Banner banner)
    {
        return new(banner.Id, Text(Language.Vi), Text(Language.En), banner.StartAt, banner.EndAt,
            banner.SortOrder, banner.IsActive, banner.ImagePath, banner.MobileImagePath,
            banner.StatusAt(clock.GetUtcNow()), banner.Version);

        BannerText Text(Language language)
        {
            var t = banner.Translations.Single(t => t.Language == language);
            return new(t.Title, t.Subtitle, t.LinkPath);
        }
    }
}
