using System.Text.RegularExpressions;
using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Pastoral;

public sealed partial record CareVideoUrl
{
    public CareVideoPlatform Platform { get; }
    public string NormalizedUrl { get; }
    public string? EmbedUrl { get; }
    public string? ExternalVideoId { get; }
    public string? SuggestedThumbnailUrl { get; }
    public bool SupportsEmbed { get; }
    public bool IsVertical { get; }

    private CareVideoUrl(
        CareVideoPlatform platform,
        string normalizedUrl,
        string? embedUrl,
        string? externalVideoId,
        string? suggestedThumbnailUrl,
        bool supportsEmbed,
        bool isVertical)
    {
        Platform = platform;
        NormalizedUrl = normalizedUrl;
        EmbedUrl = embedUrl;
        ExternalVideoId = externalVideoId;
        SuggestedThumbnailUrl = suggestedThumbnailUrl;
        SupportsEmbed = supportsEmbed;
        IsVertical = isVertical;
    }

    public static CareVideoUrl Parse(string rawUrl)
    {
        if (string.IsNullOrWhiteSpace(rawUrl))
        {
            throw new DomainException("CareVideoUrl.Empty", "La URL del video es obligatoria.");
        }

        var trimmed = rawUrl.Trim();
        if (trimmed.Length > 1000)
        {
            throw new DomainException("CareVideoUrl.TooLong", "La URL del video excede los 1000 caracteres permitidos.");
        }

        if (!Uri.TryCreate(trimmed, UriKind.Absolute, out var uri) || uri.Scheme is not ("https" or "http"))
        {
            throw new DomainException("CareVideoUrl.InvalidFormat", "La URL del video debe ser una dirección HTTP o HTTPS válida.");
        }

        var httpsUri = uri.Scheme == "http"
            ? new UriBuilder(uri) { Scheme = Uri.UriSchemeHttps, Port = -1 }.Uri
            : uri;

        var host = httpsUri.Host.ToLowerInvariant();

        return host switch
        {
            "youtube.com" or "www.youtube.com" or "m.youtube.com" or "youtu.be" or "www.youtu.be" or "youtube-nocookie.com" or "www.youtube-nocookie.com"
                => ParseYouTube(httpsUri, host),
            "tiktok.com" or "www.tiktok.com" or "m.tiktok.com" or "vm.tiktok.com" or "vt.tiktok.com"
                => ParseTikTok(httpsUri, host),
            "instagram.com" or "www.instagram.com" or "m.instagram.com"
                => ParseInstagram(httpsUri),
            "facebook.com" or "www.facebook.com" or "m.facebook.com" or "web.facebook.com" or "fb.watch"
                => ParseFacebook(httpsUri),
            "vimeo.com" or "www.vimeo.com" or "player.vimeo.com"
                => ParseVimeo(httpsUri),
            _ => new CareVideoUrl(
                CareVideoPlatform.Other,
                httpsUri.AbsoluteUri,
                embedUrl: null,
                externalVideoId: null,
                suggestedThumbnailUrl: null,
                supportsEmbed: false,
                isVertical: false)
        };
    }

    private static CareVideoUrl ParseYouTube(Uri uri, string host)
    {
        string? videoId = null;
        var isShorts = false;
        var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);

        if (host is "youtu.be" or "www.youtu.be")
        {
            videoId = segments.FirstOrDefault();
        }
        else if (segments.Length >= 2 && segments[0] is "shorts")
        {
            videoId = segments[1];
            isShorts = true;
        }
        else if (segments.Length >= 2 && segments[0] is "live" or "embed")
        {
            videoId = segments[1];
        }
        else if (segments.Length >= 1 && segments[0] == "watch")
        {
            videoId = TryReadQueryParameter(uri.Query, "v");
        }

        if (string.IsNullOrWhiteSpace(videoId) || !YouTubeVideoIdRegex().IsMatch(videoId))
        {
            throw new DomainException(
                "CareVideoUrl.InvalidYouTubeId",
                "No se pudo extraer un identificador válido de YouTube desde la URL proporcionada.");
        }

        var canonical = isShorts
            ? $"https://www.youtube.com/shorts/{videoId}"
            : $"https://www.youtube.com/watch?v={videoId}";

