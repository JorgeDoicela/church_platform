using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Donations;
using Microsoft.EntityFrameworkCore;

namespace ChurchPlatform.Infrastructure.Persistence.Repositories;

public sealed class DonationChannelRepository(ApplicationDbContext dbContext) : IDonationChannelRepository
{
    public async Task<IReadOnlyList<DonationChannel>> ListActivePublicAsync(CancellationToken cancellationToken = default)
        => await dbContext.DonationChannels
            .AsNoTracking()
            .Where(x => x.IsActive)
            .OrderByDescending(x => x.IsPrimary)
            .ThenBy(x => x.DisplayOrder)
            .ThenBy(x => x.CreatedAtUtc)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<DonationChannel>> ListByMinistryAsync(
        Guid ministryId,
        bool? isActive = null,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.DonationChannels
            .AsNoTracking()
            .Where(x => x.MinistryId == ministryId);

        if (isActive.HasValue)
        {
            query = query.Where(x => x.IsActive == isActive.Value);
        }

        return await query
            .OrderBy(x => x.DisplayOrder)
            .ThenBy(x => x.CreatedAtUtc)
            .ToListAsync(cancellationToken);
    }

    public Task<DonationChannel?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => dbContext.DonationChannels
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<DonationChannel?> GetByIdForUpdateAsync(Guid id, CancellationToken cancellationToken = default)
        => dbContext.DonationChannels
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public async Task<IReadOnlyList<DonationChannel>> GetByMinistryForUpdateAsync(
        Guid ministryId,
        CancellationToken cancellationToken = default)
        => await dbContext.DonationChannels
            .Where(x => x.MinistryId == ministryId)
            .OrderBy(x => x.DisplayOrder)
            .ToListAsync(cancellationToken);

    public async Task<int> GetNextDisplayOrderAsync(Guid ministryId, CancellationToken cancellationToken = default)
    {
        var max = await dbContext.DonationChannels
            .AsNoTracking()
            .Where(x => x.MinistryId == ministryId)
            .MaxAsync(x => (int?)x.DisplayOrder, cancellationToken);

        return max.HasValue ? max.Value + 1 : 0;
    }

    public Task AddAsync(DonationChannel channel, CancellationToken cancellationToken = default)
        => dbContext.DonationChannels.AddAsync(channel, cancellationToken).AsTask();

    public void Remove(DonationChannel channel) => dbContext.DonationChannels.Remove(channel);
}

public sealed class DonationFundRepository(ApplicationDbContext dbContext) : IDonationFundRepository
{
    public async Task<IReadOnlyList<DonationFund>> ListActivePublicAsync(CancellationToken cancellationToken = default)
        => await dbContext.DonationFunds
            .AsNoTracking()
            .Where(x => x.IsActive)
            .OrderBy(x => x.DisplayOrder)
            .ThenBy(x => x.Name)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<DonationFund>> ListByMinistryAsync(
        Guid ministryId,
        bool? isActive = null,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.DonationFunds
            .AsNoTracking()
            .Where(x => x.MinistryId == ministryId);

        if (isActive.HasValue)
        {
            query = query.Where(x => x.IsActive == isActive.Value);
        }

        return await query
            .OrderBy(x => x.DisplayOrder)
            .ThenBy(x => x.Name)
            .ToListAsync(cancellationToken);
    }

    public Task<DonationFund?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => dbContext.DonationFunds
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<DonationFund?> GetByIdForUpdateAsync(Guid id, CancellationToken cancellationToken = default)
        => dbContext.DonationFunds
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public async Task<IReadOnlyList<DonationFund>> GetByMinistryForUpdateAsync(
        Guid ministryId,
        CancellationToken cancellationToken = default)
        => await dbContext.DonationFunds
            .Where(x => x.MinistryId == ministryId)
            .OrderBy(x => x.DisplayOrder)
            .ToListAsync(cancellationToken);

    public Task<bool> SlugExistsAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default)
        => dbContext.DonationFunds
            .AsNoTracking()
            .AnyAsync(x => x.Slug == slug && (!excludeId.HasValue || x.Id != excludeId.Value), cancellationToken);

    public async Task<int> GetNextDisplayOrderAsync(Guid ministryId, CancellationToken cancellationToken = default)
    {
        var max = await dbContext.DonationFunds
            .AsNoTracking()
            .Where(x => x.MinistryId == ministryId)
            .MaxAsync(x => (int?)x.DisplayOrder, cancellationToken);

        return max.HasValue ? max.Value + 1 : 0;
    }

    public Task AddAsync(DonationFund fund, CancellationToken cancellationToken = default)
        => dbContext.DonationFunds.AddAsync(fund, cancellationToken).AsTask();

    public void Remove(DonationFund fund) => dbContext.DonationFunds.Remove(fund);
}

public sealed class DonationFaqRepository(ApplicationDbContext dbContext) : IDonationFaqRepository
{
    public async Task<IReadOnlyList<DonationFaq>> ListActivePublicAsync(CancellationToken cancellationToken = default)
        => await dbContext.DonationFaqs
            .AsNoTracking()
            .Where(x => x.IsActive)
            .OrderBy(x => x.DisplayOrder)
            .ThenBy(x => x.CreatedAtUtc)
            .ToListAsync(cancellationToken);

    public async Task<IReadOnlyList<DonationFaq>> ListByMinistryAsync(
        Guid ministryId,
        bool? isActive = null,
        CancellationToken cancellationToken = default)
    {
        var query = dbContext.DonationFaqs
            .AsNoTracking()
            .Where(x => x.MinistryId == ministryId);

        if (isActive.HasValue)
        {
            query = query.Where(x => x.IsActive == isActive.Value);
        }

        return await query
            .OrderBy(x => x.DisplayOrder)
            .ThenBy(x => x.CreatedAtUtc)
            .ToListAsync(cancellationToken);
    }

    public Task<DonationFaq?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default)
        => dbContext.DonationFaqs
            .AsNoTracking()
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public Task<DonationFaq?> GetByIdForUpdateAsync(Guid id, CancellationToken cancellationToken = default)
        => dbContext.DonationFaqs
            .FirstOrDefaultAsync(x => x.Id == id, cancellationToken);

    public async Task<IReadOnlyList<DonationFaq>> GetByMinistryForUpdateAsync(
        Guid ministryId,
        CancellationToken cancellationToken = default)
        => await dbContext.DonationFaqs
            .Where(x => x.MinistryId == ministryId)
            .OrderBy(x => x.DisplayOrder)
            .ToListAsync(cancellationToken);

    public async Task<int> GetNextDisplayOrderAsync(Guid ministryId, CancellationToken cancellationToken = default)
    {
        var max = await dbContext.DonationFaqs
            .AsNoTracking()
            .Where(x => x.MinistryId == ministryId)
            .MaxAsync(x => (int?)x.DisplayOrder, cancellationToken);

        return max.HasValue ? max.Value + 1 : 0;
    }

    public Task AddAsync(DonationFaq faq, CancellationToken cancellationToken = default)
        => dbContext.DonationFaqs.AddAsync(faq, cancellationToken).AsTask();

    public void Remove(DonationFaq faq) => dbContext.DonationFaqs.Remove(faq);
}
