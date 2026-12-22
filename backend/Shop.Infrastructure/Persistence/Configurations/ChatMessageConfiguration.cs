using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;
using Shop.Domain.Chats;

namespace Shop.Infrastructure.Persistence.Configurations;

public class ChatMessageConfiguration : IEntityTypeConfiguration<ChatMessage>
{
    public void Configure(EntityTypeBuilder<ChatMessage> builder)
    {
        // Answers are capped by the reply token limit; 8000 characters leaves room for Vietnamese text.
        builder.Property(message => message.Content).HasMaxLength(8000);
        builder.HasIndex(message => new { message.SessionId, message.Id });
    }
}
