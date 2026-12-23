using System.Globalization;
using System.Text.RegularExpressions;
using Shop.Application.Brands;
using Shop.Application.Categories;
using Shop.Application.Common;
using Shop.Domain.Common;

namespace Shop.Application.Products;

public sealed partial class ProductDescriptionDraftService(
    IBrandRepository brands, ICategoryRepository categories, IProductDescriptionModel model)
{
    public bool Available => model.Available;

    public async Task<ProductDescriptionDraft?> GenerateAsync(ProductDescriptionDraftRequest request, CancellationToken ct)
    {
        Dictionary<string, string[]> errors = [];
        ProductValidator.CheckSpecs(request.Specs, errors);
        var brand = await brands.FindAsync(request.BrandId, ct);
        var category = await categories.FindAsync(request.CategoryId, ct);
        if (brand is null)
        {
            errors["brandId"] = ["The brand does not exist."];
        }
        if (category is null)
        {
            errors["categoryId"] = ["The category does not exist."];
        }
        if (errors.Count > 0 || brand is null || category is null)
        {
            throw new InvalidValueException(errors);
        }

        string CategoryName(Language language) => category.Translations.Single(t => t.Language == language).Name;
        var facts = new ProductDescriptionFacts(request.Sku, new(request.Vi.Name, request.En.Name), brand.Name,
            new(CategoryName(Language.Vi), CategoryName(Language.En)), request.IsQuoteOnly, request.WarrantyMonths, request.Specs);
        var draft = await model.GenerateAsync(facts, ct);
        if (draft is null)
        {
            return null;
        }

        string[] names = [facts.Sku, facts.Product.Vi, facts.Product.En, facts.Brand, facts.Category.Vi, facts.Category.En,
            facts.WarrantyMonths.ToString(CultureInfo.InvariantCulture)];
        var known = names.Concat(facts.Specs.Values.SelectMany(values => values)).SelectMany(Numbers);
        var unsupported = Numbers(draft.Vi).Concat(Numbers(draft.En)).Except(known, StringComparer.Ordinal);
        return new(draft.Vi, draft.En, [.. unsupported]);
    }

    private static IEnumerable<string> Numbers(string text) => NumberPattern().Matches(text).Select(match => match.Value);

    [GeneratedRegex(@"\d+(?:[.,]\d+)*")]
    private static partial Regex NumberPattern();
}
