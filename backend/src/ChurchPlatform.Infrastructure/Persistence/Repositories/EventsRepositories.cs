using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Events;
using Microsoft.EntityFrameworkCore;

namespace ChurchPlatform.Infrastructure.Persistence.Repositories;

public sealed class ChurchEventRepository(ApplicationDbContext dbContext) : IChurchEventRepository
{
    public Task<ChurchEvent?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        dbContext.ChurchEvents.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<bool> SlugExistsAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default)
    {
        var query = dbContext.ChurchEvents.AsNoTracking().Where(x => x.Slug == slug);
        if (excludeId.HasValue)
        {
            query = query.Where(x => x.Id != excludeId.Value);
        }

        return query.AnyAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<ChurchEvent>> ListByMinistryAsync(
        Guid ministryId,
        EventStatus? status,
        bool? upcomingOnly,
        DateOnly? referenceDate,
        string? search,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.ChurchEvents
            .Where(x => x.MinistryId == ministryId);

        if (status.HasValue)
        {
            query = query.Where(x => x.Status == status.Value);
        }

        if (upcomingOnly == true && referenceDate.HasValue)
        {
            query = query.Where(x => x.EventDate >= referenceDate.Value);
        }
        else if (upcomingOnly == false && referenceDate.HasValue)
        {
            query = query.Where(x => x.EventDate < referenceDate.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = $"%{search.Trim()}%";
            query = query.Where(x =>
                EF.Functions.ILike(x.Title, term)
                || EF.Functions.ILike(x.Description, term)
                || EF.Functions.ILike(x.Location, term));
        }

        return await query
            .OrderBy(x => x.DisplayOrder)
            .ThenBy(x => x.EventDate)
            .ThenBy(x => x.StartTime)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<ChurchEvent>> ListUpcomingPublicAsync(
        DateOnly fromDate,
        int limit,
        CancellationToken cancellationToken = default) =>
        await dbContext.ChurchEvents
            .AsNoTracking()
            .Where(x => x.Status == EventStatus.Published && x.EventDate >= fromDate)
            .OrderBy(x => x.DisplayOrder)
            .ThenBy(x => x.EventDate)
            .ThenBy(x => x.StartTime)
            .Take(Math.Clamp(limit, 1, 24))
            .ToListAsync(cancellationToken);

    public async Task<int> GetMaxDisplayOrderAsync(Guid ministryId, CancellationToken cancellationToken = default) =>
        await dbContext.ChurchEvents
            .AsNoTracking()
            .Where(x => x.MinistryId == ministryId)
            .Select(x => (int?)x.DisplayOrder)
            .MaxAsync(cancellationToken) ?? 0;

    public async Task AddAsync(ChurchEvent churchEvent, CancellationToken cancellationToken = default) =>
        await dbContext.ChurchEvents.AddAsync(churchEvent, cancellationToken);

    public void Remove(ChurchEvent churchEvent) =>
        dbContext.ChurchEvents.Remove(churchEvent);
}
