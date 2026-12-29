using ChurchPlatform.Domain.Common;

namespace ChurchPlatform.Domain.Broadcasting;

public sealed class LiveChannel : AuditableEntity
{
    public Guid MinistryId { get; private set; }
    public LivePlatform Platform { get; private set; }
    public string Label { get; private set; } = string.Empty;
    public string ChannelUrl { get; private set; } = string.Empty;
    public bool IsActive { get; private set; } = true;
    public int DisplayOrder { get; private set; }

    private LiveChannel() { }

    public static LiveChannel Create(
        Guid ministryId,
        LivePlatform platform,
        string label,
        string channelUrl,
        bool isActive = true,
        int displayOrder = 0)
    {
        if (ministryId == Guid.Empty)
        {
            throw new DomainException("LiveChannel.InvalidMinistry", "El ministerio es obligatorio.");
        }

        if (!Enum.IsDefined(platform))
        {
            throw new DomainException("LiveChannel.InvalidPlatform", "La plataforma seleccionada no es válida.");
        }

        var channel = new LiveChannel
        {
            MinistryId = ministryId,
            Platform = platform
        };

        channel.ApplyDetails(label, channelUrl, isActive, displayOrder);
        return channel;
    }

    public void Update(string label, string channelUrl, bool isActive, int displayOrder)
    {
        ApplyDetails(label, channelUrl, isActive, displayOrder);
    }

    private void ApplyDetails(string label, string channelUrl, bool isActive, int displayOrder)
    {
        var cleanLabel = string.IsNullOrWhiteSpace(label) ? Platform.ToString() : label.Trim();
        if (cleanLabel.Length > 60)
        {
            throw new DomainException("LiveChannel.LabelTooLong", "El nombre del canal no puede superar los 60 caracteres.");
        }

        var cleanUrl = (channelUrl ?? string.Empty).Trim();
        if (string.IsNullOrWhiteSpace(cleanUrl))
        {
            throw new DomainException("LiveChannel.UrlRequired", "La URL del canal oficial es obligatoria.");
        }

        if (cleanUrl.Length > 1000)
        {
            throw new DomainException("LiveChannel.UrlTooLong", "La URL del canal excede los 1000 caracteres.");
        }

        if (!Uri.TryCreate(cleanUrl, UriKind.Absolute, out var uri) || uri.Scheme != Uri.UriSchemeHttps)
        {
            throw new DomainException("LiveChannel.InvalidUrl", "La URL del canal oficial debe comenzar con https://.");
        }

        if (displayOrder < 0)
        {
            throw new DomainException("LiveChannel.InvalidOrder", "El orden de visualización no puede ser negativo.");
        }

        Label = cleanLabel;
        ChannelUrl = uri.AbsoluteUri;
        IsActive = isActive;
        DisplayOrder = displayOrder;
    }
}
