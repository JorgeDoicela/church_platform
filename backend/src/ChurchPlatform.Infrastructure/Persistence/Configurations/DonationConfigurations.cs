using ChurchPlatform.Domain.Donations;
using Microsoft.EntityFrameworkCore;
using Microsoft.EntityFrameworkCore.Metadata.Builders;

namespace ChurchPlatform.Infrastructure.Persistence.Configurations;

public sealed class DonationChannelConfiguration : IEntityTypeConfiguration<DonationChannel>
{
    public void Configure(EntityTypeBuilder<DonationChannel> builder)
    {
        builder.ToTable("donation_channels", "donations");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.ChannelType)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(x => x.Title)
            .HasMaxLength(160)
            .IsRequired();

        builder.Property(x => x.BankName)
            .HasMaxLength(120)
            .IsRequired();

        builder.Property(x => x.AccountType)
            .HasConversion<string>()
            .HasMaxLength(32)
            .IsRequired();

        builder.Property(x => x.AccountNumber)
            .HasMaxLength(80)
            .IsRequired();

        builder.Property(x => x.AccountHolderName)
            .HasMaxLength(160)
            .IsRequired();

        builder.Property(x => x.AccountHolderDocument)
            .HasMaxLength(60)
            .IsRequired();

        builder.Property(x => x.CurrencyCode)
            .HasMaxLength(3)
            .IsRequired();

        builder.Property(x => x.QrImageUrl)
            .HasMaxLength(1000);

        builder.Property(x => x.ExternalUrl)
            .HasMaxLength(1000);

        builder.Property(x => x.Instructions)
            .HasMaxLength(1000)
            .IsRequired();

        builder.OwnsOne(x => x.PublicVisibility, visibility =>
        {
            visibility.Property(v => v.ShowChannelType)
                .HasColumnName("show_channel_type")
                .HasDefaultValue(false)
                .IsRequired();

            visibility.Property(v => v.ShowPrimaryBadge)
                .HasColumnName("show_primary_badge")
                .HasDefaultValue(false)
                .IsRequired();

            visibility.Property(v => v.ShowBankName)
                .HasColumnName("show_bank_name")
                .HasDefaultValue(false)
                .IsRequired();

            visibility.Property(v => v.ShowAccountType)
                .HasColumnName("show_account_type")
                .HasDefaultValue(false)
                .IsRequired();

            visibility.Property(v => v.ShowCurrency)
                .HasColumnName("show_currency")
                .HasDefaultValue(false)
                .IsRequired();
        });

        builder.Navigation(x => x.PublicVisibility).IsRequired();

        builder.HasIndex(x => new { x.MinistryId, x.DisplayOrder });
        builder.HasIndex(x => new { x.IsActive, x.IsPrimary, x.DisplayOrder });
    }
}

public sealed class DonationFundConfiguration : IEntityTypeConfiguration<DonationFund>
{
    public void Configure(EntityTypeBuilder<DonationFund> builder)
    {
        builder.ToTable("donation_funds", "donations");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Slug)
            .HasMaxLength(100)
            .IsRequired();

        builder.Property(x => x.Name)
            .HasMaxLength(140)
            .IsRequired();

        builder.Property(x => x.Description)
            .HasMaxLength(1000)
            .IsRequired();

        builder.Property(x => x.ScriptureReference)
            .HasMaxLength(120)
            .IsRequired();

        builder.Property(x => x.SuggestedConcept)
            .HasMaxLength(80)
            .IsRequired();

        builder.HasIndex(x => x.Slug).IsUnique();
        builder.HasIndex(x => new { x.MinistryId, x.DisplayOrder });
        builder.HasIndex(x => new { x.IsActive, x.DisplayOrder });
    }
}

public sealed class DonationFaqConfiguration : IEntityTypeConfiguration<DonationFaq>
{
    public void Configure(EntityTypeBuilder<DonationFaq> builder)
    {
        builder.ToTable("donation_faqs", "donations");
        builder.HasKey(x => x.Id);

        builder.Property(x => x.Question)
            .HasMaxLength(240)
            .IsRequired();

        builder.Property(x => x.Answer)
            .HasMaxLength(2000)
            .IsRequired();

        builder.HasIndex(x => new { x.MinistryId, x.DisplayOrder });
        builder.HasIndex(x => new { x.IsActive, x.DisplayOrder });
    }
}
