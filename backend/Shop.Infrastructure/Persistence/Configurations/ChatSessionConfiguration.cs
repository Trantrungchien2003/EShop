using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Chats;

namespace Shop.Infrastructure.Persistence.Configurations;

public class ChatSessionConfiguration : IEntityTypeConfiguration<ChatSession>
{
    public void Configure(EntityTypeBuilder<ChatSession> builder)
    {
        builder.Property(session => session.Id).ValueGeneratedNever();
        builder.Property(session => session.Number).UseIdentityColumn()
            .Metadata.SetAfterSaveBehavior(PropertySaveBehavior.Ignore);
        builder.HasIndex(session => session.Number).IsUnique();
        builder.Property(session => session.HandoffSummary).HasMaxLength(1000);
        builder.HasIndex(session => session.UpdatedAt);
        builder.HasIndex(session => new { session.HandoffReason, session.UpdatedAt });
        builder.HasMany(session => session.Messages).WithOne()
            .HasForeignKey(message => message.SessionId).OnDelete(DeleteBehavior.Cascade);
    }
}
