using ChurchPlatform.Domain.Assistant;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChurchPlatform.Infrastructure.Persistence.Configurations;

public sealed class AssistantConversationConfiguration : IEntityTypeConfiguration<AssistantConversation>
{
    public void Configure(EntityTypeBuilder<AssistantConversation> builder)
    {
        builder.ToTable("assistant_conversations", "assistant");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.VisitorSessionHash).HasMaxLength(64).IsRequired();
        builder.Property(x => x.SourceRoute).HasMaxLength(AssistantConversation.MaxSourceRouteLength).IsRequired();
        builder.Property(x => x.CreatedAtUtc).IsRequired();
        builder.Property(x => x.LastMessageAtUtc).IsRequired();
        builder.Property(x => x.MessageCount).IsRequired();

        builder.HasMany(x => x.Messages)
            .WithOne()
            .HasForeignKey(x => x.ConversationId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.Navigation(x => x.Messages)
            .UsePropertyAccessMode(PropertyAccessMode.Field);

        builder.HasIndex(x => x.LastMessageAtUtc);
        builder.HasIndex(x => new { x.VisitorSessionHash, x.LastMessageAtUtc });
    }
}

public sealed class AssistantMessageConfiguration : IEntityTypeConfiguration<AssistantMessage>
{
    public void Configure(EntityTypeBuilder<AssistantMessage> builder)
    {
        builder.ToTable("assistant_messages", "assistant");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.ConversationId).IsRequired();
        builder.Property(x => x.Role).HasConversion<string>().HasMaxLength(20).IsRequired();
        builder.Property(x => x.Content).HasMaxLength(AssistantConversation.MaxAssistantReplyLength).IsRequired();
        builder.Property(x => x.Model).HasMaxLength(80);
        builder.Property(x => x.PromptTokens);
        builder.Property(x => x.CompletionTokens);
        builder.Property(x => x.LatencyMs);
        builder.Property(x => x.CreatedAtUtc).IsRequired();

        builder.HasIndex(x => new { x.ConversationId, x.CreatedAtUtc });
    }
}
