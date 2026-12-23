using Hangfire;
using Hangfire.Common;
using Microsoft.Extensions.Configuration;
using Microsoft.Extensions.DependencyInjection;
using Microsoft.Extensions.Hosting;
using Shop.Infrastructure;
using Shop.Infrastructure.Notifications;

namespace Shop.Tests.Infrastructure.Notifications;

public class LowStockScheduleTests
{
    [Theory]
    [InlineData(true, true)]
    [InlineData(true, false)]
    [InlineData(false, true)]
    public async Task OnlyWebApiWithJobsEnabledSchedulesDailyAtSevenInVietnamAsync(bool webApi, bool enabled)
    {
        var configuration = new ConfigurationBuilder().AddInMemoryCollection(new Dictionary<string, string?>
        {
            ["ConnectionStrings:ShopDatabase"] = "Server=localhost;Database=Unused",
            ["FileStorage:RootPath"] = "uploads",
            ["BackgroundJobs:Enabled"] = enabled.ToString(),
        }).Build();
        var services = new ServiceCollection();
        services.AddInfrastructure(configuration, AppContext.BaseDirectory, enableBackgroundJobs: webApi);
        var registrations = services.Where(service => service.ServiceType == typeof(IHostedService)
            && service.ImplementationType == typeof(LowStockSchedule));
        if (!webApi || !enabled)
        {
            Assert.Empty(registrations);
            return;
        }

        Assert.Single(registrations);
        var jobs = new RecordingJobManager();
        var schedule = new LowStockSchedule(jobs);
        await schedule.StartAsync(CancellationToken.None);

        var entry = Assert.Single(jobs.Entries);
        Assert.Equal(typeof(NotificationJobs), entry.Job.Type);
        Assert.Equal(nameof(NotificationJobs.SendLowStockAlertAsync), entry.Job.Method.Name);
        Assert.Equal("0 0 * * *", entry.Cron);
        Assert.Equal(TimeZoneInfo.Utc, entry.Options.TimeZone);
    }

    private sealed class RecordingJobManager : IRecurringJobManager
    {
        public List<(Job Job, string Cron, RecurringJobOptions Options)> Entries { get; } = [];

        public void AddOrUpdate(string recurringJobId, Job job, string cronExpression, RecurringJobOptions options) =>
            Entries.Add((job, cronExpression, options));

        public void Trigger(string recurringJobId) => throw new NotSupportedException();

        public void RemoveIfExists(string recurringJobId) => throw new NotSupportedException();
    }
}
