using Shop.Domain.Products;

namespace Shop.Domain.Wishlists;

public class WishlistItem
{
    public WishlistItem(int userId, int productId, DateTimeOffset createdAt)
    {
        UserId = userId;
        ProductId = productId;
        CreatedAt = createdAt;
    }

    public int Id { get; private set; }

    public int UserId { get; private set; }

    public int ProductId { get; private set; }

    public Product? Product { get; private set; }

    public DateTimeOffset CreatedAt { get; private set; }
}
