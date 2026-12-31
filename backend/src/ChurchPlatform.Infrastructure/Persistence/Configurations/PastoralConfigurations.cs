using ChurchPlatform.Domain.Pastoral;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChurchPlatform.Infrastructure.Persistence.Configurations;

public sealed class CareGuideConfiguration : IEntityTypeConfiguration<CareGuide>
{
    public void Configure(EntityTypeBuilder<CareGuide> builder)
    {
        builder.ToTable("care_guides", "pastoral");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.MinistryId).IsRequired();
        builder.Property(x => x.Slug).HasMaxLength(CareGuide.MaxSlugLength).IsRequired();
        builder.Property(x => x.Title).HasMaxLength(CareGuide.MaxTitleLength).IsRequired();
        builder.Property(x => x.Subtitle).HasMaxLength(CareGuide.MaxSubtitleLength);
        builder.Property(x => x.Category).HasConversion<string>().HasMaxLength(40).IsRequired();
        builder.Property(x => x.Summary).HasMaxLength(CareGuide.MaxSummaryLength).IsRequired();
        builder.Property(x => x.ContentMarkdown).HasMaxLength(CareGuide.MaxContentLength).IsRequired();
        builder.Property(x => x.AnchorScripturesJson).HasColumnType("jsonb").IsRequired();
        builder.Property(x => x.GuidedPrayer).HasMaxLength(CareGuide.MaxGuidedPrayerLength);
        builder.Property(x => x.RelatedSermonIdsJson).HasColumnType("jsonb").IsRequired();
        builder.Property(x => x.IsFeatured).IsRequired();
        builder.Property(x => x.IsCrisisTopic).IsRequired();
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(32).IsRequired();
        builder.Property(x => x.DisplayOrder).IsRequired();

        builder.HasIndex(x => x.Slug).IsUnique();
        builder.HasIndex(x => new { x.Status, x.DisplayOrder });
        builder.HasIndex(x => new { x.MinistryId, x.Category, x.DisplayOrder });
    }
}

public sealed class CareRequestConfiguration : IEntityTypeConfiguration<CareRequest>
{
    public void Configure(EntityTypeBuilder<CareRequest> builder)
    {
        builder.ToTable("care_requests", "pastoral");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.MinistryId).IsRequired();
        builder.Property(x => x.RequestType).HasConversion<string>().HasMaxLength(40).IsRequired();
        builder.Property(x => x.TopicSlug).HasMaxLength(CareRequest.MaxTopicSlugLength);
        builder.Property(x => x.RequesterName).HasMaxLength(CareRequest.MaxRequesterNameLength);
        builder.Property(x => x.IsAnonymous).IsRequired();
        builder.Property(x => x.PreferredContactMethod).HasConversion<string>().HasMaxLength(32).IsRequired();
        builder.Property(x => x.ContactValue).HasMaxLength(CareRequest.MaxContactValueLength);
        builder.Property(x => x.Message).HasMaxLength(CareRequest.MaxMessageLength).IsRequired();
        builder.Property(x => x.UrgencyLevel).HasConversion<string>().HasMaxLength(24).IsRequired();
        builder.Property(x => x.Status).HasConversion<string>().HasMaxLength(32).IsRequired();
        builder.Property(x => x.InternalNotes).HasMaxLength(CareRequest.MaxInternalNotesLength);

        builder.HasIndex(x => new { x.MinistryId, x.Status, x.UrgencyLevel, x.CreatedAtUtc });
        builder.HasIndex(x => new { x.MinistryId, x.RequestType, x.CreatedAtUtc });
    }
}
