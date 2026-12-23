using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Orders;
using Shop.Domain.Products;
using Shop.Domain.Stock;

namespace Shop.Infrastructure.Persistence.Configurations;

public class StockMovementConfiguration : IEntityTypeConfiguration<StockMovement>
{
    public void Configure(EntityTypeBuilder<StockMovement> builder)
    {
        builder.ToTable(table =>
        {
            table.HasCheckConstraint("CK_StockMovements_StockAfter", "[StockAfter] >= 0");
            table.HasCheckConstraint("CK_StockMovements_Quantity", "[Quantity] <> 0");
        });
        builder.Property(movement => movement.Note).HasMaxLength(StockMovement.MaxNoteLength);
        builder.HasIndex(movement => new { movement.ProductId, movement.CreatedAt });
        builder.HasOne<Product>().WithMany(product => product.StockMovements)
            .HasForeignKey(movement => movement.ProductId).OnDelete(DeleteBehavior.Restrict);
        builder.HasOne<Order>().WithMany()
            .HasForeignKey(movement => movement.OrderId).OnDelete(DeleteBehavior.Restrict);
    }
}
