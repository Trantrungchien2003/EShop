using Shop.Domain.Products;

namespace Shop.Domain.Leads;

/// <summary>A customer's request for a quote or advice.</summary>
public class Lead
{
    public int Id { get; private set; }

    public required string Name { get; set; }

    public required string Phone { get; set; }

    public string Message { get; set; } = string.Empty;

    public int? ProductId { get; set; }

    public Product? Product { get; set; }

    public required LeadSource Source { get; init; }

    public LeadStatus Status { get; set; } = LeadStatus.New;

    /// <summary>The staff member handling the request.</summary>
    public int? AssignedToId { get; set; }

    /// <summary>When the customer agreed to the storage of their personal data.</summary>
    public required DateTimeOffset ConsentAt { get; init; }

    public required DateTimeOffset CreatedAt { get; init; }
}
