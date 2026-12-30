using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Ministries.DTOs;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Ministries;

namespace ChurchPlatform.Application.Ministries.Services;

public interface IChurchMinistryService
{
    Task<Result<IReadOnlyList<ChurchMinistryDto>>> ListByMinistryAsync(
        Guid ministryId,
        bool? isActive,
        string? search,
        CancellationToken cancellationToken = default);

    Task<Result<ChurchMinistryDto>> GetByIdAsync(
        Guid ministryId,
        Guid churchMinistryId,
        CancellationToken cancellationToken = default);

    Task<Result<ChurchMinistryDto>> CreateAsync(
        Guid ministryId,
        CreateChurchMinistryRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<ChurchMinistryDto>> UpdateAsync(
        Guid ministryId,
        Guid churchMinistryId,
        UpdateChurchMinistryRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<ChurchMinistryDto>> SetActiveAsync(
        Guid ministryId,
        Guid churchMinistryId,
        bool isActive,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<ChurchMinistryDto>>> ReorderAsync(
        Guid ministryId,
        ReorderChurchMinistriesRequest request,
        CancellationToken cancellationToken = default);

    Task<Result> DeleteAsync(
        Guid ministryId,
        Guid churchMinistryId,
        CancellationToken cancellationToken = default);

    Task<Result<UploadedMinistryImageDto>> UploadCoverImageAsync(
        Guid ministryId,
        Stream sourceStream,
        string originalFileName,
        string? preferredSlug,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<PublicChurchMinistryDto>>> ListPublicActiveAsync(
        CancellationToken cancellationToken = default);
}

public sealed partial class ChurchMinistryService(
    IChurchMinistryRepository churchMinistryRepository,
    IMinistryRepository ministryRepository,
    IPublicImageStorageService imageStorageService,
    IUnitOfWork unitOfWork) : IChurchMinistryService
{
    public async Task<Result<IReadOnlyList<ChurchMinistryDto>>> ListByMinistryAsync(
        Guid ministryId,
        bool? isActive,
        string? search,
        CancellationToken cancellationToken = default)
    {
        var items = await churchMinistryRepository.ListByMinistryAsync(
            ministryId,
            isActive,
            search,
            cancellationToken);

        return Result.Success<IReadOnlyList<ChurchMinistryDto>>(items.Select(MapToDto).ToList());
    }

    public async Task<Result<ChurchMinistryDto>> GetByIdAsync(
        Guid ministryId,
        Guid churchMinistryId,
        CancellationToken cancellationToken = default)
    {
        var item = await churchMinistryRepository.GetByIdAsync(churchMinistryId, cancellationToken);
        if (item is null || item.MinistryId != ministryId)
        {
            return Error.NotFound("Ministries.NotFound", "No se encontró el ministerio o espacio solicitado.");
        }

        return MapToDto(item);
    }

    public async Task<Result<ChurchMinistryDto>> CreateAsync(
        Guid ministryId,
        CreateChurchMinistryRequest request,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByIdAsync(ministryId, cancellationToken);
        if (ministry is null)
        {
            return Error.NotFound("Ministry.NotFound", "El ministerio propietario especificado no existe.");
        }

        var slug = await GenerateUniqueSlugAsync(request.Name, excludeId: null, cancellationToken);
        var displayOrder = request.DisplayOrder ?? (await churchMinistryRepository.GetMaxDisplayOrderAsync(ministryId, cancellationToken) + 1);

        var entity = ChurchMinistry.Create(
            ministryId: ministryId,
            name: request.Name,
            slug: slug,
            scheduleHint: request.ScheduleHint,
            description: request.Description,
            imageUrl: request.ImageUrl,
            imageAlt: request.ImageAlt,
            imagePosition: request.ImagePosition,
            isActive: request.IsActive,
            displayOrder: displayOrder,
            galleryImages: MapGalleryFromRequest(request.GalleryImages));

        await churchMinistryRepository.AddAsync(entity, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(entity);
    }

    public async Task<Result<ChurchMinistryDto>> UpdateAsync(
        Guid ministryId,
        Guid churchMinistryId,
        UpdateChurchMinistryRequest request,
        CancellationToken cancellationToken = default)
    {
        var entity = await churchMinistryRepository.GetByIdAsync(churchMinistryId, cancellationToken);
        if (entity is null || entity.MinistryId != ministryId)
        {
            return Error.NotFound("Ministries.NotFound", "No se encontró el ministerio o espacio solicitado.");
        }

        var cleanName = (request.Name ?? string.Empty).Trim();
        var slug = string.Equals(entity.Name, cleanName, StringComparison.OrdinalIgnoreCase)
            ? entity.Slug
            : await GenerateUniqueSlugAsync(cleanName, excludeId: entity.Id, cancellationToken);

        entity.Update(
            name: cleanName,
            slug: slug,
            scheduleHint: request.ScheduleHint,
            description: request.Description,
            imageUrl: request.ImageUrl,
            imageAlt: request.ImageAlt,
            imagePosition: request.ImagePosition,
            isActive: request.IsActive,
            displayOrder: request.DisplayOrder,
            galleryImages: MapGalleryFromRequest(request.GalleryImages));

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(entity);
    }

    public async Task<Result<ChurchMinistryDto>> SetActiveAsync(
        Guid ministryId,
        Guid churchMinistryId,
        bool isActive,
        CancellationToken cancellationToken = default)
    {
        var entity = await churchMinistryRepository.GetByIdAsync(churchMinistryId, cancellationToken);
        if (entity is null || entity.MinistryId != ministryId)
        {
            return Error.NotFound("Ministries.NotFound", "No se encontró el ministerio o espacio solicitado.");
        }

        if (isActive)
        {
            entity.Activate();
        }
        else
        {
            entity.Deactivate();
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return MapToDto(entity);
    }

    public async Task<Result<IReadOnlyList<ChurchMinistryDto>>> ReorderAsync(
        Guid ministryId,
        ReorderChurchMinistriesRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request.OrderedIds is null || request.OrderedIds.Count == 0)
        {
            return Error.Validation("Ministries.EmptyOrder", "Debes especificar el orden de los ministerios.");
        }

        var existing = await churchMinistryRepository.ListByMinistryAsync(
            ministryId,
            isActive: null,
            search: null,
            cancellationToken);

        var lookup = existing.ToDictionary(m => m.Id);
        var seen = new HashSet<Guid>();
        var order = 1;

        foreach (var id in request.OrderedIds)
        {
            if (seen.Add(id) && lookup.TryGetValue(id, out var item))
            {
                item.SetDisplayOrder(order++);
            }
        }

        foreach (var remaining in existing.Where(m => !seen.Contains(m.Id)))
        {
            remaining.SetDisplayOrder(order++);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        var refreshed = existing
            .OrderBy(m => m.DisplayOrder)
            .ThenBy(m => m.Name)
            .Select(MapToDto)
            .ToList();

        return Result.Success<IReadOnlyList<ChurchMinistryDto>>(refreshed);
    }

    public async Task<Result> DeleteAsync(
        Guid ministryId,
        Guid churchMinistryId,
        CancellationToken cancellationToken = default)
    {
        var entity = await churchMinistryRepository.GetByIdAsync(churchMinistryId, cancellationToken);
        if (entity is null || entity.MinistryId != ministryId)
        {
            return Result.Failure(Error.NotFound("Ministries.NotFound", "No se encontró el ministerio o espacio solicitado."));
        }

        churchMinistryRepository.Remove(entity);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<UploadedMinistryImageDto>> UploadCoverImageAsync(
        Guid ministryId,
        Stream sourceStream,
        string originalFileName,
        string? preferredSlug,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByIdAsync(ministryId, cancellationToken);
        if (ministry is null)
        {
            return Error.NotFound("Ministry.NotFound", "El ministerio propietario especificado no existe.");
        }

        var stored = await imageStorageService.SaveAsWebpAsync(
            sourceStream,
            originalFileName,
            category: "ministries",
            preferredSlug: preferredSlug,
            cancellationToken: cancellationToken);

        if (stored.IsFailure)
        {
            return stored.Error;
        }

        var value = stored.Value;
        return new UploadedMinistryImageDto(
            value.RelativeUrl,
            value.FileName,
            value.SizeBytes,
            value.ContentType);
    }

    public async Task<Result<IReadOnlyList<PublicChurchMinistryDto>>> ListPublicActiveAsync(
        CancellationToken cancellationToken = default)
    {
        var items = await churchMinistryRepository.ListPublicActiveAsync(cancellationToken);
        return Result.Success<IReadOnlyList<PublicChurchMinistryDto>>(
            items.Select(MapToPublicDto).ToList());
    }

    private async Task<string> GenerateUniqueSlugAsync(
        string? name,
        Guid? excludeId,
        CancellationToken cancellationToken)
    {
        var baseSlug = Slugify(name);
        var candidate = baseSlug;
        var suffix = 2;

        while (await churchMinistryRepository.SlugExistsAsync(candidate, excludeId, cancellationToken))
        {
            var suffixText = $"-{suffix++}";
            var maxBaseLen = ChurchMinistry.MaxSlugLength - suffixText.Length;
            var trimmedBase = baseSlug.Length > maxBaseLen ? baseSlug[..maxBaseLen].TrimEnd('-') : baseSlug;
            candidate = $"{trimmedBase}{suffixText}";
        }

        return candidate;
    }

    private static string Slugify(string? input)
    {
        if (string.IsNullOrWhiteSpace(input))
        {
            return "ministerio";
        }

        var normalized = input.Trim().Normalize(NormalizationForm.FormD);
        var builder = new StringBuilder(normalized.Length);

        foreach (var ch in normalized)
        {
            if (CharUnicodeInfo.GetUnicodeCategory(ch) != UnicodeCategory.NonSpacingMark)
            {
                builder.Append(char.ToLowerInvariant(ch));
            }
        }

        var ascii = builder.ToString().Normalize(NormalizationForm.FormC);
        var hyphenated = SeparatorRegex().Replace(ascii, "-");
        var cleaned = InvalidSlugCharsRegex().Replace(hyphenated, string.Empty);
        var collapsed = MultiHyphenRegex().Replace(cleaned, "-").Trim('-');

        if (string.IsNullOrWhiteSpace(collapsed))
        {
            return "ministerio";
        }

        return collapsed.Length > 120 ? collapsed[..120].TrimEnd('-') : collapsed;
    }

    private static IReadOnlyList<MinistryGalleryImage>? MapGalleryFromRequest(
        IReadOnlyList<MinistryGalleryImageDto>? gallery)
    {
        if (gallery is null || gallery.Count == 0)
        {
            return null;
        }

        return gallery
            .Select(img => new MinistryGalleryImage(
                img.ImageUrl ?? string.Empty,
                img.ImageAlt ?? string.Empty,
                img.ImagePosition ?? string.Empty))
            .ToList();
    }

    private static IReadOnlyList<MinistryGalleryImageDto> MapGalleryToDto(ChurchMinistry m) =>
        m.GetGalleryImages()
            .Select(img => new MinistryGalleryImageDto(img.ImageUrl, img.ImageAlt, img.ImagePosition))
            .ToList();

    private static ChurchMinistryDto MapToDto(ChurchMinistry m) => new(
        m.Id,
        m.MinistryId,
        m.Name,
        m.Slug,
        m.ScheduleHint,
        m.Description,
        m.ImageUrl,
        m.ImageAlt,
        m.ImagePosition,
        MapGalleryToDto(m),
        m.IsActive,
        m.DisplayOrder,
        m.CreatedAtUtc,
        m.UpdatedAtUtc);

    private static PublicChurchMinistryDto MapToPublicDto(ChurchMinistry m) => new(
        m.Id,
        m.Name,
        m.Slug,
        m.ScheduleHint,
        m.Description,
        m.ImageUrl,
        m.ImageAlt,
        m.ImagePosition,
        MapGalleryToDto(m),
        m.DisplayOrder);

    [GeneratedRegex(@"[\s_]+", RegexOptions.Compiled)]
    private static partial Regex SeparatorRegex();

    [GeneratedRegex(@"[^a-z0-9-]", RegexOptions.Compiled)]
    private static partial Regex InvalidSlugCharsRegex();

    [GeneratedRegex(@"-{2,}", RegexOptions.Compiled)]
    private static partial Regex MultiHyphenRegex();
}
