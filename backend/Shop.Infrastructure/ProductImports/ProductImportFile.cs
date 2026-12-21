using System.Globalization;
using System.IO.Compression;
using System.Text;
using ClosedXML.Excel;
using Microsoft.Extensions.Logging;
using Shop.Application.ProductImports;

namespace Shop.Infrastructure.ProductImports;

/// <summary>Reads .xlsx and CSV files, and writes the .xlsx template.</summary>
public partial class ProductImportFile(ILogger<ProductImportFile> logger) : IProductImportFile
{
    private const string ProductSheet = "Sản phẩm";

    private const string HelpSheet = "Hướng dẫn";

    private const string OptionSheet = "Danh sách";

    private const int MaxColumns = 200;

    // A small .xlsx file can hold far more than its size, because it is a ZIP file.
    private const long MaxUnpackedBytes = 100 * 1024 * 1024;

    // Fails on other encodings instead of silently replacing Vietnamese letters.
    private static readonly UTF8Encoding _strictUtf8 =
        new(encoderShouldEmitUTF8Identifier: false, throwOnInvalidBytes: true);

    public ImportTable Read(Stream content, int maxRows)
    {
        Span<byte> start = stackalloc byte[4];
        content.ReadAtLeast(start, start.Length, throwOnEndOfStream: false);
        content.Position = 0;
        if (start.StartsWith("PK"u8))
        {
            return ReadExcel(content, maxRows);
        }

        // An .xls file from Excel 2003 or earlier, or a file with a password.
        return start.SequenceEqual<byte>([0xD0, 0xCF, 0x11, 0xE0])
            ? new(ProductImportFileProblem.Unreadable)
            : ReadCsv(content, maxRows);
    }

    public byte[] CreateTemplate(
        IReadOnlyList<ProductImportColumn> columns, IReadOnlyList<string> categories, IReadOnlyList<string> brands)
    {
        using var workbook = new XLWorkbook();
        var products = workbook.AddWorksheet(ProductSheet);
        var help = workbook.AddWorksheet(HelpSheet);
        var options = workbook.AddWorksheet(OptionSheet);

        WriteOptions(1, "Danh mục", categories);
        WriteOptions(2, "Thương hiệu", brands);
        WriteOptions(3, "Có hoặc Không", [ProductImportColumns.Yes, ProductImportColumns.No]);

        help.Cell(1, 1).Value =
            $"Mỗi dòng trong trang \"{ProductSheet}\" là một sản phẩm. Cột có dấu * là bắt buộc khi thêm mới.";
        help.Cell(2, 1).Value = "Khi SKU đã có: ô bỏ trống và cột bị xóa sẽ giữ nguyên giá trị cũ.";
        help.Cell(4, 1).Value = "Cột";
        help.Cell(4, 2).Value = "Giải thích";
        help.Cell(4, 3).Value = "Ví dụ";
        help.Range(4, 1, 4, 3).Style.Font.Bold = true;
        help.Column(1).Width = 28;
        help.Column(2).Width = 85;
        help.Column(3).Width = 34;

        foreach (var (index, column) in columns.Index())
        {
            var number = index + 1;
            var header = products.Cell(1, number);
            header.Value = column.IsRequired ? $"{column.Header} *" : column.Header;
            header.Style.Font.Bold = true;
            header.Style.Fill.BackgroundColor = column.IsRequired ? XLColor.LightYellow : XLColor.LightGray;
            products.Column(number).Width = Math.Max(16, column.Header.Length + 4);

            help.Cell(number + 4, 1).Value = header.Value;
            help.Cell(number + 4, 2).Value = column.Help;
            help.Cell(number + 4, 3).Value = column.Example;

            var (optionColumn, optionCount) = column.Field switch
            {
                ProductImportColumns.CategoryField => (1, categories.Count),
                ProductImportColumns.BrandField => (2, brands.Count),
                ProductImportColumns.QuoteOnlyField or ProductImportColumns.ActiveField => (3, 2),
                _ => (0, 0),
            };
            var cells = products.Range(2, number, ProductImportService.MaxRows + 1, number);
            if (optionCount > 0)
            {
                cells.CreateDataValidation().List(options.Range(2, optionColumn, optionCount + 1, optionColumn));
            }
            else if (column.Field == ProductImportColumns.SkuField)
            {
                // Text, or Excel drops the zeros in front of 00123.
                cells.Style.NumberFormat.Format = "@";
            }
        }

        products.SheetView.Freeze(1, 1);
        using var file = new MemoryStream();
        workbook.SaveAs(file);
        return file.ToArray();

        void WriteOptions(int column, string title, IReadOnlyList<string> values)
        {
            options.Cell(1, column).Value = title;
            options.Cell(1, column).Style.Font.Bold = true;
            options.Column(column).Width = 34;
            foreach (var (index, value) in values.Index())
            {
                options.Cell(index + 2, column).Value = value;
            }
        }
    }