        return new CareVideoUrl(
            isShorts ? CareVideoPlatform.YouTubeShorts : CareVideoPlatform.YouTube,
            canonical,
            $"https://www.youtube-nocookie.com/embed/{videoId}?rel=0&modestbranding=1",
            videoId,
            $"https://i.ytimg.com/vi/{videoId}/hqdefault.jpg",
            supportsEmbed: true,
            isVertical: isShorts);
    }

    private static CareVideoUrl ParseTikTok(Uri uri, string host)
    {
        var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
        if (segments.Length == 0)
        {
            throw new DomainException("CareVideoUrl.InvalidTikTok", "La URL de TikTok debe apuntar a un video válido.");
        }

        if (host is not ("vm.tiktok.com" or "vt.tiktok.com")
            && segments.Length >= 3
            && segments[1] == "video"
            && NumericIdRegex().IsMatch(segments[2]))
        {
            var videoId = segments[2];
            return new CareVideoUrl(
                CareVideoPlatform.TikTok,
                uri.AbsoluteUri,
                $"https://www.tiktok.com/embed/v2/{videoId}",
                videoId,
                suggestedThumbnailUrl: null,
                supportsEmbed: true,
                isVertical: true);
        }

        return new CareVideoUrl(
            CareVideoPlatform.TikTok,
            uri.AbsoluteUri,
            embedUrl: null,
            externalVideoId: segments.LastOrDefault(),
            suggestedThumbnailUrl: null,
            supportsEmbed: false,
            isVertical: true);
    }

    private static CareVideoUrl ParseInstagram(Uri uri)
    {
        var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
        if (segments.Length == 0)
        {
            throw new DomainException("CareVideoUrl.InvalidInstagram", "La URL de Instagram debe apuntar a un reel o publicación.");
        }

        var isVertical = segments.Length >= 1 && segments[0] is "reel" or "reels";
        return new CareVideoUrl(
            CareVideoPlatform.Instagram,
            uri.AbsoluteUri,
            embedUrl: null,
            externalVideoId: segments.Length >= 2 ? segments[1] : segments[0],
            suggestedThumbnailUrl: null,
            supportsEmbed: false,
            isVertical: isVertical);
    }

    private static CareVideoUrl ParseFacebook(Uri uri)
    {
        var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
        if (segments.Length == 0)
        {
            throw new DomainException("CareVideoUrl.InvalidFacebook", "La URL de Facebook debe apuntar a un video o reel.");
        }

        var isVertical = segments.Any(s => string.Equals(s, "reel", StringComparison.OrdinalIgnoreCase));
        var videoId = TryReadQueryParameter(uri.Query, "v")
            ?? segments.LastOrDefault(s => NumericIdRegex().IsMatch(s));

        return new CareVideoUrl(
            CareVideoPlatform.Facebook,
            uri.AbsoluteUri,
            embedUrl: null,
            externalVideoId: videoId,
            suggestedThumbnailUrl: null,
            supportsEmbed: false,
            isVertical: isVertical);
    }

    private static CareVideoUrl ParseVimeo(Uri uri)
    {
        var segments = uri.AbsolutePath.Split('/', StringSplitOptions.RemoveEmptyEntries);
        var videoId = segments.LastOrDefault(s => NumericIdRegex().IsMatch(s));

        if (string.IsNullOrWhiteSpace(videoId))
        {
            throw new DomainException("CareVideoUrl.InvalidVimeo", "No se pudo extraer un identificador numérico válido de Vimeo.");
        }

        return new CareVideoUrl(
            CareVideoPlatform.Vimeo,
            $"https://vimeo.com/{videoId}",
            $"https://player.vimeo.com/video/{videoId}",
            videoId,
            suggestedThumbnailUrl: null,
            supportsEmbed: true,
            isVertical: false);
    }

    private static string? TryReadQueryParameter(string query, string key)
    {
        if (string.IsNullOrWhiteSpace(query))
        {
            return null;
        }

        foreach (var pair in query.TrimStart('?').Split('&', StringSplitOptions.RemoveEmptyEntries))
        {
            var kv = pair.Split('=', 2);
            if (kv.Length == 2 && string.Equals(kv[0], key, StringComparison.OrdinalIgnoreCase))
            {
                return Uri.UnescapeDataString(kv[1]).Trim();
            }
        }

        return null;
    }

    [GeneratedRegex(@"^[A-Za-z0-9_-]{11}$", RegexOptions.Compiled)]
    private static partial Regex YouTubeVideoIdRegex();

    [GeneratedRegex(@"^\d{5,25}$", RegexOptions.Compiled)]
    private static partial Regex NumericIdRegex();
}
