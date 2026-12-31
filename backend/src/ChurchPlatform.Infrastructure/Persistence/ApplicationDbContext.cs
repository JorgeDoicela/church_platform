using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Assistant;
using ChurchPlatform.Domain.Broadcasting;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Communications;
using ChurchPlatform.Domain.Donations;
using ChurchPlatform.Domain.Events;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Domain.Ministries;
using ChurchPlatform.Domain.Pastoral;
using ChurchPlatform.Domain.Schedules;
using ChurchPlatform.Domain.Sermons;
using Microsoft.EntityFrameworkCore;

namespace ChurchPlatform.Infrastructure.Persistence;

public sealed class ApplicationDbContext(
    DbContextOptions<ApplicationDbContext> options,
    ICurrentUserService currentUserService,
    IDateTimeProvider dateTimeProvider) : DbContext(options), IUnitOfWork
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Ministry> Ministries => Set<Ministry>();
    public DbSet<Role> Roles => Set<Role>();
    public DbSet<Permission> Permissions => Set<Permission>();
    public DbSet<RolePermission> RolePermissions => Set<RolePermission>();
    public DbSet<UserMinistryRole> UserMinistryRoles => Set<UserMinistryRole>();
    public DbSet<UserPasskey> UserPasskeys => Set<UserPasskey>();
    public DbSet<PasswordResetToken> PasswordResetTokens => Set<PasswordResetToken>();

    public DbSet<MediaProject> MediaProjects => Set<MediaProject>();
    public DbSet<CoordinationTask> CoordinationTasks => Set<CoordinationTask>();
    public DbSet<FeaturedQuote> FeaturedQuotes => Set<FeaturedQuote>();

    public DbSet<LiveBroadcast> LiveBroadcasts => Set<LiveBroadcast>();
    public DbSet<LiveChannel> LiveChannels => Set<LiveChannel>();
    public DbSet<BroadcastPlatformLink> BroadcastPlatformLinks => Set<BroadcastPlatformLink>();
    public DbSet<BroadcastMetricSnapshot> BroadcastMetricSnapshots => Set<BroadcastMetricSnapshot>();
    public DbSet<BroadcastEngagementEvent> BroadcastEngagementEvents => Set<BroadcastEngagementEvent>();
    public DbSet<BroadcastPrayerRequest> BroadcastPrayerRequests => Set<BroadcastPrayerRequest>();

    public DbSet<SermonSeries> SermonSeries => Set<SermonSeries>();
    public DbSet<Sermon> Sermons => Set<Sermon>();

    public DbSet<ServiceSchedule> ServiceSchedules => Set<ServiceSchedule>();

    public DbSet<ChurchEvent> ChurchEvents => Set<ChurchEvent>();
    public DbSet<ChurchMinistry> ChurchMinistries => Set<ChurchMinistry>();

    public DbSet<CareGuide> CareGuides => Set<CareGuide>();
    public DbSet<CareRequest> CareRequests => Set<CareRequest>();
    public DbSet<ScriptureTopic> ScriptureTopics => Set<ScriptureTopic>();
    public DbSet<ScriptureCard> ScriptureCards => Set<ScriptureCard>();
    public DbSet<CareVideo> CareVideos => Set<CareVideo>();

    public DbSet<DonationChannel> DonationChannels => Set<DonationChannel>();
    public DbSet<DonationFund> DonationFunds => Set<DonationFund>();
    public DbSet<DonationFaq> DonationFaqs => Set<DonationFaq>();

    public DbSet<AssistantConversation> AssistantConversations => Set<AssistantConversation>();
    public DbSet<AssistantMessage> AssistantMessages => Set<AssistantMessage>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        base.OnModelCreating(modelBuilder);
        modelBuilder.ApplyConfigurationsFromAssembly(typeof(ApplicationDbContext).Assembly);

        foreach (var entityType in modelBuilder.Model.GetEntityTypes())
        {
            if (typeof(BaseEntity).IsAssignableFrom(entityType.ClrType))
            {
                modelBuilder.Entity(entityType.ClrType)
                    .Property(nameof(BaseEntity.Id))
                    .ValueGeneratedNever();
            }
        }
    }

    public override Task<int> SaveChangesAsync(CancellationToken cancellationToken = default)
    {
        var now = dateTimeProvider.UtcNow;
        var userId = currentUserService.UserId;

        foreach (var entry in ChangeTracker.Entries<AuditableEntity>())
        {
            if (entry.State == EntityState.Added)
            {
                entry.Entity.SetCreatedAudit(now, userId);
            }
            else if (entry.State == EntityState.Modified)
            {
                entry.Entity.SetUpdatedAudit(now, userId);
            }
        }

        return base.SaveChangesAsync(cancellationToken);
    }

    public async Task ExecuteInTransactionAsync(Func<CancellationToken, Task> operation, CancellationToken cancellationToken = default)
    {
        if (Database.CurrentTransaction is not null)
        {
            await operation(cancellationToken);
            return;
        }

        var strategy = Database.CreateExecutionStrategy();
        await strategy.ExecuteAsync(async () =>
        {
            await using var transaction = await Database.BeginTransactionAsync(cancellationToken);
            await operation(cancellationToken);
            await transaction.CommitAsync(cancellationToken);
        });
    }
}
