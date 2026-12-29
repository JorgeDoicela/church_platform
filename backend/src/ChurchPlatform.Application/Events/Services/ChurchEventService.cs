using System.Globalization;
using System.Text;
using System.Text.RegularExpressions;
using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Application.Events.DTOs;
using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Events;

namespace ChurchPlatform.Application.Events.Services;

public interface IChurchEventService
{
    Task<Result<IReadOnlyList<ChurchEventDto>>> ListByMinistryAsync(
        Guid ministryId,
        EventStatus? status,
        bool? upcomingOnly,
        string? search,
        CancellationToken cancellationToken = default);

    Task<Result<ChurchEventDto>> GetByIdAsync(
        Guid ministryId,
        Guid eventId,
        CancellationToken cancellationToken = default);

    Task<Result<ChurchEventDto>> CreateAsync(
        Guid ministryId,
        CreateChurchEventRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<ChurchEventDto>> UpdateAsync(
        Guid ministryId,
        Guid eventId,
        UpdateChurchEventRequest request,
        CancellationToken cancellationToken = default);

    Task<Result<ChurchEventDto>> SetStatusAsync(
        Guid ministryId,
        Guid eventId,
        EventStatus status,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<ChurchEventDto>>> ReorderAsync(
        Guid ministryId,
        ReorderChurchEventsRequest request,
        CancellationToken cancellationToken = default);

    Task<Result> DeleteAsync(
        Guid ministryId,
        Guid eventId,
        CancellationToken cancellationToken = default);

    Task<Result<UploadedEventImageDto>> UploadCoverImageAsync(
        Guid ministryId,
        Stream sourceStream,
        string originalFileName,
        string? preferredSlug,
        CancellationToken cancellationToken = default);

    Task<Result<IReadOnlyList<PublicChurchEventDto>>> ListPublicUpcomingAsync(
        int limit = 6,
        CancellationToken cancellationToken = default);
}

public sealed partial class ChurchEventService(
    IChurchEventRepository eventRepository,
    IMinistryRepository ministryRepository,
    IPublicImageStorageService imageStorageService,
    IDateTimeProvider dateTimeProvider,
    IUnitOfWork unitOfWork) : IChurchEventService
{
    private static readonly string[] SupportedTimeFormats = ["HH:mm", "H:mm", "HH:mm:ss"];
    private const int EcuadorUtcOffsetHours = -5;

    public async Task<Result<IReadOnlyList<ChurchEventDto>>> ListByMinistryAsync(
        Guid ministryId,
        EventStatus? status,
        bool? upcomingOnly,
        string? search,
        CancellationToken cancellationToken = default)
    {
        var todayLocal = GetTodayEcuador();
        var items = await eventRepository.ListByMinistryAsync(
            ministryId,
            status,
            upcomingOnly,
            todayLocal,
            search,
            cancellationToken);

        return Result.Success<IReadOnlyList<ChurchEventDto>>(items.Select(MapToDto).ToList());
    }

    public async Task<Result<ChurchEventDto>> GetByIdAsync(
        Guid ministryId,
        Guid eventId,
        CancellationToken cancellationToken = default)
    {
        var item = await eventRepository.GetByIdAsync(eventId, cancellationToken);
        if (item is null || item.MinistryId != ministryId)
        {
            return Error.NotFound("Events.NotFound", "No se encontró la actividad solicitada.");
        }

        return MapToDto(item);
    }

    public async Task<Result<ChurchEventDto>> CreateAsync(
        Guid ministryId,
        CreateChurchEventRequest request,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByIdAsync(ministryId, cancellationToken);
        if (ministry is null)
        {
            return Error.NotFound("Ministry.NotFound", "El ministerio especificado no existe.");
        }

        if (!TryParseDate(request.EventDate, out var eventDate))
        {
            return Error.Validation("Events.InvalidDate", "La fecha debe tener el formato YYYY-MM-DD.");
        }

        if (!TryParseTime(request.StartTime, out var startTime))
        {
            return Error.Validation("Events.InvalidStartTime", "La hora de inicio debe tener el formato HH:mm.");
        }

        TimeOnly? endTime = null;
        if (!string.IsNullOrWhiteSpace(request.EndTime))
        {
            if (!TryParseTime(request.EndTime, out var parsedEnd))
            {
                return Error.Validation("Events.InvalidEndTime", "La hora de finalización debe tener el formato HH:mm.");
            }

            endTime = parsedEnd;
        }

        var slug = await GenerateUniqueSlugAsync(request.Title, excludeId: null, cancellationToken);
        var displayOrder = request.DisplayOrder ?? (await eventRepository.GetMaxDisplayOrderAsync(ministryId, cancellationToken) + 1);

        var churchEvent = ChurchEvent.Create(
            ministryId: ministryId,
            title: request.Title,
            slug: slug,
            description: request.Description,
            eventDate: eventDate,
            startTime: startTime,
            endTime: endTime,
            location: request.Location,
            imageUrl: request.ImageUrl,
            imageAlt: request.ImageAlt,
            imagePosition: request.ImagePosition,
            status: request.Status,
            isFeatured: request.IsFeatured,
            displayOrder: displayOrder);

        await eventRepository.AddAsync(churchEvent, cancellationToken);
        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(churchEvent);
    }

    public async Task<Result<ChurchEventDto>> UpdateAsync(
        Guid ministryId,
        Guid eventId,
        UpdateChurchEventRequest request,
        CancellationToken cancellationToken = default)
    {
        var churchEvent = await eventRepository.GetByIdAsync(eventId, cancellationToken);
        if (churchEvent is null || churchEvent.MinistryId != ministryId)
        {
            return Error.NotFound("Events.NotFound", "No se encontró la actividad solicitada.");
        }

        if (!TryParseDate(request.EventDate, out var eventDate))
        {
            return Error.Validation("Events.InvalidDate", "La fecha debe tener el formato YYYY-MM-DD.");
        }

        if (!TryParseTime(request.StartTime, out var startTime))
        {
            return Error.Validation("Events.InvalidStartTime", "La hora de inicio debe tener el formato HH:mm.");
        }

        TimeOnly? endTime = null;
        if (!string.IsNullOrWhiteSpace(request.EndTime))
        {
            if (!TryParseTime(request.EndTime, out var parsedEnd))
            {
                return Error.Validation("Events.InvalidEndTime", "La hora de finalización debe tener el formato HH:mm.");
            }

            endTime = parsedEnd;
        }

        var cleanTitle = (request.Title ?? string.Empty).Trim();
        var slug = string.Equals(churchEvent.Title, cleanTitle, StringComparison.OrdinalIgnoreCase)
            ? churchEvent.Slug
            : await GenerateUniqueSlugAsync(cleanTitle, excludeId: churchEvent.Id, cancellationToken);

        churchEvent.Update(
            title: cleanTitle,
            slug: slug,
            description: request.Description,
            eventDate: eventDate,
            startTime: startTime,
            endTime: endTime,
            location: request.Location,
            imageUrl: request.ImageUrl,
            imageAlt: request.ImageAlt,
            imagePosition: request.ImagePosition,
            status: request.Status,
            isFeatured: request.IsFeatured,
            displayOrder: request.DisplayOrder);

        await unitOfWork.SaveChangesAsync(cancellationToken);

        return MapToDto(churchEvent);
    }

    public async Task<Result<ChurchEventDto>> SetStatusAsync(
        Guid ministryId,
        Guid eventId,
        EventStatus status,
        CancellationToken cancellationToken = default)
    {
        var churchEvent = await eventRepository.GetByIdAsync(eventId, cancellationToken);
        if (churchEvent is null || churchEvent.MinistryId != ministryId)
        {
            return Error.NotFound("Events.NotFound", "No se encontró la actividad solicitada.");
        }

        switch (status)
        {
            case EventStatus.Published:
                churchEvent.Publish();
                break;
            case EventStatus.Draft:
                churchEvent.Unpublish();
                break;
            case EventStatus.Cancelled:
                churchEvent.Cancel();
                break;
            default:
                return Error.Validation("Events.InvalidStatus", "El estado especificado no es válido.");
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);
        return MapToDto(churchEvent);
    }

    public async Task<Result<IReadOnlyList<ChurchEventDto>>> ReorderAsync(
        Guid ministryId,
        ReorderChurchEventsRequest request,
        CancellationToken cancellationToken = default)
    {
        if (request.OrderedIds is null || request.OrderedIds.Count == 0)
        {
            return Error.Validation("Events.EmptyOrder", "Debes especificar el orden de las actividades.");
        }

        var existing = await eventRepository.ListByMinistryAsync(
            ministryId,
            status: null,
            upcomingOnly: null,
            referenceDate: null,
            search: null,
            cancellationToken);

        var lookup = existing.ToDictionary(e => e.Id);
        var seen = new HashSet<Guid>();
        var order = 1;

        foreach (var id in request.OrderedIds)
        {
            if (seen.Add(id) && lookup.TryGetValue(id, out var item))
            {
                item.SetDisplayOrder(order++);
            }
        }

        foreach (var remaining in existing.Where(e => !seen.Contains(e.Id)))
        {
            remaining.SetDisplayOrder(order++);
        }

        await unitOfWork.SaveChangesAsync(cancellationToken);

        var refreshed = existing
            .OrderBy(e => e.DisplayOrder)
            .ThenBy(e => e.EventDate)
            .ThenBy(e => e.StartTime)
            .Select(MapToDto)
            .ToList();

        return Result.Success<IReadOnlyList<ChurchEventDto>>(refreshed);
    }

    public async Task<Result> DeleteAsync(
        Guid ministryId,
        Guid eventId,
        CancellationToken cancellationToken = default)
    {
        var churchEvent = await eventRepository.GetByIdAsync(eventId, cancellationToken);
        if (churchEvent is null || churchEvent.MinistryId != ministryId)
        {
            return Result.Failure(Error.NotFound("Events.NotFound", "No se encontró la actividad solicitada."));
        }

        eventRepository.Remove(churchEvent);
        await unitOfWork.SaveChangesAsync(cancellationToken);
        return Result.Success();
    }

    public async Task<Result<UploadedEventImageDto>> UploadCoverImageAsync(
        Guid ministryId,
        Stream sourceStream,
        string originalFileName,
        string? preferredSlug,
        CancellationToken cancellationToken = default)
    {
        var ministry = await ministryRepository.GetByIdAsync(ministryId, cancellationToken);
        if (ministry is null)
        {
            return Error.NotFound("Ministry.NotFound", "El ministerio especificado no existe.");
        }

        var stored = await imageStorageService.SaveAsWebpAsync(
            sourceStream,
            originalFileName,
            category: "events",
            preferredSlug: preferredSlug,
            cancellationToken: cancellationToken);

        if (stored.IsFailure)
        {
            return stored.Error;
        }

        var value = stored.Value;
        return new UploadedEventImageDto(
            value.RelativeUrl,
            value.FileName,
            value.SizeBytes,
            value.ContentType);
    }

    public async Task<Result<IReadOnlyList<PublicChurchEventDto>>> ListPublicUpcomingAsync(
        int limit = 6,
        CancellationToken cancellationToken = default)
    {
        var todayLocal = GetTodayEcuador();
        var items = await eventRepository.ListUpcomingPublicAsync(todayLocal, limit, cancellationToken);
        return Result.Success<IReadOnlyList<PublicChurchEventDto>>(
            items.Select(MapToPublicDto).ToList());
    }

    private DateOnly GetTodayEcuador() =>
        DateOnly.FromDateTime(dateTimeProvider.UtcNow.AddHours(EcuadorUtcOffsetHours).DateTime);

    private async Task<string> GenerateUniqueSlugAsync(
        string? title,
        Guid? excludeId,
        CancellationToken cancellationToken)
    {
        var baseSlug = Slugify(title);
        var candidate = baseSlug;
        var suffix = 2;

        while (await eventRepository.SlugExistsAsync(candidate, excludeId, cancellationToken))
        {
            var suffixText = $"-{suffix++}";
            var maxBaseLen = ChurchEvent.MaxSlugLength - suffixText.Length;
            var trimmedBase = baseSlug.Length > maxBaseLen ? baseSlug[..maxBaseLen].TrimEnd('-') : baseSlug;
            candidate = $"{trimmedBase}{suffixText}";
        }

        return candidate;
    }

    private static string Slugify(string? input)
    {
        if (string.IsNullOrWhiteSpace(input))
        {
            return "actividad";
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
            return "actividad";
        }

        return collapsed.Length > 140 ? collapsed[..140].TrimEnd('-') : collapsed;
    }

    private static bool TryParseDate(string? value, out DateOnly date)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            date = default;
            return false;
        }

        return DateOnly.TryParseExact(
            value.Trim(),
            "yyyy-MM-dd",
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out date);
    }

