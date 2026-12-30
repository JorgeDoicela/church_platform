using ChurchPlatform.Domain.Ministries;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChurchPlatform.Infrastructure.Persistence.Configurations;

public sealed class ChurchMinistryConfiguration : IEntityTypeConfiguration<ChurchMinistry>
{
    public void Configure(EntityTypeBuilder<ChurchMinistry> builder)
    {
        builder.ToTable("church_ministries", "ministries");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Name).HasMaxLength(ChurchMinistry.MaxNameLength).IsRequired();
        builder.Property(x => x.Slug).HasMaxLength(ChurchMinistry.MaxSlugLength).IsRequired();
        builder.Property(x => x.ScheduleHint).HasMaxLength(ChurchMinistry.MaxScheduleHintLength).IsRequired();
        builder.Property(x => x.Description).HasMaxLength(ChurchMinistry.MaxDescriptionLength).IsRequired();
        builder.Property(x => x.ImageUrl).HasMaxLength(ChurchMinistry.MaxImageUrlLength).IsRequired();
        builder.Property(x => x.ImageAlt).HasMaxLength(ChurchMinistry.MaxImageAltLength).IsRequired();
        builder.Property(x => x.ImagePosition).HasMaxLength(ChurchMinistry.MaxImagePositionLength).IsRequired();
        builder.Property(x => x.GalleryImagesJson).HasColumnType("jsonb").IsRequired().HasDefaultValueSql("'[]'::jsonb");
        builder.Property(x => x.IsActive).IsRequired().HasDefaultValue(true);
        builder.Property(x => x.DisplayOrder).IsRequired();

        builder.HasIndex(x => x.Slug).IsUnique();
        builder.HasIndex(x => new { x.MinistryId, x.IsActive, x.DisplayOrder });
        builder.HasIndex(x => new { x.IsActive, x.DisplayOrder });
    }
}
