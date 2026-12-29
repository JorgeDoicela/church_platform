using ChurchPlatform.Application.Broadcasting.DTOs;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Broadcasting;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Application.Broadcasting.Services;

public interface ILiveChannelService
{
    Task<Result<IReadOnlyList<LiveChannelDto>>> ListByMinistryAsync(Guid ministryId, CancellationToken cancellationToken = default);
    Task<Result<LiveChannelDto>> UpsertAsync(Guid ministryId, UpsertLiveChannelRequest request, CancellationToken cancellationToken = default);
    Task<Result> DeleteAsync(Guid ministryId, LivePlatform platform, CancellationToken cancellationToken = default);
    Task<Result<IReadOnlyList<PublicLiveChannelDto>>> ListPublicAsync(CancellationToken cancellationToken = default);
}

public sealed class LiveChannelService(
    ILiveChannelRepository channelRepository,
    IMinistryRepository ministryRepository,
    IUnitOfWork unitOfWork) : ILiveChannelService
{
    public async Task<Result<IReadOnlyList<LiveChannelDto>>> ListByMinistryAsync(
        Guid ministryId,
        CancellationToken cancellationToken = default)
    {
        var items = await channelRepository.ListByMinistryAsync(ministryId, cancellationToken);
        return Result.Success<IReadOnlyList<LiveChannelDto>>(items.Select(MapToAdminDto).ToArray());
    }

    public async Task<Result<LiveChannelDto>> UpsertAsync(
        Guid ministryId,
        UpsertLiveChannelRequest request,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByIdAsync(ministryId, cancellationToken);
        if (ministry is null)
        {
            return Error.NotFound("Ministry.NotFound", "El ministerio especificado no existe.");
        }

        var existing = await channelRepository.GetByPlatformAsync(ministryId, request.Platform, cancellationToken);
        if (existing is null)
        {
            var created = LiveChannel.Create(
                ministryId,
                request.Platform,
                request.Label ?? request.Platform.ToString(),
                request.ChannelUrl,
                request.IsActive,
                request.DisplayOrder);

            await channelRepository.AddAsync(created, cancellationToken);
            await unitOfWork.SaveChangesAsync(cancellationToken);
            return MapToAdminDto(created);
        }

        existing.Update(
            request.Label ?? request.Platform.ToString(),
            request.ChannelUrl,
            request.IsActive,
            request.DisplayOrder);

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return MapToAdminDto(existing);
    }

    public async Task<Result> DeleteAsync(
        Guid ministryId,
        LivePlatform platform,
        CancellationToken cancellationToken = default)
    {
        var existing = await channelRepository.GetByPlatformAsync(ministryId, platform, cancellationToken);
        if (existing is null)
        {
            return Result.Failure(Error.NotFound("LiveChannel.NotFound", "No se encontró el canal oficial especificado."));
        }

        channelRepository.Remove(existing);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<IReadOnlyList<PublicLiveChannelDto>>> ListPublicAsync(
        CancellationToken cancellationToken = default)
    {
        var items = await channelRepository.ListActivePublicAsync(cancellationToken);
        return Result.Success<IReadOnlyList<PublicLiveChannelDto>>(items.Select(MapToPublicDto).ToArray());
    }

    private static LiveChannelDto MapToAdminDto(LiveChannel c) => new(
        c.Id,
        c.MinistryId,
        c.Platform.ToString(),
        c.Label,
        c.ChannelUrl,
        c.IsActive,
        c.DisplayOrder,
        c.CreatedAtUtc,
        c.UpdatedAtUtc);

    private static PublicLiveChannelDto MapToPublicDto(LiveChannel c) => new(
        c.Id,
        c.Platform.ToString(),
        c.Label,
        c.ChannelUrl,
        c.DisplayOrder);
}
