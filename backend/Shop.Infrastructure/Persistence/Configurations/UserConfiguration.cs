using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Application.Customers;
using Shop.Domain.Customers;
using Shop.Domain.Leads;
using Shop.Domain.Orders;
using Shop.Domain.Questions;
using Shop.Domain.Repairs;
using Shop.Domain.Reviews;
using Shop.Domain.Stock;
using Shop.Domain.Wishlists;
using Shop.Infrastructure.Users;

namespace Shop.Infrastructure.Persistence.Configurations;

public class UserConfiguration : IEntityTypeConfiguration<User>
{
    public void Configure(EntityTypeBuilder<User> builder)
    {
        builder.ToTable("Users", table => table.HasCheckConstraint("CK_Users_ResellerLevel", "[ResellerLevel] BETWEEN 1 AND 3"));
        builder.Property(user => user.PhoneNumber).HasMaxLength(20).IsUnicode(false);
        builder.Property(user => user.FullName).HasMaxLength(CustomerFields.MaxFullNameLength);

        // Here because the Domain entities cannot refer to User.
        builder.HasMany<CustomerNote>().WithOne().HasForeignKey(n => n.CreatedByUserId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany<Order>().WithOne()
            .HasForeignKey(order => order.UserId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany<OrderLog>().WithOne()
            .HasForeignKey(log => log.UserId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany<RepairTicketLog>().WithOne()
            .HasForeignKey(log => log.UserId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany<StockMovement>().WithOne()
            .HasForeignKey(movement => movement.UserId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany<Lead>().WithOne()
            .HasForeignKey(lead => lead.AssignedToId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany<ProductQuestion>().WithOne().HasForeignKey(r => r.AnsweredByUserId).OnDelete(DeleteBehavior.Restrict);
        builder.HasMany<ProductReview>().WithOne().HasForeignKey(r => r.UserId).OnDelete(DeleteBehavior.Cascade);
        builder.HasMany<WishlistItem>().WithOne()
            .HasForeignKey(item => item.UserId).OnDelete(DeleteBehavior.Cascade);
    }
}
