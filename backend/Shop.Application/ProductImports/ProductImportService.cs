using System.ComponentModel.DataAnnotations;
using Shop.Application.Brands;
using Shop.Application.Categories;
using Shop.Application.Common;
using Shop.Application.Products;
using Shop.Domain.Common;
using Shop.Domain.Products;

namespace Shop.Application.ProductImports;

/// <summary>
/// Adds and updates products from a file. For a SKU that exists, blank cells and missing columns keep the current
/// value, so a file with only SKUs and prices updates only the prices.
/// </summary>
public class ProductImportService(
    IProductRepository products,
    ICategoryRepository categories,
    IBrandRepository brands,
    IProductImportFile files,
    TimeProvider timeProvider)
{
    public const int MaxRows = 1000;

    private const int MaxShownLength = 200;

    private static readonly SaveProductRequest _newProduct = new(
        Sku: string.Empty,
        CategoryId: 0,
        BrandId: 0,
        Stock: 0,
        WarrantyMonths: 12,
        IsQuoteOnly: false,
        IsActive: true,
        PriceVnd: null,
        PriceUsd: null,
        Specs: [],
        Vi: new(string.Empty, string.Empty, string.Empty),
        En: new(string.Empty, string.Empty, string.Empty));

    public async Task<byte[]> CreateTemplateAsync(CancellationToken cancellationToken)
    {
        var options = await GetOptionsAsync(cancellationToken);
        return files.CreateTemplate(ProductImportColumns.All, options.Categories.Labels, options.Brands.Labels);
    }

    /// <summary>What <see cref="ImportAsync"/> would do. Saves nothing.</summary>
    public async Task<ProductImportDto> PreviewAsync(Stream content, CancellationToken cancellationToken) =>
        (await PlanAsync(content, cancellationToken)).Result;

    /// <summary>Saves the valid rows together: all of them, or none when saving fails.</summary>
    /// <exception cref="DuplicateValueException">Someone else saved the same SKU or slug at the same moment.</exception>
    /// <exception cref="OutdatedVersionException">A product changed at the same moment.</exception>
    public async Task<ProductImportDto> ImportAsync(Stream content, int userId, CancellationToken cancellationToken)
    {
        var (result, changes) = await PlanAsync(content, cancellationToken);
        foreach (var (request, existing) in changes)
        {
            var product = existing ?? new Product { Sku = request.Sku };
            ProductMapper.Apply(request, product, userId, timeProvider.GetUtcNow());
            if (existing is null)
            {
                products.Add(product);
            }
            else
            {
                products.RequireVersion(product, product.Version);
            }
        }

        if (changes.Count > 0)
        {
            await products.SaveChangesAsync(cancellationToken);
        }

        return result;
    }

    private async Task<(ProductImportDto Result, List<(SaveProductRequest Request, Product? Existing)> Changes)>
        PlanAsync(Stream content, CancellationToken cancellationToken)
    {
        var table = files.Read(content, MaxRows);
        var columns = MatchColumns(table.Headers, out var unknownColumns, out var headerProblem);
        if ((table.Problem ?? headerProblem ?? (table.Rows.Count == 0 ? ProductImportFileProblem.NoRows : null))
            is { } problem)
        {
            return (new(problem, [], []), []);
        }

        var skuIndex = columns.Single(item => item.Column.Field == ProductImportColumns.SkuField).Index;
        var skuCounts = table.Rows.CountBy(row => CellAt(row, skuIndex).Text, StringComparer.OrdinalIgnoreCase)
            .ToDictionary(StringComparer.OrdinalIgnoreCase);
        var existing = (await products.FindBySkusAsync(skuCounts.Keys, cancellationToken))
            .ToDictionary(product => product.Sku, StringComparer.OrdinalIgnoreCase);
        var slugOwners = await products.GetSlugOwnersAsync(cancellationToken);
        var options = await GetOptionsAsync(cancellationToken);

        List<ProductImportRowDto> rows = [];
        List<(SaveProductRequest, Product?)> changes = [];
        foreach (var row in table.Rows)
        {
            var sku = CellAt(row, skuIndex).Text;
            var product = existing.GetValueOrDefault(sku);
            var before = product is null ? null : ProductMapper.ToRequest(product);
            var (request, errors) = ReadRow(row, columns, before, options);
            request = FillSlugs(request, slugOwners);

            await CheckAsync(request, before, product?.Id, errors, slugOwners, cancellationToken);
            if (product is not null && !product.CanCorrectStock(request.Stock))
            {
                errors.TryAdd("stock", ProductImportErrorCode.StockTracksSerials);
            }

            if (sku.Length > 0 && skuCounts[sku] > 1)
            {
                errors[ProductImportColumns.SkuField] = ProductImportErrorCode.RepeatedSku;
            }

            var differences = errors.Count > 0 ? [] : FindChanges(before, request, options);
            var action = errors.Count > 0 ? ProductImportAction.Invalid
                : product is null ? ProductImportAction.Create
                : differences.Count > 0 ? ProductImportAction.Update
                : ProductImportAction.Unchanged;
            rows.Add(new(row.Number, Shorten(sku), Shorten(request.Vi.Name), action, differences, ToDtos(errors)));
            if (action is ProductImportAction.Create or ProductImportAction.Update)
            {
                changes.Add((request, product));

                // Later rows cannot use the slugs of this one. Zero stands for a product that has no ID yet.
                slugOwners[(Language.Vi, request.Vi.Slug)] = product?.Id ?? 0;
                slugOwners[(Language.En, request.En.Slug)] = product?.Id ?? 0;
            }
        }

        return (new(null, unknownColumns, rows), changes);
    }

    private async Task<ProductImportOptions> GetOptionsAsync(CancellationToken cancellationToken)
    {
        var allCategories = await categories.GetAllAsync(cancellationToken);
        var allBrands = await brands.GetAllAsync(cancellationToken);
        return new(
            new([.. allCategories.Select(category =>
            {
                var text = category.Translations.Single(item => item.Language == Language.Vi);
                return (category.Id, text.Name, text.Slug);
            })]),
            new([.. allBrands.Select(brand => (brand.Id, brand.Name, brand.Slug))]));
    }

    private static List<(int Index, ProductImportColumn Column)> MatchColumns(
        IReadOnlyList<string> headers, out List<string> unknownColumns, out ProductImportFileProblem? problem)
    {
        var known = ProductImportColumns.All.ToDictionary(column => Simplify(column.Header));
        List<(int Index, ProductImportColumn Column)> columns = [];
        unknownColumns = [];
        foreach (var (index, header) in headers.Index())
        {
            if (known.TryGetValue(Simplify(header), out var column))
            {
                columns.Add((index, column));
            }
            else if (!string.IsNullOrWhiteSpace(header))
            {
                unknownColumns.Add(Shorten(header));
            }
        }

        problem = columns.All(item => item.Column.Field != ProductImportColumns.SkuField)
            ? ProductImportFileProblem.NoSkuColumn
            : columns.CountBy(item => item.Column.Field).Any(count => count.Value > 1)
                ? ProductImportFileProblem.RepeatedColumn
                : null;
        return columns;

        // The template marks required columns with *.
        static string Simplify(string header) => SearchText.Normalize(header.Replace('*', ' ')).Trim();
    }

    private static (SaveProductRequest Request, Dictionary<string, ProductImportErrorCode> Errors) ReadRow(
        ImportRow row,
        List<(int Index, ProductImportColumn Column)> columns,
        SaveProductRequest? before,
        ProductImportOptions options)
    {
        var request = before ?? _newProduct;
        Dictionary<string, ProductImportErrorCode> errors = [];
        HashSet<string> filled = [];
        foreach (var (index, column) in columns)
        {
            var cell = CellAt(row, index);
            if (cell.IsBlank)
            {
                continue;
            }

            filled.Add(column.Field);
            if (cell.IsBroken)
            {
                errors[column.Field] = ProductImportErrorCode.UnreadableCell;
            }
            else if (column.Read(request, cell, options) is { } changed)
            {
                request = changed;
            }
            else
            {
                errors[column.Field] = column.ReadError;
            }
        }

        if (before is not null)
        {
            // Upper and lower case are the same SKU.
            request = request with { Sku = before.Sku };
            if (request.IsQuoteOnly && !before.IsQuoteOnly)
            {
                // The old prices go away by themselves. A price typed in the same row is a contradiction.
                request = request with
                {
                    PriceVnd = filled.Contains(ProductImportColumns.PriceVndField) ? request.PriceVnd : null,
                    PriceUsd = filled.Contains(ProductImportColumns.PriceUsdField) ? request.PriceUsd : null,
                };
            }
        }

        return (request, errors);
    }

    private static SaveProductRequest FillSlugs(
        SaveProductRequest request, Dictionary<(Language Language, string Slug), int> owners)
    {
        return request with { Vi = Fill(Language.Vi, request.Vi), En = Fill(Language.En, request.En) };

        ProductText Fill(Language language, ProductText text)
        {
            if (text.Slug.Length > 0)
            {
                return text;
            }

            // Different models often have the same name, so the SKU makes the address unique.
            var slug = Slug.Create(text.Name);
            return text with
            {
                Slug = owners.ContainsKey((language, slug)) ? Slug.Create($"{request.Sku} {text.Name}") : slug,
            };
        }
    }

    private async Task CheckAsync(
        SaveProductRequest request,
        SaveProductRequest? before,
        int? id,
        Dictionary<string, ProductImportErrorCode> errors,
        Dictionary<(Language Language, string Slug), int> slugOwners,
        CancellationToken cancellationToken)
    {
        foreach (var (field, rule) in RequestRules.FindBroken(request))
        {
            errors.TryAdd(field, rule switch
            {
                RequiredAttribute => ProductImportErrorCode.Required,
                MaxLengthAttribute => ProductImportErrorCode.TooLong,
                RangeAttribute => ProductImportErrorCode.OutOfRange,
                _ when field == ProductImportColumns.SkuField => ProductImportErrorCode.InvalidSku,
                _ => ProductImportErrorCode.InvalidSlug,
            });
        }

        if (request.CategoryId == 0)
        {
            errors.TryAdd(ProductImportColumns.CategoryField, ProductImportErrorCode.Required);
        }

        if (request.BrandId == 0)
        {
            errors.TryAdd(ProductImportColumns.BrandField, ProductImportErrorCode.Required);
        }

        if (!ProductValidator.IsValidVideoUrl(request.VideoUrl))
        {
            errors.TryAdd(ProductImportColumns.VideoUrlField, ProductImportErrorCode.InvalidVideoUrl);
        }

        // The prices cannot be judged when this cell is unclear.
        if (!errors.ContainsKey(ProductImportColumns.QuoteOnlyField))
        {
            foreach (var field in ProductValidator.FindPriceAndSpecErrors(request).Keys)
            {
                if (field.StartsWith("resellerPrices[", StringComparison.Ordinal))
                {
                    errors.TryAdd(ProductImportColumns.SkuField, ProductImportErrorCode.ResellerPriceConflict);
                    continue;
                }
                if (field.StartsWith("priceTiers[", StringComparison.Ordinal))
                {
                    errors.TryAdd(ProductImportColumns.SkuField, ProductImportErrorCode.PriceTierConflict);
                    continue;
                }
                errors.TryAdd(field, field switch
                {
                    ProductImportColumns.PriceVndField => PriceError(request.PriceVnd),
                    ProductImportColumns.PriceUsdField => PriceError(request.PriceUsd),
                    _ => ProductImportErrorCode.InvalidSpec,
                });
            }
        }

        if (id is { } productId && request.IsQuoteOnly && before is { IsQuoteOnly: false }
            && await products.HasSaleEndingAfterAsync(productId, timeProvider.GetUtcNow(), cancellationToken))
        {
            errors.TryAdd(ProductImportColumns.QuoteOnlyField, ProductImportErrorCode.OnSale);
        }

        CheckSlug("vi.slug", Language.Vi, request.Vi);
        CheckSlug("en.slug", Language.En, request.En);

        ProductImportErrorCode PriceError(decimal? price) =>
            request.IsQuoteOnly ? ProductImportErrorCode.PriceNotAllowed
            : price is null ? ProductImportErrorCode.Required
            : ProductImportErrorCode.InvalidPrice;

        void CheckSlug(string field, Language language, ProductText text)
        {
            if (text.Name.Length == 0 && text.Slug.Length == 0)
            {
                // The slug is made from the name, so the message about the name is enough.
                errors.Remove(field);
            }
            else if (ProductSlugs.Reserved.Contains(text.Slug))
            {
                errors[field] = ProductImportErrorCode.SlugReserved;
            }
            else if (slugOwners.TryGetValue((language, text.Slug), out var owner) && owner != id)
            {
                errors.TryAdd(field, ProductImportErrorCode.SlugTaken);
            }
        }
    }

    private static List<ProductImportChangeDto> FindChanges(
        SaveProductRequest? before, SaveProductRequest after, ProductImportOptions options) =>
        [.. from column in ProductImportColumns.All
            let oldValue = before is null ? string.Empty : column.Show(before, options)
            let newValue = column.Show(after, options)
            where oldValue != newValue
            select new ProductImportChangeDto(
                column.Header, before is null ? null : Shorten(oldValue), Shorten(newValue))];

    private static List<ProductImportErrorDto> ToDtos(Dictionary<string, ProductImportErrorCode> errors) =>
        [.. ProductImportColumns.All
            .Where(column => errors.ContainsKey(column.Field))
            .Select(column => new ProductImportErrorDto(column.Header, errors[column.Field]))];

    private static ImportCell CellAt(ImportRow row, int index) =>
        index < row.Cells.Count ? row.Cells[index] : new(string.Empty);

    private static string Shorten(string text) => text.Length > MaxShownLength ? $"{text[..MaxShownLength]}…" : text;
}
