namespace Shop.Application.Common;

/// <param name="TotalCount">The number of matches on all pages.</param>
public sealed record PagedResult<T>(IReadOnlyList<T> Items, int TotalCount, int Page, int PageSize);
