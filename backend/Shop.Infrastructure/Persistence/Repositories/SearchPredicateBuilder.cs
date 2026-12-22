using System.Linq.Expressions;
using System.Text;
using Microsoft.EntityFrameworkCore;
using Shop.Domain.Common;

namespace Shop.Infrastructure.Persistence.Repositories;

/// <summary>Builds SQL-translatable accent-insensitive name and normalized phone search expressions.</summary>
internal static class SearchPredicateBuilder
{
    public const string AccentInsensitiveCollation = "Latin1_General_100_CI_AI";

    private const int MaxSearchWords = 10;

    public static string[] SplitNormalizedWords(string search) =>
        SearchText.Normalize(search)
            .Split(' ', StringSplitOptions.RemoveEmptyEntries)
            .Distinct(StringComparer.Ordinal)
            .Take(MaxSearchWords)
            .ToArray();

    /// <summary>
    /// Extracts phone fragments when the search looks like a full or partial phone number.
    /// Returns an empty array for non-phone queries.
    /// </summary>
    public static string[] ExtractPhoneFragments(string search)
    {
        var normalized = PhoneNumber.Normalize(search);
        if (normalized is not null)
        {
            return [normalized];
        }

        var cleaned = new StringBuilder(search.Length);
        var hasDigit = false;
        foreach (var character in search)
        {
            if (char.IsWhiteSpace(character) || character is '.' or '-' or '(' or ')')
            {
                continue;
            }

            if (char.IsAsciiDigit(character))
            {
                hasDigit = true;
                cleaned.Append(character);
            }
            else if (character == '+' && cleaned.Length == 0)
            {
                cleaned.Append(character);
            }
            else
            {
                return [];
            }
        }

        if (!hasDigit)
        {
            return [];
        }

        var fragment = cleaned.ToString();
        if (fragment.StartsWith("00", StringComparison.Ordinal) && fragment.Length > 2)
        {
            fragment = string.Concat("+", fragment.AsSpan(2));
        }

        if (fragment.StartsWith("+84", StringComparison.Ordinal) && fragment.Length > 3)
        {
            return [string.Concat("0", fragment.AsSpan(3))];
        }

        if (fragment.StartsWith("84", StringComparison.Ordinal) && fragment.Length > 3)
        {
            return [fragment, string.Concat("0", fragment.AsSpan(2))];
        }

        return [fragment];
    }

    public static Expression<Func<T, bool>> BuildNameMatchesAllWords<T>(
        Expression<Func<T, string>> nameSelector,
        IReadOnlyList<string> words)
    {
        var parameter = nameSelector.Parameters[0];
        Expression? body = null;
        foreach (var word in words)
        {
            var localWord = word;
            Expression<Func<string, bool>> wordMatch = name =>
                EF.Functions.Collate(name.Replace("đ", "d").Replace("Đ", "d"), AccentInsensitiveCollation)
                    .Contains(localWord);
            var rebound = new ParameterReplacer(wordMatch.Parameters[0], nameSelector.Body).Visit(wordMatch.Body);
            body = body is null ? rebound : Expression.AndAlso(body, rebound);
        }

        return Expression.Lambda<Func<T, bool>>(body ?? Expression.Constant(true), parameter);
    }

    public static Expression<Func<T, bool>> OrElse<T>(
        Expression<Func<T, bool>> left, Expression<Func<T, bool>> right)
    {
        var parameter = left.Parameters[0];
        var reboundRight = new ParameterReplacer(right.Parameters[0], parameter).Visit(right.Body);
        return Expression.Lambda<Func<T, bool>>(Expression.OrElse(left.Body, reboundRight), parameter);
    }

    private sealed class ParameterReplacer(ParameterExpression source, Expression replacement) : ExpressionVisitor
    {
        protected override Expression VisitParameter(ParameterExpression node) =>
            node == source ? replacement : base.VisitParameter(node);
    }
}
