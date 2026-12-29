using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Events;

namespace ChurchPlatform.Domain.UnitTests;

public sealed class EventsDomainTests
{
    private static readonly Guid MinistryId = Guid.Parse("11111111-1111-1111-1111-111111111111");

    [Fact]
    public void Create_WithValidData_NormalizesFieldsAndSetsDefaults()
    {
        var churchEvent = ChurchEvent.Create(
            ministryId: MinistryId,
            title: "  Noche de Adoración  ",
            slug: "  NOCHE-DE-ADORACION  ",
            description: "  Tiempo congregacional de alabanza y lectura bíblica.  ",
            eventDate: new DateOnly(2027, 1, 15),
            startTime: new TimeOnly(19, 30),
            endTime: new TimeOnly(21, 30),
            location: "  Auditorio Principal · IBSS  ",
            imageUrl: "  /images/landing/community/16-silueta-luz-adoracion.webp  ",
            imageAlt: null,
            imagePosition: null,
            status: EventStatus.Published,
            isFeatured: true,
            displayOrder: 1);

        Assert.Equal("Noche de Adoración", churchEvent.Title);
        Assert.Equal("noche-de-adoracion", churchEvent.Slug);
        Assert.Equal("Tiempo congregacional de alabanza y lectura bíblica.", churchEvent.Description);
        Assert.Equal("Auditorio Principal · IBSS", churchEvent.Location);
        Assert.Equal("/images/landing/community/16-silueta-luz-adoracion.webp", churchEvent.ImageUrl);
        Assert.Equal("Noche de Adoración", churchEvent.ImageAlt);
        Assert.Equal(ChurchEvent.DefaultImagePosition, churchEvent.ImagePosition);
        Assert.Equal(EventStatus.Published, churchEvent.Status);
        Assert.True(churchEvent.IsFeatured);
        Assert.Equal(1, churchEvent.DisplayOrder);
    }

    [Fact]
    public void Create_WithEndTimeBeforeStartTime_ThrowsDomainException()
    {
        var ex = Assert.Throws<DomainException>(() => ChurchEvent.Create(
            ministryId: MinistryId,
            title: "Vigilia",
            slug: "vigilia",
            description: "Descripción válida.",
            eventDate: new DateOnly(2027, 1, 15),
            startTime: new TimeOnly(20, 0),
            endTime: new TimeOnly(19, 0),
            location: "Auditorio Principal",
            imageUrl: "/images/landing/community/16-silueta-luz-adoracion.webp"));

        Assert.Equal("Events.InvalidTimeRange", ex.Code);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("//evil.example/img.webp")]
    [InlineData("javascript:alert(1)")]
    [InlineData("ftp://example.com/img.png")]
    public void Create_WithInvalidImageUrl_ThrowsDomainException(string invalidUrl)
    {
        Assert.Throws<DomainException>(() => ChurchEvent.Create(
            ministryId: MinistryId,
            title: "Retiro",
            slug: "retiro",
            description: "Descripción válida.",
            eventDate: new DateOnly(2027, 2, 10),
            startTime: new TimeOnly(9, 0),
            endTime: new TimeOnly(16, 0),
            location: "Quito",
            imageUrl: invalidUrl));
    }

    [Fact]
    public void StatusTransitions_UpdateStateCorrectly()
    {
        var churchEvent = ChurchEvent.Create(
            ministryId: MinistryId,
            title: "Estudio Bíblico",
            slug: "estudio-biblico",
            description: "Exposición bíblica.",
            eventDate: new DateOnly(2027, 1, 20),
            startTime: new TimeOnly(19, 30),
            endTime: null,
            location: "Templo Principal",
            imageUrl: "https://cdn.example.org/events/estudio.webp",
            status: EventStatus.Draft);

        Assert.Equal(EventStatus.Draft, churchEvent.Status);

        churchEvent.Publish();
        Assert.Equal(EventStatus.Published, churchEvent.Status);

        churchEvent.Cancel();
        Assert.Equal(EventStatus.Cancelled, churchEvent.Status);

        churchEvent.Unpublish();
        Assert.Equal(EventStatus.Draft, churchEvent.Status);
    }

    [Fact]
    public void SetDisplayOrder_NegativeValue_ThrowsDomainException()
    {
        var churchEvent = ChurchEvent.Create(
            ministryId: MinistryId,
            title: "Reunión Especial",
            slug: "reunion-especial",
            description: "Descripción.",
            eventDate: new DateOnly(2027, 3, 1),
            startTime: new TimeOnly(10, 0),
            endTime: null,
            location: "Salón Principal",
            imageUrl: "/images/uploads/events/2027/01/cover.webp");

        var ex = Assert.Throws<DomainException>(() => churchEvent.SetDisplayOrder(-1));
        Assert.Equal("Events.InvalidDisplayOrder", ex.Code);
    }
}
