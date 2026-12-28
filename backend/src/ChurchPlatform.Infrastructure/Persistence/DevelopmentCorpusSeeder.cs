using ChurchPlatform.Domain.Broadcasting;
using ChurchPlatform.Domain.Schedules;
using ChurchPlatform.Domain.Sermons;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace ChurchPlatform.Infrastructure.Persistence;

public sealed class DevelopmentCorpusSeeder(
    ApplicationDbContext dbContext,
    ILogger<DevelopmentCorpusSeeder> logger)
{
    private const string SeriesTitle = "Navidad en Cristo";
    private const string SeriesSlug = "navidad-en-cristo";
    private const string SeriesDescription =
        "Serie especial de diciembre 2026 sobre la encarnación del Hijo de Dios, la salvación anunciada en Belén y la gratitud al Príncipe de Paz.";
    private const string SeriesScriptureRange = "Lucas 2 · Juan 1 · 1 Tesalonicenses 5";
    private const string SeriesCoverUrl = "/images/uploads/sermons/2026/12/la-navidad-es-de-todos-y-por-todos.webp";

    private const string LegacyPlaceholderYouTubeVideoId = "p4GRD8Kw09A";

    private static readonly string[] LegacyDemoSermonSlugs =
    [
        "la-luz-que-disipa-nuestras-tinieblas",
        "un-nuevo-pacto-y-una-mejor-relacion-con-dios",
        "cristo-nuestro-sumo-sacerdote-fiel",
        "gracia-redentora-en-la-cruz",
        "caminando-en-obediencia-y-amor-genuino",
        "la-certeza-de-la-fe-en-tiempos-de-prueba"
    ];

    private static readonly string[] LegacyDemoBroadcastSlugs =
    [
        "la-luz-que-disipa-nuestras-tinieblas",
        "un-nuevo-pacto-y-una-mejor-relacion-con-dios",
        "cristo-nuestro-sumo-sacerdote-fiel",
        "gracia-redentora-en-la-cruz",
        "caminando-en-obediencia-y-amor-genuino",
        "la-certeza-de-la-fe-en-tiempos-de-prueba",
        "noche-de-adoracion-y-oracion-congregacional"
    ];

    private static readonly string[] LegacyDemoSeriesSlugs =
    [
        "1-juan-comunion-en-la-luz",
        "carta-a-los-hebreos-la-supremacia-de-cristo",
        "el-evangelio-segun-lucas"
    ];

    private sealed record RealCorpusEntry(
        string Slug,
        string Title,
        DateOnly PreachedOn,
        int ServiceHourQuito,
        string ScriptureReference,
        string BibleBook,
        string SpeakerName,
        string SpeakerRole,
        string ThumbnailUrl,
        string? YouTubeUrl,
        string? FacebookUrl,
        string Summary,
        string KeyQuote,
        string NotesMarkdown,
        string TagsJson,
        bool IsFeatured);

    private static readonly RealCorpusEntry[] RealCorpus =
    [
        new(
            Slug: "la-navidad-es-de-todos-y-por-todos",
            Title: "La Navidad es de Todos y por Todos",
            PreachedOn: new DateOnly(2026, 12, 13),
            ServiceHourQuito: 8,
            ScriptureReference: "Lucas 2:4-20",
            BibleBook: "Lucas",
            SpeakerName: "Pastor Adrián Muñoz",
            SpeakerRole: "Pastor",
            ThumbnailUrl: "/images/uploads/sermons/2026/12/la-navidad-es-de-todos-y-por-todos.webp",
            YouTubeUrl: null,
            FacebookUrl: "https://www.facebook.com/IBSoberanoSenor/videos/1659206855952429/",
            Summary: "«Os ha nacido hoy, en la ciudad de David, un Salvador, que es CRISTO el Señor». Una exposición sobre Lucas 2:4-20, la humildad de la encarnación y las buenas nuevas de gran gozo para todo el pueblo.",
            KeyQuote: "No temáis; porque he aquí os doy nuevas de gran gozo, que será para todo el pueblo.",
            NotesMarkdown: """
                # 1. El cumplimiento soberano en Belén (vv. 4-7)
                - Dios gobierna la historia para cumplir Sus promesas en el lugar y tiempo exactos.
                - El Rey de gloria nace en humildad, envuelto en pañales y acostado en un pesebre.

                # 2. Buenas nuevas de gran gozo para todo el pueblo (vv. 8-14)
                - El anuncio angelical llega primero a pastores sencillos en el campo.
                > Que os ha nacido hoy, en la ciudad de David, un Salvador, que es CRISTO el Señor.
                - La paz verdadera brota de la obra reconciliadora de Cristo para gloria de Dios.

                # 3. Respuesta de fe, testimonio y adoración (vv. 15-20)
                - Los pastores acuden con prontitud, comprueban la Palabra y comparten lo que oyeron y vieron.
                - María guarda y medita estas verdades en su corazón.
                """,
            TagsJson: "[\"navidad\",\"evangelio\",\"encarnacion\",\"lucas\"]",
            IsFeatured: false),

        new(
            Slug: "que-es-la-navidad",
            Title: "¿Qué es la Navidad?",
            PreachedOn: new DateOnly(2026, 12, 20),
            ServiceHourQuito: 8,
            ScriptureReference: "Juan 1:9-14",
            BibleBook: "Juan",
            SpeakerName: "Pastor Adrián Muñoz",
            SpeakerRole: "Pastor",
            ThumbnailUrl: "/images/uploads/sermons/2026/12/que-es-la-navidad.webp",
            YouTubeUrl: null,
            FacebookUrl: "https://www.facebook.com/IBSoberanoSenor/videos/1689191996274036/",
            Summary: "«Y aquel Verbo fue hecho carne, y habitó entre nosotros». Exposición de Juan 1:9-14 sobre la luz verdadera que viene al mundo, el privilegio de ser hechos hijos de Dios y el significado bíblico de la Navidad.",
            KeyQuote: "Y aquel Verbo fue hecho carne, y habitó entre nosotros (y vimos su gloria, gloria como del unigénito del Padre), lleno de gracia y de verdad.",
            NotesMarkdown: """
                # 1. La Luz verdadera que viene al mundo (vv. 9-11)
                - Jesucristo es la luz verdadera que alumbra a todo hombre.
                - Aunque el mundo por Él fue hecho, el mundo no le conoció; a los suyos vino, y los suyos no le recibieron.

                # 2. El privilegio de ser hechos hijos de Dios (vv. 12-13)
                - A todos los que le recibieron, a los que creen en Su nombre, les dio potestad de ser hechos hijos de Dios.
                - El nuevo nacimiento no es obra humana, sino obra soberana de Dios.

                # 3. El Verbo hecho carne, lleno de gracia y verdad (v. 14)
                > Y aquel Verbo fue hecho carne, y habitó entre nosotros (y vimos su gloria, gloria como del unigénito del Padre), lleno de gracia y de verdad.
                - La Navidad celebra la encarnación del Hijo eterno de Dios que puso Su morada entre nosotros para nuestra redención.
                """,
            TagsJson: "[\"navidad\",\"encarnacion\",\"evangelio\",\"juan\"]",
            IsFeatured: false),

        new(
            Slug: "feliz-salvacion-en-navidad",
            Title: "Feliz Salvación en Navidad",
            PreachedOn: new DateOnly(2026, 12, 24),
            ServiceHourQuito: 19,
            ScriptureReference: "Lucas 2:4-20",
            BibleBook: "Lucas",
            SpeakerName: "Pastor Adrián Muñoz",
            SpeakerRole: "Pastor",
            ThumbnailUrl: "/images/uploads/sermons/2026/12/feliz-salvacion-en-navidad.webp",
            YouTubeUrl: "https://www.youtube.com/live/JBRxrAfZM9Y",
            FacebookUrl: "https://www.facebook.com/IBSoberanoSenor/videos/1216629157481427/",
            Summary: "Mensaje de Nochebuena sobre Lucas 2:4-20: el gozo verdadero de la Navidad radica en el nacimiento del Salvador prometido que trae redención, paz con Dios y esperanza eterna.",
            KeyQuote: "Que os ha nacido hoy, en la ciudad de David, un Salvador, que es CRISTO el Señor.",
            NotesMarkdown: """
                # 1. El anuncio del Salvador en Belén (vv. 4-11)
                - La Navidad no es solo una fecha en el calendario, sino la irrupción de la salvación de Dios en la historia.
                > Que os ha nacido hoy, en la ciudad de David, un Salvador, que es CRISTO el Señor.

                # 2. Gloria a Dios y paz en la tierra (vv. 12-14)
                - La paz bíblica nace de la reconciliación con Dios por medio de Jesucristo.

                # 3. Una salvación para recibir y anunciar (vv. 15-20)
                - Quien contempla al Salvador regresa glorificando y alabando a Dios por todo lo oído y visto.
                """,
            TagsJson: "[\"navidad\",\"salvacion\",\"nochebuena\",\"lucas\"]",
            IsFeatured: false),

        new(
            Slug: "gracias-totales-al-principe-de-paz",
            Title: "Gracias Totales al Príncipe de Paz",
            PreachedOn: new DateOnly(2026, 12, 27),
            ServiceHourQuito: 8,
            ScriptureReference: "1 Tesalonicenses 5:18",
            BibleBook: "1 Tesalonicenses",
            SpeakerName: "Pastor Adrián Muñoz",
            SpeakerRole: "Pastor",
            ThumbnailUrl: "/images/uploads/sermons/2026/12/gracias-totales-al-principe-de-paz.webp",
            YouTubeUrl: "https://www.youtube.com/live/J2pc6Aar_eY",
            FacebookUrl: "https://www.facebook.com/IBSoberanoSenor/videos/1487128652950997/",
            Summary: "«Dad gracias en todo, porque esta es la voluntad de Dios para con vosotros en Cristo Jesús». Exposición de 1 Tesalonicenses 5:18 sobre una vida de gratitud constante al Príncipe de Paz al cerrar el año.",
            KeyQuote: "Dad gracias en todo, porque esta es la voluntad de Dios para con vosotros en Cristo Jesús.",
            NotesMarkdown: """
                # 1. El mandato de dar gracias en todo
                - La gratitud cristiana no depende de circunstancias pasajeras, sino del carácter fiel de Dios.
                > Dad gracias en todo, porque esta es la voluntad de Dios para con vosotros en Cristo Jesús.

                # 2. La voluntad de Dios en Cristo Jesús
                - En el Príncipe de Paz encontramos descanso, dirección y propósito aun en medio de las pruebas.

                # 3. Gratitud práctica en la iglesia local
                - Cerramos el año reconociendo la provisión, la gracia y el cuidado soberano del Señor sobre cada familia.
                """,
            TagsJson: "[\"gratitud\",\"principe-de-paz\",\"fin-de-ano\",\"1-tesalonicenses\"]",
            IsFeatured: true)
    ];

    public async Task SeedAsync(CancellationToken cancellationToken = default)
    {
        var ministry = await dbContext.Ministries
            .FirstOrDefaultAsync(m => m.Code == "communications", cancellationToken);

        if (ministry is null)
        {
            logger.LogWarning("DevelopmentCorpusSeeder skipped: 'communications' ministry does not exist yet.");
            return;
        }

        var cleanedLegacy = await CleanupLegacyDemoCorpusAsync(ministry.Id, cancellationToken);

        var hasAnySermons = await dbContext.Sermons
            .AnyAsync(s => s.MinistryId == ministry.Id, cancellationToken);
        var hasAnyBroadcasts = await dbContext.LiveBroadcasts
            .AnyAsync(b => b.MinistryId == ministry.Id, cancellationToken);

        if (cleanedLegacy || (!hasAnySermons && !hasAnyBroadcasts))
        {
            await SeedRealCorpusAsync(ministry.Id, cancellationToken);
        }
        else
        {
            await UpgradeFacebookShareLinksAsync(ministry.Id, cancellationToken);
        }

        await SeedDefaultSchedulesAsync(ministry.Id, cancellationToken);
    }

    private async Task UpgradeFacebookShareLinksAsync(Guid ministryId, CancellationToken cancellationToken)
    {
        var entriesBySlug = RealCorpus.ToDictionary(e => e.Slug, StringComparer.OrdinalIgnoreCase);
        var changed = false;

        var sermonsWithShareLink = await dbContext.Sermons
            .Where(s => s.MinistryId == ministryId && s.VideoUrl != null && s.VideoUrl.Contains("facebook.com/share/"))
            .ToListAsync(cancellationToken);

        foreach (var sermon in sermonsWithShareLink)
        {
            if (entriesBySlug.TryGetValue(sermon.Slug, out var entry) && !string.IsNullOrWhiteSpace(entry.FacebookUrl))
            {
                var targetUrl = !string.IsNullOrWhiteSpace(entry.YouTubeUrl) ? entry.YouTubeUrl : entry.FacebookUrl;
                sermon.UpdateDetails(
                    sermon.Title,
                    sermon.Summary,
                    sermon.SpeakerName,
                    sermon.SpeakerRole,
                    sermon.PreachedOn,
                    sermon.ScriptureReference,
                    sermon.BibleBook,
                    targetUrl,
                    sermon.AudioUrl,
                    sermon.ThumbnailUrl,
                    sermon.StudyGuideUrl,
                    sermon.KeyQuote,
                    sermon.NotesMarkdown,
                    sermon.TagsJson,
                    sermon.DurationSeconds,
                    sermon.SeriesId,
                    sermon.LiveBroadcastId);
                changed = true;
            }
        }

        var broadcastsWithShareLink = await dbContext.LiveBroadcasts
            .Include(b => b.PlatformLinks)
            .Where(b => b.MinistryId == ministryId && b.PlatformLinks.Any(l => l.OriginalUrl.Contains("facebook.com/share/")))
            .ToListAsync(cancellationToken);

        foreach (var broadcast in broadcastsWithShareLink)
        {
            if (entriesBySlug.TryGetValue(broadcast.Slug, out var entry) && !string.IsNullOrWhiteSpace(entry.FacebookUrl))
            {
                var existingFb = broadcast.PlatformLinks.FirstOrDefault(l => l.Platform == LivePlatform.Facebook);
                var fb = BroadcastUrl.Parse(entry.FacebookUrl, LivePlatform.Facebook);
                broadcast.UpsertPlatformLink(
                    fb,
                    isPrimary: existingFb?.IsPrimary ?? string.IsNullOrWhiteSpace(entry.YouTubeUrl),
                    chatEnabled: existingFb?.ChatEnabled ?? false,
                    displayOrder: existingFb?.DisplayOrder ?? 2);
                changed = true;
            }
        }

        if (changed)
        {
            await dbContext.SaveChangesAsync(cancellationToken);
            logger.LogInformation(
                "Upgraded Facebook /share/v/ links to canonical embeddable URLs ({Sermons} sermons, {Broadcasts} broadcasts).",
                sermonsWithShareLink.Count,
                broadcastsWithShareLink.Count);
        }
    }

    private async Task<bool> CleanupLegacyDemoCorpusAsync(Guid ministryId, CancellationToken cancellationToken)
    {
        var changed = false;

        var legacySermons = await dbContext.Sermons
            .Where(s =>
                s.MinistryId == ministryId &&
                (LegacyDemoSermonSlugs.Contains(s.Slug)
                    || (s.VideoUrl != null && s.VideoUrl.Contains(LegacyPlaceholderYouTubeVideoId))
                    || (s.Slug == "que-es-la-navidad" && s.Status == SermonStatus.Draft && s.VideoUrl == null)))
            .ToListAsync(cancellationToken);

        if (legacySermons.Count > 0)
        {
            dbContext.Sermons.RemoveRange(legacySermons);
            changed = true;
        }

        var legacyBroadcasts = await dbContext.LiveBroadcasts
            .Include(b => b.PlatformLinks)
            .Where(b =>
                b.MinistryId == ministryId &&
                (LegacyDemoBroadcastSlugs.Contains(b.Slug)
                    || b.PlatformLinks.Any(l =>
                        l.ExternalVideoId == LegacyPlaceholderYouTubeVideoId
                        || l.OriginalUrl.Contains(LegacyPlaceholderYouTubeVideoId))
                    || (b.Slug == "que-es-la-navidad" && b.Status == BroadcastStatus.Scheduled && !b.PlatformLinks.Any())))
            .ToListAsync(cancellationToken);

        if (legacyBroadcasts.Count > 0)
        {
            dbContext.LiveBroadcasts.RemoveRange(legacyBroadcasts);
            changed = true;
        }

        if (changed)
        {
            await dbContext.SaveChangesAsync(cancellationToken);
        }

        var legacySeries = await dbContext.SermonSeries
            .Where(s =>
                s.MinistryId == ministryId &&
                LegacyDemoSeriesSlugs.Contains(s.Slug) &&
                !dbContext.Sermons.Any(sermon => sermon.SeriesId == s.Id))
            .ToListAsync(cancellationToken);

        if (legacySeries.Count > 0)
        {
            dbContext.SermonSeries.RemoveRange(legacySeries);
            await dbContext.SaveChangesAsync(cancellationToken);
            changed = true;
        }

        if (changed)
        {
            logger.LogInformation(
                "Removed legacy demo corpus records ({Sermons} sermons, {Broadcasts} broadcasts, {Series} series).",
                legacySermons.Count,
                legacyBroadcasts.Count,
                legacySeries.Count);
        }

        return changed;
    }

    private async Task SeedRealCorpusAsync(Guid ministryId, CancellationToken cancellationToken)
    {
        var series = await dbContext.SermonSeries
            .FirstOrDefaultAsync(s => s.MinistryId == ministryId && s.Slug == SeriesSlug, cancellationToken);

        if (series is null)
        {
            series = SermonSeries.Create(
                ministryId,
                SeriesTitle,
                SeriesDescription,
                SeriesScriptureRange,
                SeriesCoverUrl,
                displayOrder: 1);

            await dbContext.SermonSeries.AddAsync(series, cancellationToken);
        }

        var existingBroadcastsBySlug = await dbContext.LiveBroadcasts
            .Where(b => b.MinistryId == ministryId)
            .ToDictionaryAsync(b => b.Slug, StringComparer.OrdinalIgnoreCase, cancellationToken);

        var existingSermonsBySlug = await dbContext.Sermons
            .Where(s => s.MinistryId == ministryId)
            .ToDictionaryAsync(s => s.Slug, StringComparer.OrdinalIgnoreCase, cancellationToken);

        var quitoOffset = TimeSpan.FromHours(-5);
        var addedBroadcasts = 0;
        var addedSermons = 0;

        foreach (var entry in RealCorpus)
        {
            var startedUtc = new DateTimeOffset(
                entry.PreachedOn.Year,
                entry.PreachedOn.Month,
                entry.PreachedOn.Day,
                entry.ServiceHourQuito,
                0,
                0,
                quitoOffset).ToUniversalTime();
            var endedUtc = startedUtc.AddMinutes(90);

            if (!existingBroadcastsBySlug.TryGetValue(entry.Slug, out var broadcast))
            {
                broadcast = LiveBroadcast.Create(
                    ministryId: ministryId,
                    title: entry.Title,
                    description: entry.Summary,
                    speakerName: entry.SpeakerName,
                    seriesName: SeriesTitle,
                    scriptureReference: entry.ScriptureReference,
                    thumbnailUrl: entry.ThumbnailUrl,
                    scheduledStartUtc: startedUtc,
                    prayerRequestsEnabled: false,
                    customSlug: entry.Slug);

                broadcast.UpdateDetails(
                    title: entry.Title,
                    description: entry.Summary,
                    speakerName: entry.SpeakerName,
                    seriesName: SeriesTitle,
                    scriptureReference: entry.ScriptureReference,
                    sermonNotesMarkdown: entry.NotesMarkdown,
                    thumbnailUrl: entry.ThumbnailUrl,
                    scheduledStartUtc: startedUtc,
                    prayerRequestsEnabled: false,
                    isFeatured: entry.IsFeatured,
                    mediaProjectId: null);

                var order = 1;
                if (!string.IsNullOrWhiteSpace(entry.YouTubeUrl))
                {
                    var yt = BroadcastUrl.Parse(entry.YouTubeUrl, LivePlatform.YouTube);
                    broadcast.UpsertPlatformLink(yt, isPrimary: true, chatEnabled: false, displayOrder: order++);
                }

                if (!string.IsNullOrWhiteSpace(entry.FacebookUrl))
                {
                    var fb = BroadcastUrl.Parse(entry.FacebookUrl, LivePlatform.Facebook);
                    var fbIsPrimary = string.IsNullOrWhiteSpace(entry.YouTubeUrl);
                    broadcast.UpsertPlatformLink(fb, isPrimary: fbIsPrimary, chatEnabled: false, displayOrder: order);
                }

                broadcast.GoLive(startedUtc);
                broadcast.End(endedUtc);

                await dbContext.LiveBroadcasts.AddAsync(broadcast, cancellationToken);
                existingBroadcastsBySlug[entry.Slug] = broadcast;
                addedBroadcasts++;
            }

            if (!existingSermonsBySlug.ContainsKey(entry.Slug))
            {
                var primaryVideoUrl = !string.IsNullOrWhiteSpace(entry.YouTubeUrl)
                    ? entry.YouTubeUrl
                    : entry.FacebookUrl;

                var sermon = Sermon.Create(
                    ministryId: ministryId,
                    title: entry.Title,
                    summary: entry.Summary,
                    speakerName: entry.SpeakerName,
                    speakerRole: entry.SpeakerRole,
                    preachedOn: entry.PreachedOn,
                    scriptureReference: entry.ScriptureReference,
                    bibleBook: entry.BibleBook,
                    videoUrl: primaryVideoUrl,
                    audioUrl: null,
                    thumbnailUrl: entry.ThumbnailUrl,
                    studyGuideUrl: null,
                    keyQuote: entry.KeyQuote,
                    notesMarkdown: entry.NotesMarkdown,
                    tagsJson: entry.TagsJson,
                    durationSeconds: null,
                    seriesId: series.Id,
                    liveBroadcastId: broadcast.Id,
                    customSlug: entry.Slug);

                sermon.Publish(endedUtc);
                if (entry.IsFeatured)
                {
                    sermon.SetFeatured(true);
                }

                await dbContext.Sermons.AddAsync(sermon, cancellationToken);
                existingSermonsBySlug[entry.Slug] = sermon;
                addedSermons++;
            }
        }

        if (addedBroadcasts > 0 || addedSermons > 0)
        {
            await dbContext.SaveChangesAsync(cancellationToken);
            logger.LogInformation(
                "Seeded real IBSS sermon corpus ({Series} series, {Sermons} sermons, {Broadcasts} linked archive broadcasts).",
                SeriesTitle,
                addedSermons,
                addedBroadcasts);
        }
    }

    private async Task SeedDefaultSchedulesAsync(Guid ministryId, CancellationToken cancellationToken)
    {
        if (await dbContext.ServiceSchedules.AnyAsync(cancellationToken))
        {
            return;
        }

        ServiceSchedule[] defaults =
        [
            ServiceSchedule.Create(
                ministryId: ministryId,
                title: "Servicio Dominical — Primer Servicio",
                badge: "Primer servicio",
                description: "Adoración congregacional, lectura de las Escrituras y predicación bíblica expositiva en un ambiente familiar.",
                dayOfWeek: DayOfWeek.Sunday,
                startTime: new TimeOnly(8, 0),
                endTime: new TimeOnly(10, 0),
                durationMinutes: 120,
                modality: ScheduleModality.InPerson,
                location: "Auditorio Principal · IBSS",
                meetingUrl: null,
                audienceNote: "Todos bienvenidos · 2 servicios dominicales",
                isActive: true,
                showInHeroSummary: true,
                displayOrder: 1),

            ServiceSchedule.Create(
                ministryId: ministryId,
                title: "Servicio Dominical — Segundo Servicio",
                badge: "Segundo servicio",
                description: "Misma enseñanza expositiva y tiempo de comunión para quienes prefieren asistir en el horario de media mañana.",
                dayOfWeek: DayOfWeek.Sunday,
                startTime: new TimeOnly(11, 0),
                endTime: new TimeOnly(13, 0),
                durationMinutes: 120,
                modality: ScheduleModality.InPerson,
                location: "Auditorio Principal · IBSS",
                meetingUrl: null,
                audienceNote: "Todos bienvenidos · Ideal para familias y visitantes",
                isActive: true,
                showInHeroSummary: true,
                displayOrder: 2),

            ServiceSchedule.Create(
                ministryId: ministryId,
                title: "Oración",
                badge: "Oración",
                description: "Tiempo semanal de oración congregacional en línea para interceder juntos por la iglesia y las familias.",
                dayOfWeek: DayOfWeek.Monday,
                startTime: new TimeOnly(20, 0),
                endTime: null,
                durationMinutes: 60,
                modality: ScheduleModality.Online,
                location: "Por Zoom",
                meetingUrl: null,
                audienceNote: "Reunión virtual por Zoom · Todos bienvenidos",
                isActive: true,
                showInHeroSummary: false,
                displayOrder: 3),

            ServiceSchedule.Create(
                ministryId: ministryId,
                title: "Oración",
                badge: "Oración",
                description: "Reunión presencial de mitad de semana para orar en comunidad y meditar juntos en la Palabra.",
                dayOfWeek: DayOfWeek.Wednesday,
                startTime: new TimeOnly(18, 30),
                endTime: null,
                durationMinutes: 90,
                modality: ScheduleModality.InPerson,
                location: "Templo Principal · IBSS",
                meetingUrl: null,
                audienceNote: "Presencial · Entrada libre sin registro previo",
                isActive: true,
                showInHeroSummary: true,
                displayOrder: 4),

            ServiceSchedule.Create(
                ministryId: ministryId,
                title: "Reunión de Mujeres",
                badge: "Mujeres",
                description: "Espacio semanal de enseñanza bíblica, comunión y oración diseñado para las mujeres de la iglesia.",
                dayOfWeek: DayOfWeek.Friday,
                startTime: new TimeOnly(18, 30),
                endTime: null,
                durationMinutes: 90,
                modality: ScheduleModality.Online,
                location: "Por Zoom",
                meetingUrl: null,
                audienceNote: "Por Zoom · Abierto a mujeres de la congregación e invitadas",
                isActive: true,
                showInHeroSummary: false,
                displayOrder: 5),

            ServiceSchedule.Create(
                ministryId: ministryId,
                title: "Reunión de Varones",
                badge: "Varones",
                description: "Encuentro presencial de formación bíblica, oración y edificación mutua para los varones de la iglesia.",
                dayOfWeek: DayOfWeek.Friday,
                startTime: new TimeOnly(19, 0),
                endTime: null,
                durationMinutes: 90,
                modality: ScheduleModality.InPerson,
                location: "Templo Principal · IBSS",
                meetingUrl: null,
                audienceNote: "Presencial · Varones de la congregación e invitados",
                isActive: true,
                showInHeroSummary: false,
                displayOrder: 6),

            ServiceSchedule.Create(
                ministryId: ministryId,
                title: "Reunión de Jóvenes",
                badge: "Jóvenes",
                description: "Encuentro semanal de adoración, estudio bíblico relevante y comunión cristiana para jóvenes.",
                dayOfWeek: DayOfWeek.Saturday,
                startTime: new TimeOnly(15, 0),
                endTime: null,
                durationMinutes: 120,
                modality: ScheduleModality.InPerson,
                location: "Templo Principal · IBSS",
                meetingUrl: null,
                audienceNote: "Presencial · Todos los jóvenes son bienvenidos",
                isActive: true,
                showInHeroSummary: false,
                displayOrder: 7)
        ];

        await dbContext.ServiceSchedules.AddRangeAsync(defaults, cancellationToken);
        await dbContext.SaveChangesAsync(cancellationToken);
        logger.LogInformation("Default church service schedules seeded ({Count} weekly meetings).", defaults.Length);
    }
}
