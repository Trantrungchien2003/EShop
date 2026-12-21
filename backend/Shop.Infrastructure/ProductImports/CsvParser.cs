using System.Text;

namespace Shop.Infrastructure.ProductImports;

/// <summary>
/// Reads CSV as Excel writes it: fields may be quoted and contain line breaks, and the separator is a comma, a
/// semicolon (Vietnamese settings) or a tab.
/// </summary>
public static class CsvParser
{
    private static readonly char[] _separators = [',', ';', '\t'];

    /// <returns>
    /// Every row, blank ones included, so that the row numbers match Excel. Null when a quote is not closed.
    /// </returns>
    public static List<List<string>>? Parse(string text)
    {
        var separator = FindSeparator(text);
        List<List<string>> rows = [];
        List<string> row = [];
        var field = new StringBuilder();
        var isQuoted = false;
        for (var index = 0; index < text.Length; index++)
        {
            var character = text[index];
            var next = index + 1 < text.Length ? text[index + 1] : '\0';
            if (isQuoted)
            {
                if (character != '"')
                {
                    field.Append(character);
                }
                else if (next == '"')
                {
                    field.Append('"');
                    index++;
                }
                else
                {
                    isQuoted = false;
                }
            }
            else if (character == '"' && field.Length == 0)
            {
                isQuoted = true;
            }
            else if (character == separator)
            {
                EndField();
            }
            else if (character is '\n' or '\r')
            {
                if (character == '\r' && next == '\n')
                {
                    index++;
                }

                EndRow();
            }
            else
            {
                field.Append(character);
            }
        }

        if (isQuoted)
        {
            return null;
        }

        if (field.Length > 0 || row.Count > 0)
        {
            EndRow();
        }

        return rows;

        void EndField()
        {
            row.Add(field.ToString());
            field.Clear();
        }

        void EndRow()
        {
            EndField();
            rows.Add(row);
            row = [];
        }
    }

    private static char FindSeparator(string text)
    {
        var header = text.AsSpan().TrimStart();
        var end = header.IndexOfAny('\r', '\n');
        var line = (end < 0 ? header : header[..end]).ToString();
        return _separators.MaxBy(separator => line.Count(character => character == separator));
    }
}
