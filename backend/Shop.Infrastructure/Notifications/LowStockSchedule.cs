using Hangfire;
using Microsoft.Extensions.Hosting;

namespace Shop.Infrastructure.Notifications;

public sealed class LowStockSchedule(IRecurringJobManager jobs) : IHostedService
{
    public Task StartAsync(CancellationToken cancellationToken)
    {
        // Vietnam is UTC+7 year-round, so midnight UTC is 07:00 in Vietnam.
        jobs.AddOrUpdate<NotificationJobs>(
            "daily-low-stock",
            job => job.SendLowStockAlertAsync(CancellationToken.None),
            Cron.Daily(0, 0),
            new RecurringJobOptions { TimeZone = TimeZoneInfo.Utc });
        return Task.CompletedTask;
    }

    public Task StopAsync(CancellationToken cancellationToken) => Task.CompletedTask;
}
