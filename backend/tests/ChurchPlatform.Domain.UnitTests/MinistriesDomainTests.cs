using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Ministries;

namespace ChurchPlatform.Domain.UnitTests;

public sealed class MinistriesDomainTests
{
    private static readonly Guid MinistryId = Guid.Parse("11111111-1111-1111-1111-111111111111");

    [Fact]
    public void Create_WithValidData_NormalizesFieldsAndSetsDefaults()
    {
        var entity = ChurchMinistry.Create(
            ministryId: MinistryId,
            name: "  Ministerio de Jóvenes  ",
            slug: "  MINISTERIO-DE-JOVENES  ",
            scheduleHint: "  Sábados · 3:00 PM  ",
            description: "  Encuentros juveniles centrados en las Escrituras.  ",
            imageUrl: "  /images/uploads/ministries/2026/12/jovenes-1a2b3c4d.webp  ",
            imageAlt: null,
            imagePosition: null,
            isActive: true,
            displayOrder: 5);

        Assert.Equal("Ministerio de Jóvenes", entity.Name);
        Assert.Equal("ministerio-de-jovenes", entity.Slug);
        Assert.Equal("Sábados · 3:00 PM", entity.ScheduleHint);
        Assert.Equal("Encuentros juveniles centrados en las Escrituras.", entity.Description);
        Assert.Equal("/images/uploads/ministries/2026/12/jovenes-1a2b3c4d.webp", entity.ImageUrl);
        Assert.Equal("Ministerio de Jóvenes", entity.ImageAlt);
        Assert.Equal(ChurchMinistry.DefaultImagePosition, entity.ImagePosition);
        Assert.True(entity.IsActive);
        Assert.Equal(5, entity.DisplayOrder);
    }

    [Theory]
    [InlineData("")]
    [InlineData("   ")]
    [InlineData("//evil.example/img.webp")]
    [InlineData("javascript:alert(1)")]
    [InlineData("ftp://example.com/img.png")]
    public void Create_WithInvalidImageUrl_ThrowsDomainException(string invalidUrl)
    {
        Assert.Throws<DomainException>(() => ChurchMinistry.Create(
            ministryId: MinistryId,
            name: "Ministerio de Mujeres",
            slug: "ministerio-de-mujeres",
            scheduleHint: "Viernes · 6:30 PM",
            description: "Estudio bíblico y discipulado.",
            imageUrl: invalidUrl));
    }

    [Fact]
    public void ActivateAndDeactivate_ToggleVisibilityCorrectly()
    {
        var entity = ChurchMinistry.Create(
            ministryId: MinistryId,
            name: "Oración Congregacional",
            slug: "oracion-congregacional",
            scheduleHint: "Miércoles · 7:00 PM",
            description: "Tiempo de intercesión comunitaria.",
            imageUrl: "/images/landing/community/16-silueta-luz-adoracion.webp",
            isActive: true);

        Assert.True(entity.IsActive);

        entity.Deactivate();
        Assert.False(entity.IsActive);

        entity.Activate();
        Assert.True(entity.IsActive);
    }

    [Fact]
    public void SetDisplayOrder_NegativeValue_ThrowsDomainException()
    {
        var entity = ChurchMinistry.Create(
            ministryId: MinistryId,
            name: "Ministerio de Varones",
            slug: "ministerio-de-varones",
            scheduleHint: "Viernes · 7:00 PM",
            description: "Formación bíblica y compañerismo.",
            imageUrl: "/images/landing/community/15-biblia-pulpito-coliseo.webp");

        var ex = Assert.Throws<DomainException>(() => entity.SetDisplayOrder(-1));
        Assert.Equal("Ministries.InvalidDisplayOrder", ex.Code);
    }

    [Fact]
    public void Create_WithMissingRequiredFields_ThrowsDomainException()
    {
        var nameEx = Assert.Throws<DomainException>(() => ChurchMinistry.Create(
            ministryId: MinistryId,
            name: "   ",
            slug: "valido",
            scheduleHint: "Domingos · 8:00 AM",
            description: "Descripción válida.",
            imageUrl: "/images/uploads/ministries/test.webp"));
        Assert.Equal("Ministries.NameRequired", nameEx.Code);

        var scheduleEx = Assert.Throws<DomainException>(() => ChurchMinistry.Create(
            ministryId: MinistryId,
            name: "Nombre válido",
            slug: "valido",
            scheduleHint: "   ",
            description: "Descripción válida.",
            imageUrl: "/images/uploads/ministries/test.webp"));
        Assert.Equal("Ministries.ScheduleHintRequired", scheduleEx.Code);
    }

    [Fact]
    public void Create_WithMultipleGalleryImages_SyncsPrimaryCoverAndPreservesOrder()
    {
        MinistryGalleryImage[] gallery =
        [
            new("/images/uploads/ministries/2026/12/foto-1.webp", "Primera foto", "center top"),
            new("/images/uploads/ministries/2026/12/foto-2.webp", "", ""),
            new("/images/uploads/ministries/2026/12/foto-3.webp", "Tercera foto", "center bottom")
        ];

        var entity = ChurchMinistry.Create(
            ministryId: MinistryId,
            name: "Ministerio de Jóvenes",
            slug: "ministerio-de-jovenes",
            scheduleHint: "Sábados · 3:00 PM",
            description: "Encuentros juveniles.",
            imageUrl: "/images/ignored.webp",
            galleryImages: gallery);

        var stored = entity.GetGalleryImages();
        Assert.Equal(3, stored.Count);
        Assert.Equal("/images/uploads/ministries/2026/12/foto-1.webp", entity.ImageUrl);
        Assert.Equal("Primera foto", entity.ImageAlt);
        Assert.Equal("center top", entity.ImagePosition);
        Assert.Equal("Ministerio de Jóvenes", stored[1].ImageAlt);
        Assert.Equal(ChurchMinistry.DefaultImagePosition, stored[1].ImagePosition);
    }

    [Fact]
    public void Create_WithMoreThanMaxGalleryImages_ThrowsDomainException()
    {
        var tooMany = Enumerable.Range(1, ChurchMinistry.MaxGalleryImages + 1)
            .Select(i => new MinistryGalleryImage($"/images/uploads/ministries/foto-{i}.webp", $"Foto {i}", "center center"))
            .ToList();

        var ex = Assert.Throws<DomainException>(() => ChurchMinistry.Create(
            ministryId: MinistryId,
            name: "Ministerio",
            slug: "ministerio",
            scheduleHint: "Domingos",
            description: "Descripción.",
            imageUrl: "/images/uploads/ministries/foto-1.webp",
            galleryImages: tooMany));

        Assert.Equal("Ministries.TooManyGalleryImages", ex.Code);
    }
}
