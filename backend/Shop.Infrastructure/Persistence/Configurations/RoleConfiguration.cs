using Microsoft.AspNetCore.Identity;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Application.Users;

namespace Shop.Infrastructure.Persistence.Configurations;

public class RoleConfiguration : IEntityTypeConfiguration<IdentityRole<int>>
{
    public void Configure(EntityTypeBuilder<IdentityRole<int>> builder)
    {
        builder.ToTable("Roles");
        builder.HasData(
            CreateRole(1, RoleNames.Administrator),
            CreateRole(2, RoleNames.Sales),
            CreateRole(3, RoleNames.Warehouse));
    }

    // The stamp must be constant, or every migration would update the roles.
    private static IdentityRole<int> CreateRole(int id, string name) => new(name)
    {
        Id = id,
        NormalizedName = name.ToUpperInvariant(),
        ConcurrencyStamp = name,
    };
}
