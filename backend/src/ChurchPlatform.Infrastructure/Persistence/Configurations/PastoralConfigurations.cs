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

public sealed class ScriptureTopicConfiguration : IEntityTypeConfiguration<ScriptureTopic>
{
    public void Configure(EntityTypeBuilder<ScriptureTopic> builder)
    {
        builder.ToTable("scripture_topics", "pastoral");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.MinistryId).IsRequired();
        builder.Property(x => x.Slug).HasMaxLength(ScriptureTopic.MaxSlugLength).IsRequired();
        builder.Property(x => x.Label).HasMaxLength(ScriptureTopic.MaxLabelLength).IsRequired();
        builder.Property(x => x.Intro).HasMaxLength(ScriptureTopic.MaxIntroLength).IsRequired();
        builder.Property(x => x.RelatedGuideSlug).HasMaxLength(ScriptureTopic.MaxRelatedGuideSlugLength);
        builder.Property(x => x.IsActive).IsRequired();
        builder.Property(x => x.DisplayOrder).IsRequired();

        builder.HasMany(x => x.Cards)
            .WithOne(x => x.Topic)
            .HasForeignKey(x => x.TopicId)
            .OnDelete(DeleteBehavior.Cascade);

        builder.HasIndex(x => x.Slug).IsUnique();
        builder.HasIndex(x => new { x.IsActive, x.DisplayOrder });
    }
}

public sealed class ScriptureCardConfiguration : IEntityTypeConfiguration<ScriptureCard>
{
    public void Configure(EntityTypeBuilder<ScriptureCard> builder)
    {
        builder.ToTable("scripture_cards", "pastoral");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.TopicId).IsRequired();
        builder.Property(x => x.Reference).HasMaxLength(ScriptureCard.MaxReferenceLength).IsRequired();
        builder.Property(x => x.VerseText).HasMaxLength(ScriptureCard.MaxVerseTextLength).IsRequired();
        builder.Property(x => x.Reflection).HasMaxLength(ScriptureCard.MaxReflectionLength).IsRequired();
        builder.Property(x => x.Prayer).HasMaxLength(ScriptureCard.MaxPrayerLength).IsRequired();
        builder.Property(x => x.IsActive).IsRequired();
        builder.Property(x => x.DisplayOrder).IsRequired();

        builder.HasIndex(x => new { x.TopicId, x.IsActive, x.DisplayOrder });
    }
}

public sealed class CareVideoConfiguration : IEntityTypeConfiguration<CareVideo>
{
    public void Configure(EntityTypeBuilder<CareVideo> builder)
    {
        builder.ToTable("care_videos", "pastoral");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.MinistryId).IsRequired();
        builder.Property(x => x.Title).HasMaxLength(CareVideo.MaxTitleLength).IsRequired();
        builder.Property(x => x.Description).HasMaxLength(CareVideo.MaxDescriptionLength);
        builder.Property(x => x.Category).HasConversion<string>().HasMaxLength(40).IsRequired();
        builder.Property(x => x.RelatedGuideSlug).HasMaxLength(CareVideo.MaxRelatedGuideSlugLength);
        builder.Property(x => x.Platform).HasConversion<string>().HasMaxLength(32).IsRequired();
        builder.Property(x => x.OriginalUrl).HasMaxLength(CareVideo.MaxUrlLength).IsRequired();
        builder.Property(x => x.NormalizedUrl).HasMaxLength(CareVideo.MaxUrlLength).IsRequired();
        builder.Property(x => x.EmbedUrl).HasMaxLength(CareVideo.MaxUrlLength);
        builder.Property(x => x.ExternalVideoId).HasMaxLength(160);
        builder.Property(x => x.SupportsEmbed).IsRequired();
        builder.Property(x => x.IsVertical).IsRequired();
        builder.Property(x => x.ThumbnailUrl).HasMaxLength(CareVideo.MaxUrlLength);
        builder.Property(x => x.SpeakerName).HasMaxLength(CareVideo.MaxSpeakerLength);
        builder.Property(x => x.DurationLabel).HasMaxLength(CareVideo.MaxDurationLength);
        builder.Property(x => x.IsFeatured).IsRequired();
        builder.Property(x => x.IsActive).IsRequired();
        builder.Property(x => x.DisplayOrder).IsRequired();

        builder.HasIndex(x => new { x.IsActive, x.IsFeatured, x.DisplayOrder });
        builder.HasIndex(x => new { x.Category, x.IsActive });
        builder.HasIndex(x => x.RelatedGuideSlug);
    }
}
