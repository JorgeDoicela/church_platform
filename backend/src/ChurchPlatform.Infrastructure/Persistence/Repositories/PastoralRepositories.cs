using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Pastoral;
using Microsoft.EntityFrameworkCore;

namespace ChurchPlatform.Infrastructure.Persistence.Repositories;

public sealed class CareGuideRepository(ApplicationDbContext dbContext) : ICareGuideRepository
{
    public async Task<IReadOnlyList<CareGuide>> ListPublishedPublicAsync(CancellationToken cancellationToken = default)
    {
        return await dbContext.CareGuides
            .AsNoTracking()
            .Where(g => g.Status == CareGuideStatus.Published)
            .OrderByDescending(g => g.IsFeatured)
            .ThenBy(g => g.DisplayOrder)
            .ThenBy(g => g.Title)
            .ToListAsync(cancellationToken);
    }

    public Task<CareGuide?> GetPublishedBySlugAsync(string slug, CancellationToken cancellationToken = default)
    {
        return dbContext.CareGuides
            .AsNoTracking()
            .FirstOrDefaultAsync(
                g => g.Slug == slug && g.Status == CareGuideStatus.Published,
                cancellationToken);
    }

    public async Task<IReadOnlyList<CareGuide>> ListByMinistryAsync(
        Guid ministryId,
        CareGuideCategory? category = null,
        CareGuideStatus? status = null,
        string? search = null,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.CareGuides
            .Where(g => g.MinistryId == ministryId);

        if (category.HasValue)
        {
            query = query.Where(g => g.Category == category.Value);
        }

        if (status.HasValue)
        {
            query = query.Where(g => g.Status == status.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{search.Trim()}%";
            query = query.Where(g =>
                EF.Functions.ILike(g.Title, pattern)
                || EF.Functions.ILike(g.Summary, pattern)
                || EF.Functions.ILike(g.Slug, pattern));
        }

        return await query
            .OrderBy(g => g.DisplayOrder)
            .ThenBy(g => g.Title)
            .ToListAsync(cancellationToken);
    }

    public Task<CareGuide?> GetByIdAsync(Guid guideId, CancellationToken cancellationToken = default)
    {
        return dbContext.CareGuides.FirstOrDefaultAsync(g => g.Id == guideId, cancellationToken);
    }

    public Task<bool> ExistsSlugAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default)
    {
        var query = dbContext.CareGuides.AsNoTracking().Where(g => g.Slug == slug);
        if (excludeId.HasValue)
        {
            query = query.Where(g => g.Id != excludeId.Value);
        }

        return query.AnyAsync(cancellationToken);
    }

    public async Task<int> GetNextDisplayOrderAsync(Guid ministryId, CancellationToken cancellationToken = default)
    {
        var max = await dbContext.CareGuides
            .AsNoTracking()
            .Where(g => g.MinistryId == ministryId)
            .Select(g => (int?)g.DisplayOrder)
            .MaxAsync(cancellationToken);

        return max.HasValue ? max.Value + 1 : 0;
    }

    public Task AddAsync(CareGuide guide, CancellationToken cancellationToken = default)
    {
        return dbContext.CareGuides.AddAsync(guide, cancellationToken).AsTask();
    }

    public void Remove(CareGuide guide)
    {
        dbContext.CareGuides.Remove(guide);
    }
}

public sealed class CareRequestRepository(ApplicationDbContext dbContext) : ICareRequestRepository
{
    public async Task<IReadOnlyList<CareRequest>> ListByMinistryAsync(
        Guid ministryId,
        CareRequestStatus? status = null,
        CareRequestType? requestType = null,
        CareRequestUrgency? urgency = null,
        string? search = null,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.CareRequests
            .AsNoTracking()
            .Where(r => r.MinistryId == ministryId);

        if (status.HasValue)
        {
            query = query.Where(r => r.Status == status.Value);
        }

        if (requestType.HasValue)
        {
            query = query.Where(r => r.RequestType == requestType.Value);
        }

        if (urgency.HasValue)
        {
            query = query.Where(r => r.UrgencyLevel == urgency.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{search.Trim()}%";
            query = query.Where(r =>
                EF.Functions.ILike(r.Message, pattern)
                || (r.RequesterName != null && EF.Functions.ILike(r.RequesterName, pattern))
                || (r.TopicSlug != null && EF.Functions.ILike(r.TopicSlug, pattern)));
        }

        return await query
            .OrderByDescending(r => r.UrgencyLevel)
            .ThenByDescending(r => r.CreatedAtUtc)
            .ToListAsync(cancellationToken);
    }

    public Task<CareRequest?> GetByIdAsync(Guid requestId, CancellationToken cancellationToken = default)
    {
        return dbContext.CareRequests.FirstOrDefaultAsync(r => r.Id == requestId, cancellationToken);
    }

    public Task AddAsync(CareRequest request, CancellationToken cancellationToken = default)
    {
        return dbContext.CareRequests.AddAsync(request, cancellationToken).AsTask();
    }

    public void Remove(CareRequest request)
    {
        dbContext.CareRequests.Remove(request);
    }
}
