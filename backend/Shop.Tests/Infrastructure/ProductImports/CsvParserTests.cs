using Shop.Infrastructure.ProductImports;

namespace Shop.Tests.Infrastructure.ProductImports;

public class CsvParserTests
{
    [Theory]
    [InlineData("SKU,Tên\r\nA,Máy in\r\n")]
    [InlineData("SKU;Tên\nA;Máy in")]
    [InlineData("SKU\tTên\rA\tMáy in\r")]
    public void SeparatorsAndLineEndingsAreRecognized(string text) =>
        Assert.Equal([["SKU", "Tên"], ["A", "Máy in"]], CsvParser.Parse(text));

    [Fact]
    public void QuotedFieldsKeepSeparatorsQuotesAndLineBreaks() =>
        Assert.Equal(
            [["SKU", "Mô tả"], ["A", "Khổ 80mm, \"nhanh\"\nin nhiệt"], ["B", ""]],
            CsvParser.Parse("SKU,Mô tả\nA,\"Khổ 80mm, \"\"nhanh\"\"\nin nhiệt\"\nB,\"\""));

    [Fact]
    public void BlankRowsAreCounted() => Assert.Equal(3, CsvParser.Parse("SKU\n\nA")?.Count);

    [Fact]
    public void InchMarksInsideATextAreKept() =>
        Assert.Equal([["SKU", "Tên"], ["A", "Màn 15\" đen"]], CsvParser.Parse("SKU,Tên\nA,Màn 15\" đen"));

    [Fact]
    public void OpenQuoteIsAnError() => Assert.Null(CsvParser.Parse("SKU,Tên\nA,\"Máy in"));
}
