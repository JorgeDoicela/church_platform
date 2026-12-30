using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Ministries;
using Microsoft.EntityFrameworkCore;

namespace ChurchPlatform.Infrastructure.Persistence.Repositories;

public sealed class ChurchMinistryRepository(ApplicationDbContext dbContext) : IChurchMinistryRepository
{
    public Task<ChurchMinistry?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default) =>
        dbContext.ChurchMinistries.FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<bool> SlugExistsAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default)
    {
        var query = dbContext.ChurchMinistries.AsNoTracking().Where(x => x.Slug == slug);
        if (excludeId.HasValue)
        {
            query = query.Where(x => x.Id != excludeId.Value);
        }

        return query.AnyAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<ChurchMinistry>> ListByMinistryAsync(
        Guid ministryId,
        bool? isActive,
        string? search,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.ChurchMinistries
            .Where(x => x.MinistryId == ministryId);

        if (isActive.HasValue)
        {
            query = query.Where(x => x.IsActive == isActive.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var term = $"%{search.Trim()}%";
            query = query.Where(x =>
                EF.Functions.ILike(x.Name, term)
                || EF.Functions.ILike(x.ScheduleHint, term)
                || EF.Functions.ILike(x.Description, term));
        }

        return await query
            .OrderBy(x => x.DisplayOrder)
            .ThenBy(x => x.Name)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<ChurchMinistry>> ListPublicActiveAsync(CancellationToken cancellationToken = default) =>
        await dbContext.ChurchMinistries
            .AsNoTracking()
            .Where(x => x.IsActive)
            .OrderBy(x => x.DisplayOrder)
            .ThenBy(x => x.Name)
            .ToListAsync(cancellationToken);

    public async Task<int> GetMaxDisplayOrderAsync(Guid ministryId, CancellationToken cancellationToken = default) =>
        await dbContext.ChurchMinistries
            .AsNoTracking()
            .Where(x => x.MinistryId == ministryId)
            .Select(x => (int?)x.DisplayOrder)
            .MaxAsync(cancellationToken) ?? 0;

    public async Task AddAsync(ChurchMinistry churchMinistry, CancellationToken cancellationToken = default) =>
        await dbContext.ChurchMinistries.AddAsync(churchMinistry, cancellationToken);

    public void Remove(ChurchMinistry churchMinistry) =>
        dbContext.ChurchMinistries.Remove(churchMinistry);
}
