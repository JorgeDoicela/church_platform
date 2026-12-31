using ChurchPlatform.Domain.Common;
using ChurchPlatform.Domain.Pastoral;

namespace ChurchPlatform.Domain.UnitTests;

public sealed class PastoralDomainTests
{
    [Fact]
    public void CareGuide_Create_NormalizesSlugFromAccentedTitle()
    {
        var guide = CareGuide.Create(
            Guid.NewGuid(),
            slug: null,
            title: "¿Cómo ser salvo en Cristo Jesús?",
            subtitle: "El mensaje del Evangelio",
            category: CareGuideCategory.Salvation,
            summary: "Resumen bíblico del Evangelio.",
            contentMarkdown: "## Salvación por gracia",
            anchorScripturesJson: "[]",
            guidedPrayer: "Señor Jesús...",
            relatedSermonIdsJson: "[]",
            isFeatured: true,
            isCrisisTopic: false,
            status: CareGuideStatus.Published,
            displayOrder: 0);

        Assert.Equal("como-ser-salvo-en-cristo-jesus", guide.Slug);
        Assert.True(guide.IsFeatured);
        Assert.False(guide.IsCrisisTopic);
    }

    [Fact]
    public void CareRequest_Create_UrgentSupportAutomaticallyElevatesUrgencyToHigh()
    {
        var request = CareRequest.Create(
            Guid.NewGuid(),
            CareRequestType.UrgentSupport,
            topicSlug: "cuando-atraviesas-depresion",
            requesterName: "Ana",
            isAnonymous: false,
            preferredContactMethod: ContactPreference.WhatsApp,
            contactValue: "0991234567",
            message: "Estoy pasando por una semana muy difícil y necesito oración y consejo.",
            urgencyLevel: CareRequestUrgency.Normal);

        Assert.Equal(CareRequestUrgency.High, request.UrgencyLevel);
        Assert.Equal(CareRequestStatus.Pending, request.Status);
        Assert.False(request.IsAnonymous);
        Assert.Equal("Ana", request.RequesterName);
    }

    [Fact]
    public void CareRequest_Create_AnonymousClearsNameAndContactPreference()
    {
        var request = CareRequest.Create(
            Guid.NewGuid(),
            CareRequestType.PrayerRequest,
            topicSlug: null,
            requesterName: "Carlos",
            isAnonymous: true,
            preferredContactMethod: ContactPreference.Email,
            contactValue: "carlos@ejemplo.com",
            message: "Por favor oren por la paz en mi hogar esta semana.",
            urgencyLevel: CareRequestUrgency.Normal);

        Assert.True(request.IsAnonymous);
        Assert.Null(request.RequesterName);
        Assert.Equal(ContactPreference.None, request.PreferredContactMethod);
        Assert.Null(request.ContactValue);
    }

    [Fact]
    public void CareRequest_Create_ThrowsWhenContactMethodRequiresValue()
    {
        Assert.Throws<DomainException>(() =>
            CareRequest.Create(
                Guid.NewGuid(),
                CareRequestType.PastoralCounseling,
                topicSlug: null,
                requesterName: "María",
                isAnonymous: false,
                preferredContactMethod: ContactPreference.Email,
                contactValue: "   ",
                message: "Quisiera agendar una conversación con el pastor.",
                urgencyLevel: CareRequestUrgency.Normal));
    }

    [Fact]
    public void CareRequest_UpdateTracking_SetsStatusNotesAndReviewedTimestamp()
    {
        var request = CareRequest.Create(
            Guid.NewGuid(),
            CareRequestType.SalvationDecision,
            topicSlug: "como-ser-salvo",
            requesterName: "David",
            isAnonymous: false,
            preferredContactMethod: ContactPreference.InPerson,
            contactValue: null,
            message: "Hoy leí la guía de cómo ser salvo y quiero conversar el domingo.",
            urgencyLevel: CareRequestUrgency.Normal);

        var pastorId = Guid.NewGuid();
        var now = DateTimeOffset.UtcNow;

        request.UpdateTracking(CareRequestStatus.Contacted, pastorId, "Acordamos conversar el domingo tras el culto.", now);

        Assert.Equal(CareRequestStatus.Contacted, request.Status);
        Assert.Equal(pastorId, request.AssignedUserId);
        Assert.Equal("Acordamos conversar el domingo tras el culto.", request.InternalNotes);
        Assert.Equal(now, request.ReviewedAtUtc);
    }
}
