using Shop.Application.Common;
using Shop.Domain.Articles;

namespace Shop.Application.Articles;

public class ArticleValidator(IArticleRepository repository)
{
    public async Task ValidateAsync(Article article, SaveArticleRequest request, CancellationToken ct)
    {
        var errors = new Dictionary<string, string[]>();
        var paths = article.Images.Select(i => i.Path).ToHashSet(StringComparer.Ordinal);
        if (article.CoverImagePath is { } cover) paths.Add(cover);
        await CheckAsync("vi.body", request.Vi.Body);
        await CheckAsync("en.body", request.En.Body);
        if (errors.Count > 0) throw new InvalidValueException(errors);

        async Task CheckAsync(string field, string body)
        {
            IReadOnlyList<string> skus;
            try { skus = ArticleBody.FindProductSkus(body); }
            catch (ArgumentException ex) { errors[field] = [ex.Message]; return; }
            List<string> messages = [];
            if (skus.Count > 0)
            {
                var existing = await repository.ExistingSkusAsync([.. skus], ct);
                foreach (var sku in skus.Except(existing, StringComparer.OrdinalIgnoreCase))
                    messages.Add($"Không tìm thấy sản phẩm có mã {sku}.");
            }
            foreach (var path in ArticleBody.FindImagePaths(body).Distinct())
                if (!paths.Contains(path)) messages.Add($"Ảnh “{path}” chưa được tải lên cho bài viết này.");
            foreach (var target in ArticleBody.FindLinkTargets(body).Distinct())
                if (!ArticleBody.IsAllowedLink(target)) messages.Add($"Liên kết “{target}” không hợp lệ.");
            if (messages.Count > 0) errors[field] = [.. messages];
        }
    }
}
