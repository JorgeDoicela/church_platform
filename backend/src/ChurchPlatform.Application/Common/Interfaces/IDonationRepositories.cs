using ChurchPlatform.Domain.Donations;

namespace ChurchPlatform.Application.Common.Interfaces;

public interface IDonationChannelRepository
{
    Task<IReadOnlyList<DonationChannel>> ListActivePublicAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<DonationChannel>> ListByMinistryAsync(
        Guid ministryId,
        bool? isActive = null,
        CancellationToken cancellationToken = default);
    Task<DonationChannel?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<DonationChannel?> GetByIdForUpdateAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<DonationChannel>> GetByMinistryForUpdateAsync(Guid ministryId, CancellationToken cancellationToken = default);
    Task<int> GetNextDisplayOrderAsync(Guid ministryId, CancellationToken cancellationToken = default);
    Task AddAsync(DonationChannel channel, CancellationToken cancellationToken = default);
    void Remove(DonationChannel channel);
}

public interface IDonationFundRepository
{
    Task<IReadOnlyList<DonationFund>> ListActivePublicAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<DonationFund>> ListByMinistryAsync(
        Guid ministryId,
        bool? isActive = null,
        CancellationToken cancellationToken = default);
    Task<DonationFund?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<DonationFund?> GetByIdForUpdateAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<DonationFund>> GetByMinistryForUpdateAsync(Guid ministryId, CancellationToken cancellationToken = default);
    Task<bool> SlugExistsAsync(string slug, Guid? excludeId = null, CancellationToken cancellationToken = default);
    Task<int> GetNextDisplayOrderAsync(Guid ministryId, CancellationToken cancellationToken = default);
    Task AddAsync(DonationFund fund, CancellationToken cancellationToken = default);
    void Remove(DonationFund fund);
}

public interface IDonationFaqRepository
{
    Task<IReadOnlyList<DonationFaq>> ListActivePublicAsync(CancellationToken cancellationToken = default);
    Task<IReadOnlyList<DonationFaq>> ListByMinistryAsync(
        Guid ministryId,
        bool? isActive = null,
        CancellationToken cancellationToken = default);
    Task<DonationFaq?> GetByIdAsync(Guid id, CancellationToken cancellationToken = default);
    Task<DonationFaq?> GetByIdForUpdateAsync(Guid id, CancellationToken cancellationToken = default);
    Task<IReadOnlyList<DonationFaq>> GetByMinistryForUpdateAsync(Guid ministryId, CancellationToken cancellationToken = default);
    Task<int> GetNextDisplayOrderAsync(Guid ministryId, CancellationToken cancellationToken = default);
    Task AddAsync(DonationFaq faq, CancellationToken cancellationToken = default);
    void Remove(DonationFaq faq);
}
