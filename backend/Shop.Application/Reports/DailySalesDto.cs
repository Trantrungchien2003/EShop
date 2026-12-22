namespace Shop.Application.Reports;

/// <summary>One Vietnam day: orders placed that day (cancelled ones too) and completed sales by currency.</summary>
public sealed record DailySalesDto(DateOnly Date, int Orders, decimal CompletedVnd, decimal CompletedUsd);
