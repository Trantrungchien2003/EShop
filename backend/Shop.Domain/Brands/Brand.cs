namespace Shop.Domain.Brands;

public class Brand
{
    public int Id { get; private set; }

    public required string Name { get; set; }

    public required string Slug { get; set; }

    public string? LogoPath { get; set; }

    public bool IsActive { get; set; } = true;
}
