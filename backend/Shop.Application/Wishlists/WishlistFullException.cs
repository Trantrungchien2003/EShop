namespace Shop.Application.Wishlists;

public class WishlistFullException : Exception
{
    public WishlistFullException()
        : base("The wishlist is full.")
    {
    }

    public WishlistFullException(string message)
        : base(message)
    {
    }

    public WishlistFullException(string message, Exception innerException)
        : base(message, innerException)
    {
    }
}
