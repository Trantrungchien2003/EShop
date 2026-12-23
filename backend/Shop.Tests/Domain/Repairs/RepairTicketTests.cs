using Shop.Domain.Common;
using Shop.Domain.Repairs;

namespace Shop.Tests.Domain.Repairs;

public class RepairTicketTests
{
    private static readonly DateTimeOffset _now = new(2026, 12, 31, 17, 0, 0, TimeSpan.Zero);

    [Fact]
    public void NewTicketUsesVietnamDateAndStartsWithAnonymousLog()
    {
        var ticket = Create();
        Assert.StartsWith("RP270101", ticket.Code, StringComparison.Ordinal);
        Assert.Equal(13, ticket.Code.Length);
        Assert.All(ticket.Code[8..], character => Assert.Contains(character, TrackingCode.Alphabet));
        var log = Assert.Single(ticket.Logs);
        Assert.Equal(RepairStatus.Received, log.Status);
        Assert.Equal(_now, log.CreatedAt);
        Assert.Null(log.UserId);
    }

    [Theory]
    [InlineData(RepairStatus.Cancelled)]
    [InlineData(RepairStatus.Rejected)]
    public void EarlyClosureIsAllowedWithReasonAtEveryStepBeforeReturn(RepairStatus closure)
    {
        RepairStatus[] path = [RepairStatus.Checking, RepairStatus.Repairing, RepairStatus.Ready, RepairStatus.Returned];
        for (var step = 0; step < path.Length; step++)
        {
            var ticket = Create();
            foreach (var status in path.Take(step))
            {
                ticket.ChangeStatus(status, null, 1, _now);
            }

            Assert.Equal([path[step], RepairStatus.Rejected, RepairStatus.Cancelled], ticket.AllowedStatuses());
            Assert.Throws<InvalidOperationException>(() => ticket.ChangeStatus(closure, " ", 2, _now));
            ticket.ChangeStatus(closure, "Reason", 2, _now.AddMinutes(1));
            Assert.Equal(_now.AddMinutes(1), ticket.UpdatedAt);
            Assert.Equal(2, ticket.Logs.Last().UserId);
            Assert.Empty(ticket.AllowedStatuses());
            Assert.Throws<InvalidOperationException>(() => ticket.ChangeStatus(path[step], null, 1, _now));
            Assert.Equal(step + 2, ticket.Logs.Count);
        }
    }

    private static RepairTicket Create() => new(_now)
    {
        RequestId = Guid.NewGuid(),
        Language = Language.Vi,
        ProductText = "Printer",
        CustomerName = "Customer",
        Phone = "0912345678",
        Problem = "Broken",
    };
}