    [LoggerMessage(LogLevel.Information, "An Excel file with products could not be read.")]
    private static partial void LogUnreadable(ILogger logger, Exception exception);

    private static ImportTable ReadCsv(Stream content, int maxRows)
    {
        string text;
        try
        {
            using var reader = new StreamReader(
                content, _strictUtf8, detectEncodingFromByteOrderMarks: true, leaveOpen: true);
            text = reader.ReadToEnd();
        }
        catch (DecoderFallbackException)
        {
            return new(ProductImportFileProblem.NotUtf8);
        }

        if (text.Contains('\0', StringComparison.Ordinal) || CsvParser.Parse(text) is not { } lines)
        {
            return new(ProductImportFileProblem.Unreadable);
        }

        return ToTable(
            lines.Select((line, index) =>
                new ImportRow(index + 1, [.. line.Take(MaxColumns).Select(field => new ImportCell(Clean(field)))])),
            maxRows);
    }

    private ImportTable ReadExcel(Stream content, int maxRows)
    {
        try
        {
            using (var archive = new ZipArchive(content, ZipArchiveMode.Read, leaveOpen: true))
            {
                if (archive.Entries.Sum(entry => entry.Length) > MaxUnpackedBytes)
                {
                    return new(ProductImportFileProblem.Unreadable);
                }
            }

            content.Position = 0;
            using var workbook = new XLWorkbook(content);
            if (!workbook.TryGetWorksheet(ProductSheet, out var sheet))
            {
                sheet = workbook.Worksheets.First(item => item.Visibility == XLWorksheetVisibility.Visible);
            }

            var width = Math.Min(MaxColumns, sheet.LastColumnUsed(XLCellsUsedOptions.Contents)?.ColumnNumber() ?? 0);
            return ToTable(
                sheet.RowsUsed(XLCellsUsedOptions.Contents).Select(row => new ImportRow(
                    row.RowNumber(), [.. Enumerable.Range(1, width).Select(column => ReadCell(row.Cell(column)))])),
                maxRows);
        }
        catch (Exception exception) when (exception is not OutOfMemoryException)
        {
            // The library reports damaged files with many kinds of exceptions.
            LogUnreadable(logger, exception);
            return new(ProductImportFileProblem.Unreadable);
        }
    }

    private static ImportTable ToTable(IEnumerable<ImportRow> lines, int maxRows)
    {
        // The header, the allowed rows, and one more to know that there are too many.
        var rows = lines.Where(row => row.Cells.Any(cell => !cell.IsBlank)).Take(maxRows + 2).ToList();
        if (rows.Count == 0)
        {
            return new(ProductImportFileProblem.NoRows);
        }

        return rows.Count > maxRows + 1
            ? new(ProductImportFileProblem.TooManyRows)
            : new(null, [.. rows[0].Cells.Select(cell => cell.Text)], rows[1..]);
    }

    private static ImportCell ReadCell(IXLCell cell)
    {
        // For a formula, the value that Excel stored: the library does not know every function.
        var value = cell.HasFormula ? cell.CachedValue : cell.Value;
        if (value.IsError)
        {
            return new(string.Empty, IsBroken: true);
        }

        if (value.IsNumber && Math.Abs(value.GetNumber()) < 1e15)
        {
            var number = (decimal)value.GetNumber();
            var format = cell.Style.NumberFormat;
            return new(
                format.NumberFormatId <= 0 && string.IsNullOrEmpty(format.Format)
                    ? number.ToString("0.###############", CultureInfo.InvariantCulture)
                    : Clean(cell.GetFormattedString(CultureInfo.InvariantCulture)),
                number);
        }

        return new(Clean(value.IsText ? value.GetText() : value.ToString(CultureInfo.InvariantCulture)));
    }

    private static string Clean(string text) => text.ReplaceLineEndings("\n").Trim();
}
