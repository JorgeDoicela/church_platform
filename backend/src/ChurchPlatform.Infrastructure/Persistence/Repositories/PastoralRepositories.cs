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

public sealed class ScriptureTopicRepository(ApplicationDbContext dbContext) : IScriptureTopicRepository
{
    public async Task<IReadOnlyList<ScriptureTopic>> ListActivePublicWithCardsAsync(CancellationToken cancellationToken = default)
    {
        return await dbContext.ScriptureTopics
            .AsNoTracking()
            .Include(t => t.Cards.Where(c => c.IsActive).OrderBy(c => c.DisplayOrder).ThenBy(c => c.Reference))
            .Where(t => t.IsActive)
            .OrderBy(t => t.DisplayOrder)
            .ThenBy(t => t.Label)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<ScriptureTopic>> ListAllAdminWithCardsAsync(CancellationToken cancellationToken = default)
    {
        return await dbContext.ScriptureTopics
            .AsNoTracking()
            .Include(t => t.Cards.OrderBy(c => c.DisplayOrder).ThenBy(c => c.Reference))
            .OrderBy(t => t.DisplayOrder)
            .ThenBy(t => t.Label)
            .ToListAsync(cancellationToken);
    }

    public Task<ScriptureTopic?> GetByIdWithCardsAsync(Guid topicId, CancellationToken cancellationToken = default)
    {
        return dbContext.ScriptureTopics
            .Include(t => t.Cards.OrderBy(c => c.DisplayOrder))
            .FirstOrDefaultAsync(t => t.Id == topicId, cancellationToken);
    }

    public Task<ScriptureCard?> GetCardByIdAsync(Guid cardId, CancellationToken cancellationToken = default)
    {
        return dbContext.ScriptureCards.FirstOrDefaultAsync(c => c.Id == cardId, cancellationToken);
    }

    public Task<bool> ExistsSlugAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default)
    {
        var query = dbContext.ScriptureTopics.AsNoTracking().Where(t => t.Slug == slug);
        if (excludeId.HasValue)
        {
            query = query.Where(t => t.Id != excludeId.Value);
        }

        return query.AnyAsync(cancellationToken);
    }

    public async Task<int> GetNextTopicDisplayOrderAsync(CancellationToken cancellationToken = default)
    {
        var max = await dbContext.ScriptureTopics
            .AsNoTracking()
            .Select(t => (int?)t.DisplayOrder)
            .MaxAsync(cancellationToken);
        return max.HasValue ? max.Value + 1 : 0;
    }

    public async Task<int> GetNextCardDisplayOrderAsync(Guid topicId, CancellationToken cancellationToken = default)
    {
        var max = await dbContext.ScriptureCards
            .AsNoTracking()
            .Where(c => c.TopicId == topicId)
            .Select(c => (int?)c.DisplayOrder)
            .MaxAsync(cancellationToken);
        return max.HasValue ? max.Value + 1 : 0;
    }

    public Task AddTopicAsync(ScriptureTopic topic, CancellationToken cancellationToken = default) =>
        dbContext.ScriptureTopics.AddAsync(topic, cancellationToken).AsTask();

    public Task AddCardAsync(ScriptureCard card, CancellationToken cancellationToken = default) =>
        dbContext.ScriptureCards.AddAsync(card, cancellationToken).AsTask();

    public void RemoveTopic(ScriptureTopic topic) => dbContext.ScriptureTopics.Remove(topic);

    public void RemoveCard(ScriptureCard card) => dbContext.ScriptureCards.Remove(card);
}

public sealed class CareVideoRepository(ApplicationDbContext dbContext) : ICareVideoRepository
{
    public async Task<IReadOnlyList<CareVideo>> ListActivePublicAsync(CancellationToken cancellationToken = default)
    {
        return await dbContext.CareVideos
            .AsNoTracking()
            .Where(v => v.IsActive)
            .OrderByDescending(v => v.IsFeatured)
            .ThenBy(v => v.DisplayOrder)
            .ThenByDescending(v => v.CreatedAtUtc)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<CareVideo>> ListActiveByGuideAsync(
        string guideSlug,
        CareGuideCategory category,
        CancellationToken cancellationToken = default)
    {
        return await dbContext.CareVideos
            .AsNoTracking()
            .Where(v => v.IsActive && (v.RelatedGuideSlug == guideSlug || v.Category == category))
            .OrderByDescending(v => v.RelatedGuideSlug == guideSlug)
            .ThenByDescending(v => v.IsFeatured)
            .ThenBy(v => v.DisplayOrder)
            .Take(6)
            .ToListAsync(cancellationToken);
    }

    public async Task<IReadOnlyList<CareVideo>> ListAllAdminAsync(
        CareGuideCategory? category = null,
        bool? isActive = null,
        string? search = null,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.CareVideos.AsNoTracking().AsQueryable();

        if (category.HasValue)
        {
            query = query.Where(v => v.Category == category.Value);
        }

        if (isActive.HasValue)
        {
            query = query.Where(v => v.IsActive == isActive.Value);
        }

        if (!string.IsNullOrWhiteSpace(search))
        {
            var pattern = $"%{search.Trim()}%";
            query = query.Where(v =>
                EF.Functions.ILike(v.Title, pattern)
                || (v.Description != null && EF.Functions.ILike(v.Description, pattern))
                || (v.SpeakerName != null && EF.Functions.ILike(v.SpeakerName, pattern)));
        }

        return await query
            .OrderBy(v => v.DisplayOrder)
            .ThenByDescending(v => v.CreatedAtUtc)
            .ToListAsync(cancellationToken);
    }

    public Task<CareVideo?> GetByIdAsync(Guid videoId, CancellationToken cancellationToken = default) =>
        dbContext.CareVideos.FirstOrDefaultAsync(v => v.Id == videoId, cancellationToken);

    public async Task<int> GetNextDisplayOrderAsync(CancellationToken cancellationToken = default)
    {
        var max = await dbContext.CareVideos
            .AsNoTracking()
            .Select(v => (int?)v.DisplayOrder)
            .MaxAsync(cancellationToken);
        return max.HasValue ? max.Value + 1 : 0;
    }

    public Task AddAsync(CareVideo video, CancellationToken cancellationToken = default) =>
        dbContext.CareVideos.AddAsync(video, cancellationToken).AsTask();

    public void Remove(CareVideo video) => dbContext.CareVideos.Remove(video);
}
