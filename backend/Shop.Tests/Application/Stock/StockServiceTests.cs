using Shop.Application.Common;
using Shop.Application.Stock;
using Shop.Domain.Products;
using Shop.Domain.Stock;

namespace Shop.Tests.Application.Stock;

public class StockServiceTests
{
    [Fact]
    public async Task ReceiptRetriesOnCurrentStockWithoutDuplicatingMovementAsync()
    {
        var repository = new StockRepositoryStub(4, 7);
        var service = new StockService(repository, TimeProvider.System);

        var result = await service.ReceiveAsync(new(1, 2, "Delivery"), 10, CancellationToken.None);

        Assert.Equal(new StockChangeResult(1, 9), result);
        Assert.Equal(2, repository.Attempts);
        var receipt = Assert.Single(repository.Product.StockMovements, item => item.Kind == StockMovementKind.Receipt);
        Assert.Equal(10, receipt.UserId);
        Assert.Equal((2, 9), (receipt.Quantity, receipt.StockAfter));
        Assert.Equal(repository.Product.Stock, repository.Product.StockMovements.Sum(item => item.Quantity));
    }

    [Fact]
    public async Task RemovalRechecksShortageAfterConflictAsync()
    {
        var repository = new StockRepositoryStub(4, 1);
        var service = new StockService(repository, TimeProvider.System);

        var result = await service.RemoveAsync(new(1, 3, "lost"), 10, CancellationToken.None);

        Assert.Equal(new StockChangeResult(1, 1, NotEnoughStock: true), result);
        Assert.Equal(1, repository.Attempts);
        Assert.Single(repository.Product.StockMovements);
    }

    [Fact]
    public async Task RepeatedConflictsStopWithOutdatedVersionAsync()
    {
        var repository = new StockRepositoryStub(4, 5, 6, 7, 8, 9);
        var service = new StockService(repository, TimeProvider.System);

        await Assert.ThrowsAsync<OutdatedVersionException>(() =>
            service.ReceiveAsync(new(1, 2), 10, CancellationToken.None));
        Assert.Equal(5, repository.Attempts);
    }

    [Fact]
    public async Task ReceiptCannotTakeStockPastTheProductFormLimitAsync()
    {
        var repository = new StockRepositoryStub(Product.MaxStock - 1);
        var service = new StockService(repository, TimeProvider.System);

        var error = await Assert.ThrowsAsync<InvalidValueException>(() =>
            service.ReceiveAsync(new(1, 2), 10, CancellationToken.None));

        Assert.Contains("quantity", error.Errors.Keys);
        Assert.Equal(Product.MaxStock - 1, repository.Product.Stock);
        Assert.Equal(0, repository.Attempts);
    }

    [Theory]
    [InlineData("other", "  ", "note")]
    [InlineData("unknown", null, "reason")]
    public async Task InvalidRemovalIsRejectedBeforeSavingAsync(string reason, string? note, string field)
    {
        var repository = new StockRepositoryStub(4);
        var service = new StockService(repository, TimeProvider.System);

        var error = await Assert.ThrowsAsync<InvalidValueException>(() =>
            service.RemoveAsync(new(1, 1, reason, note), 10, CancellationToken.None));

        Assert.Contains(field, error.Errors.Keys);
        Assert.Equal(0, repository.Attempts);
    }

    private sealed class StockRepositoryStub(params int[] balances) : IStockRepository
    {
        public Product Product { get; private set; } = null!;

        public int Attempts { get; private set; }

        public Task<Product?> FindForUpdateAsync(int productId, CancellationToken cancellationToken)
        {
            Product = new Product { Sku = "A" };
            Product.OpenStock(balances[Attempts], DateTimeOffset.UtcNow);
            return Task.FromResult<Product?>(Product);
        }

        public Task<bool> TrySaveAsync(CancellationToken cancellationToken) =>
            Task.FromResult(++Attempts == balances.Length);

        public Task<StockListDto> SearchAsync(StockQuery query, CancellationToken cancellationToken) =>
            throw new NotSupportedException();

        public Task<StockHistoryDto?> GetHistoryAsync(int productId, StockPageQuery query, CancellationToken cancellationToken) =>
            throw new NotSupportedException();
    }
}
