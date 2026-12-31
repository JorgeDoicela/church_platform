namespace ChurchPlatform.Domain.Identity;

public static class Permissions
{
    public static class Identity
    {
        public const string UsersRead = "identity:users:read";
        public const string UsersManage = "identity:users:manage";
        public const string RolesManage = "identity:roles:manage";
        public const string MinistriesManage = "identity:ministries:manage";
    }

    public static class Communications
    {
        public const string ProjectsRead = "communications:projects:read";
        public const string ProjectsManage = "communications:projects:manage";
        public const string TasksRead = "communications:tasks:read";
        public const string TasksManage = "communications:tasks:manage";
    }

    public static class Broadcasting
    {
        public const string LivesRead = "broadcasting:lives:read";
        public const string LivesManage = "broadcasting:lives:manage";
        public const string LivesDelete = "broadcasting:lives:delete";
        public const string AnalyticsRead = "broadcasting:analytics:read";
        public const string AnalyticsRecordManual = "broadcasting:analytics:record_manual";
        public const string PrayersRead = "broadcasting:prayers:read";
        public const string PrayersManage = "broadcasting:prayers:manage";
    }

    public static class Sermons
    {
        public const string CatalogRead = "sermons:catalog:read";
        public const string CatalogManage = "sermons:catalog:manage";
        public const string CatalogDelete = "sermons:catalog:delete";
    }

    public static class Schedules
    {
        public const string CatalogRead = "schedules:catalog:read";
        public const string CatalogManage = "schedules:catalog:manage";
        public const string CatalogDelete = "schedules:catalog:delete";
    }

    public static class Events
    {
        public const string CatalogRead = "events:catalog:read";
        public const string CatalogManage = "events:catalog:manage";
        public const string CatalogDelete = "events:catalog:delete";
    }

    public static class Donations
    {
        public const string CatalogRead = "donations:catalog:read";
        public const string CatalogManage = "donations:catalog:manage";
        public const string CatalogDelete = "donations:catalog:delete";
    }

    public static class Ministries
    {
        public const string CatalogRead = "ministries:catalog:read";
        public const string CatalogManage = "ministries:catalog:manage";
        public const string CatalogDelete = "ministries:catalog:delete";
    }

    public static class Pastoral
    {
        public const string GuidesRead = "pastoral:guides:read";
        public const string GuidesManage = "pastoral:guides:manage";
        public const string GuidesDelete = "pastoral:guides:delete";
        public const string RequestsRead = "pastoral:requests:read";
        public const string RequestsManage = "pastoral:requests:manage";
        public const string RequestsDelete = "pastoral:requests:delete";
    }

    public static IReadOnlyList<(string Code, string Module, string Description)> All() =>
    [
        (Identity.UsersRead, "Identity", "View platform users"),
        (Identity.UsersManage, "Identity", "Create, update and deactivate users"),
        (Identity.RolesManage, "Identity", "Manage roles and permission assignments"),
        (Identity.MinistriesManage, "Identity", "Create and configure church ministries"),

        (Communications.ProjectsRead, "Communications", "View media projects and folders"),
        (Communications.ProjectsManage, "Communications", "Create, edit and archive media projects"),
        (Communications.TasksRead, "Communications", "View communications coordination tasks"),
        (Communications.TasksManage, "Communications", "Create, assign and update coordination tasks"),

        (Broadcasting.LivesRead, "Broadcasting", "View live broadcasts and archive"),
        (Broadcasting.LivesManage, "Broadcasting", "Create, schedule, edit and operate live broadcasts"),
        (Broadcasting.LivesDelete, "Broadcasting", "Delete draft or archived live broadcasts"),
        (Broadcasting.AnalyticsRead, "Broadcasting", "View broadcast analytics dashboards and export reports"),
        (Broadcasting.AnalyticsRecordManual, "Broadcasting", "Record manual end-of-stream platform metrics"),
        (Broadcasting.PrayersRead, "Broadcasting", "Read prayer requests submitted during live broadcasts"),
        (Broadcasting.PrayersManage, "Broadcasting", "Review and update live prayer request statuses"),

        (Sermons.CatalogRead, "Sermons", "View sermons catalog and series in the admin panel"),
        (Sermons.CatalogManage, "Sermons", "Create, edit, publish, feature and archive sermons and series"),
        (Sermons.CatalogDelete, "Sermons", "Delete sermons and sermon series"),

        (Schedules.CatalogRead, "Schedules", "View church service schedules in the admin panel"),
        (Schedules.CatalogManage, "Schedules", "Create, edit, reorder and toggle church service schedules"),
        (Schedules.CatalogDelete, "Schedules", "Delete church service schedules"),

        (Events.CatalogRead, "Events", "View church events and activities in the admin panel"),
        (Events.CatalogManage, "Events", "Create, edit, publish, cancel, reorder and upload covers for church events"),
        (Events.CatalogDelete, "Events", "Delete church events and activities"),

        (Donations.CatalogRead, "Donations", "View donation channels, offering funds and FAQs in the admin panel"),
        (Donations.CatalogManage, "Donations", "Create, edit, reorder, toggle donation channels, funds, FAQs and upload QR images"),
        (Donations.CatalogDelete, "Donations", "Delete donation channels, offering funds and FAQs"),

        (Ministries.CatalogRead, "Ministries", "View church ministries and weekly spaces in the admin panel"),
        (Ministries.CatalogManage, "Ministries", "Create, edit, reorder, toggle and upload WebP covers for church ministries"),
        (Ministries.CatalogDelete, "Ministries", "Delete church ministries and weekly spaces"),

        (Pastoral.GuidesRead, "Pastoral", "View pastoral care guides in the admin panel"),
        (Pastoral.GuidesManage, "Pastoral", "Create, edit, reorder and publish pastoral care guides"),
        (Pastoral.GuidesDelete, "Pastoral", "Delete pastoral care guides"),
        (Pastoral.RequestsRead, "Pastoral", "Read confidential prayer, salvation and counseling requests"),
        (Pastoral.RequestsManage, "Pastoral", "Update pastoral follow-up status, assignment and internal notes"),
        (Pastoral.RequestsDelete, "Pastoral", "Delete closed confidential pastoral requests")
    ];
}
