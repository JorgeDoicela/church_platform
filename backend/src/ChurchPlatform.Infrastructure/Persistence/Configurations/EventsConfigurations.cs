using ChurchPlatform.Domain.Events;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChurchPlatform.Infrastructure.Persistence.Configurations;

public sealed class ChurchEventConfiguration : IEntityTypeConfiguration<ChurchEvent>
{
    public void Configure(EntityTypeBuilder<ChurchEvent> builder)
    {
        builder.ToTable("church_events", "events");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Title).HasMaxLength(ChurchEvent.MaxTitleLength).IsRequired();
        builder.Property(x => x.Slug).HasMaxLength(ChurchEvent.MaxSlugLength).IsRequired();
        builder.Property(x => x.Description).HasMaxLength(ChurchEvent.MaxDescriptionLength).IsRequired();
        builder.Property(x => x.EventDate).IsRequired();
        builder.Property(x => x.StartTime).IsRequired();
        builder.Property(x => x.EndTime);
        builder.Property(x => x.Location).HasMaxLength(ChurchEvent.MaxLocationLength).IsRequired();
        builder.Property(x => x.ImageUrl).HasMaxLength(ChurchEvent.MaxImageUrlLength).IsRequired();
        builder.Property(x => x.ImageAlt).HasMaxLength(ChurchEvent.MaxImageAltLength).IsRequired();
        builder.Property(x => x.ImagePosition).HasMaxLength(ChurchEvent.MaxImagePositionLength).IsRequired();
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(24).IsRequired();
        builder.Property(x => x.IsFeatured).IsRequired().HasDefaultValue(false);
        builder.Property(x => x.DisplayOrder).IsRequired();

        builder.HasIndex(x => x.Slug).IsUnique();
        builder.HasIndex(x => new { x.MinistryId, x.Status, x.EventDate, x.DisplayOrder });
        builder.HasIndex(x => new { x.Status, x.EventDate, x.DisplayOrder, x.StartTime });
    }
}
