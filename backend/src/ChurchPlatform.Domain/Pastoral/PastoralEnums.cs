namespace ChurchPlatform.Domain.Pastoral;

public enum CareGuideCategory
{
    Salvation = 0,
    Depression = 1,
    Anxiety = 2,
    Grief = 3,
    Loneliness = 4,
    Forgiveness = 5,
    Family = 6,
    FaithDoubts = 7,
    General = 8
}

public enum CareGuideStatus
{
    Draft = 0,
    Published = 1,
    Archived = 2
}

public enum CareRequestType
{
    PrayerRequest = 0,
    PastoralCounseling = 1,
    SalvationDecision = 2,
    UrgentSupport = 3
}

public enum CareRequestUrgency
{
    Normal = 0,
    High = 1
}

public enum CareRequestStatus
{
    Pending = 0,
    InReview = 1,
    Contacted = 2,
    Prayed = 3,
    Closed = 4
}

public enum ContactPreference
{
    None = 0,
    Email = 1,
    Phone = 2,
    WhatsApp = 3,
    InPerson = 4
}

public enum CareVideoPlatform
{
    YouTube = 0,
    YouTubeShorts = 1,
    TikTok = 2,
    Instagram = 3,
    Facebook = 4,
    Vimeo = 5,
    Other = 6
}