    private static bool TryParseTime(string? value, out TimeOnly time)
    {
        if (string.IsNullOrWhiteSpace(value))
        {
            time = default;
            return false;
        }

        return TimeOnly.TryParseExact(
            value.Trim(),
            SupportedTimeFormats,
            CultureInfo.InvariantCulture,
            DateTimeStyles.None,
            out time);
    }

    private static ChurchEventDto MapToDto(ChurchEvent e) => new(
        e.Id,
        e.MinistryId,
        e.Title,
        e.Slug,
        e.Description,
        e.EventDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
        e.StartTime.ToString("HH:mm", CultureInfo.InvariantCulture),
        e.EndTime?.ToString("HH:mm", CultureInfo.InvariantCulture),
        e.Location,
        e.ImageUrl,
        e.ImageAlt,
        e.ImagePosition,
        e.Status,
        e.IsFeatured,
        e.DisplayOrder,
        e.CreatedAtUtc,
        e.UpdatedAtUtc);

    private static PublicChurchEventDto MapToPublicDto(ChurchEvent e) => new(
        e.Id,
        e.Title,
        e.Slug,
        e.Description,
        e.EventDate.ToString("yyyy-MM-dd", CultureInfo.InvariantCulture),
        e.StartTime.ToString("HH:mm", CultureInfo.InvariantCulture),
        e.EndTime?.ToString("HH:mm", CultureInfo.InvariantCulture),
        e.Location,
        e.ImageUrl,
        e.ImageAlt,
        e.ImagePosition,
        e.IsFeatured,
        e.DisplayOrder);

    [GeneratedRegex(@"[\s_]+", RegexOptions.Compiled)]
    private static partial Regex SeparatorRegex();

    [GeneratedRegex(@"[^a-z0-9-]", RegexOptions.Compiled)]
    private static partial Regex InvalidSlugCharsRegex();

    [GeneratedRegex(@"-{2,}", RegexOptions.Compiled)]
    private static partial Regex MultiHyphenRegex();
}
