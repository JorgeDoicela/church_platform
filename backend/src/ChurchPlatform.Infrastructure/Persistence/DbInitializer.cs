using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Communications;
using ChurchPlatform.Domain.Donations;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Domain.Ministries;
using Microsoft.EntityFrameworkCore;
using Microsoft.Extensions.Logging;

namespace ChurchPlatform.Infrastructure.Persistence;

public sealed record BootstrapAdminSeed(
    string Email,
    string Password,
    string? FullName = null,
    string? Username = null);

public sealed class DbInitializer(
    ApplicationDbContext dbContext,
    IPasswordHasher passwordHasher,
    ILogger<DbInitializer> logger)
{
    public Task SeedAsync(
        string? bootstrapAdminEmail,
        string? bootstrapAdminPassword,
        CancellationToken cancellationToken = default)
    {
        IReadOnlyList<BootstrapAdminSeed> admins =
            !string.IsNullOrWhiteSpace(bootstrapAdminEmail) && !string.IsNullOrWhiteSpace(bootstrapAdminPassword)
                ? [new BootstrapAdminSeed(bootstrapAdminEmail, bootstrapAdminPassword)]
                : [];

        return SeedAsync(admins, cancellationToken);
    }

    public async Task SeedAsync(
        IEnumerable<BootstrapAdminSeed> bootstrapAdmins,
        CancellationToken cancellationToken = default)
    {
        var existingPermissions = await dbContext.Permissions
            .ToDictionaryAsync(p => p.Code, cancellationToken);

        foreach (var (code, module, description) in Permissions.All())
        {
            if (!existingPermissions.ContainsKey(code))
            {
                var permission = Permission.Create(code, module, description);
                await dbContext.Permissions.AddAsync(permission, cancellationToken);
                existingPermissions[code] = permission;
            }
        }

        var commsMinistry = await dbContext.Ministries
            .FirstOrDefaultAsync(m => m.Code == "communications", cancellationToken);

        if (commsMinistry is null)
        {
            commsMinistry = Ministry.Create(
                "communications",
                "Communications",
                "Communications projects, broadcasting, sermons, schedules and team coordination.");
            await dbContext.Ministries.AddAsync(commsMinistry, cancellationToken);
        }

        var leaderRole = await dbContext.Roles
            .Include(r => r.RolePermissions)
            .FirstOrDefaultAsync(r => r.Name == "Communications Leader", cancellationToken);

        if (leaderRole is null)
        {
            leaderRole = Role.Create("Communications Leader", "Full operational access to Communications ministry.", isSystemRole: true);
            await dbContext.Roles.AddAsync(leaderRole, cancellationToken);
        }

        foreach (var perm in existingPermissions.Values.Where(p => p.Module is "Communications" or "Broadcasting" or "Sermons" or "Schedules" or "Events" or "Ministries"))
        {
            leaderRole.GrantPermission(perm.Id);
        }

        var volunteerRole = await dbContext.Roles
            .Include(r => r.RolePermissions)
            .FirstOrDefaultAsync(r => r.Name == "Communications Volunteer", cancellationToken);

        if (volunteerRole is null)
        {
            volunteerRole = Role.Create("Communications Volunteer", "Read and task coordination access.", isSystemRole: true);
            await dbContext.Roles.AddAsync(volunteerRole, cancellationToken);
        }

        string[] volunteerPermCodes =
        [
            Permissions.Communications.ProjectsRead,
            Permissions.Communications.TasksRead,
            Permissions.Communications.TasksManage,
            Permissions.Broadcasting.LivesRead,
            Permissions.Broadcasting.AnalyticsRead,
            Permissions.Sermons.CatalogRead,
            Permissions.Schedules.CatalogRead,
            Permissions.Events.CatalogRead,
            Permissions.Ministries.CatalogRead
        ];

        foreach (var code in volunteerPermCodes)
        {
            if (existingPermissions.TryGetValue(code, out var perm))
            {
                volunteerRole.GrantPermission(perm.Id);
            }
        }

        var treasuryMinistry = await dbContext.Ministries
            .FirstOrDefaultAsync(m => m.Code == "treasury", cancellationToken);

        if (treasuryMinistry is null)
        {
            treasuryMinistry = Ministry.Create(
                "treasury",
                "Tesorería",
                "Treasury, donation channels, offering funds and financial transparency.");
            await dbContext.Ministries.AddAsync(treasuryMinistry, cancellationToken);
        }

        var treasuryLeaderRole = await dbContext.Roles
            .Include(r => r.RolePermissions)
            .FirstOrDefaultAsync(r => r.Name == "Treasury Leader", cancellationToken);

        if (treasuryLeaderRole is null)
        {
            treasuryLeaderRole = Role.Create(
                "Treasury Leader",
                "Full operational access to Treasury and Donations management.",
                isSystemRole: true);
            await dbContext.Roles.AddAsync(treasuryLeaderRole, cancellationToken);
        }

        foreach (var perm in existingPermissions.Values.Where(p => p.Module == "Donations"))
        {
            treasuryLeaderRole.GrantPermission(perm.Id);
        }

        var treasuryViewerRole = await dbContext.Roles
            .Include(r => r.RolePermissions)
            .FirstOrDefaultAsync(r => r.Name == "Treasury Viewer", cancellationToken);

        if (treasuryViewerRole is null)
        {
            treasuryViewerRole = Role.Create(
                "Treasury Viewer",
                "Read-only access to Treasury and Donations catalog.",
                isSystemRole: true);
            await dbContext.Roles.AddAsync(treasuryViewerRole, cancellationToken);
        }

        if (existingPermissions.TryGetValue(Permissions.Donations.CatalogRead, out var donationsReadPerm))
        {
            treasuryViewerRole.GrantPermission(donationsReadPerm.Id);
        }

        foreach (var seed in bootstrapAdmins)
        {
            if (string.IsNullOrWhiteSpace(seed.Email) || string.IsNullOrWhiteSpace(seed.Password))
            {
                continue;
            }

            var normalizedEmail = seed.Email.Trim().ToLowerInvariant();
            var existingUser = await dbContext.Users
                .Include(u => u.MinistryRoles)
                .FirstOrDefaultAsync(u => u.Email == normalizedEmail, cancellationToken);

            if (existingUser is null)
            {
                var displayName = string.IsNullOrWhiteSpace(seed.FullName)
                    ? "Platform Administrator"
                    : seed.FullName.Trim();

                var admin = User.Create(
                    normalizedEmail,
                    displayName,
                    passwordHasher.Hash(seed.Password),
                    isSuperAdmin: true,
                    username: seed.Username);

                admin.AssignRole(leaderRole.Id, commsMinistry.Id);
                admin.AssignRole(treasuryLeaderRole.Id, treasuryMinistry.Id);
                await dbContext.Users.AddAsync(admin, cancellationToken);
                logger.LogInformation("Bootstrap super administrator account created for {Email}.", normalizedEmail);
            }
            else
            {
                existingUser.AssignRole(leaderRole.Id, commsMinistry.Id);
                existingUser.AssignRole(treasuryLeaderRole.Id, treasuryMinistry.Id);
            }
        }

        var existingSuperAdmins = await dbContext.Users
            .Include(u => u.MinistryRoles)
            .Where(u => u.IsSuperAdmin)
            .ToListAsync(cancellationToken);

        foreach (var superAdmin in existingSuperAdmins)
        {
            superAdmin.AssignRole(leaderRole.Id, commsMinistry.Id);
            superAdmin.AssignRole(treasuryLeaderRole.Id, treasuryMinistry.Id);
        }

        var hasFeaturedQuote = await dbContext.FeaturedQuotes
            .AnyAsync(q => q.MinistryId == commsMinistry.Id, cancellationToken);

        if (!hasFeaturedQuote)
        {
            var defaultQuote = FeaturedQuote.Create(
                commsMinistry.Id,
                "Gracia que preserva.",
                "La misma gracia de Dios que nos trajo a Su presencia es la gracia que nos mantiene en Su presencia y nos preserva hasta el final.",
                "Enseñanza Dominical",
                isActive: true);
            await dbContext.FeaturedQuotes.AddAsync(defaultQuote, cancellationToken);
        }

        var hasDonationFunds = await dbContext.DonationFunds.AnyAsync(cancellationToken);
        if (!hasDonationFunds)
        {
            DonationFund[] defaultFunds =
            [
                DonationFund.Create(
                    treasuryMinistry.Id,
                    "Diezmos y Ofrendas Generales",
                    "diezmos-y-ofrendas-generales",
                    "Sostenimiento continuo de la iglesia local, enseñanza bíblica, reuniones semanales y cuidado pastoral.",
                    "2 Corintios 9:7",
                    "DIEZMO / OFRENDA",
                    isActive: true,
                    displayOrder: 0),
                DonationFund.Create(
                    treasuryMinistry.Id,
                    "Misiones y Evangelismo",
                    "misiones-y-evangelismo",
                    "Apoyo a obreros, plantación de iglesias y proyectos evangelísticos en Quito y el Ecuador.",
                    "Mateo 28:19-20",
                    "MISIONES",
                    isActive: true,
                    displayOrder: 1),
                DonationFund.Create(
                    treasuryMinistry.Id,
                    "Acción Social y Diaconía",
                    "accion-social-y-diaconia",
                    "Asistencia práctica y acompañamiento a familias de la congregación y la comunidad en necesidad.",
                    "Gálatas 6:10",
                    "DIACONIA",
                    isActive: true,
                    displayOrder: 2)
            ];

            await dbContext.DonationFunds.AddRangeAsync(defaultFunds, cancellationToken);
            logger.LogInformation("Seeded {Count} default donation funds for treasury ministry.", defaultFunds.Length);
        }

        var hasChurchMinistries = await dbContext.ChurchMinistries.AnyAsync(cancellationToken);
        if (!hasChurchMinistries)
        {
            ChurchMinistry[] defaultMinistries =
            [
                ChurchMinistry.Create(
                    commsMinistry.Id,
                    "Cultos Dominicales y Enseñanza",
                    "cultos-dominicales-y-ensenanza",
                    "Domingos · 8:00 AM y 11:00 AM",
                    "Dos reuniones semanales de adoración congregacional, lectura bíblica y predicación expositiva abiertas a toda la familia.",
                    "/images/landing/community/03-auditorio-adoracion-amplio.webp",
                    "Congregación reunida en adoración dominical",
                    "center center",
                    isActive: true,
                    displayOrder: 1),
                ChurchMinistry.Create(
                    commsMinistry.Id,
                    "Oración Congregacional",
                    "oracion-congregacional",
                    "Lunes (Zoom) · Miércoles (Presencial)",
                    "Tiempos dedicados a interceder juntos por las familias de la iglesia, las necesidades de la comunidad y la obra misionera.",
                    "/images/landing/community/16-silueta-luz-adoracion.webp",
                    "Tiempo de oración y adoración en la iglesia",
                    "center center",
                    isActive: true,
                    displayOrder: 2),
                ChurchMinistry.Create(
                    commsMinistry.Id,
                    "Ministerio de Mujeres",
                    "ministerio-de-mujeres",
                    "Viernes · 6:30 PM",
                    "Espacio de estudio bíblico, discipulado y aliento mutuo para mujeres en cada etapa de la vida.",
                    "/images/landing/community/14-salon-luces-comunion.webp",
                    "Espacio de comunión y estudio bíblico para mujeres",
                    "center center",
                    isActive: true,
                    displayOrder: 3),
                ChurchMinistry.Create(
                    commsMinistry.Id,
                    "Ministerio de Varones",
                    "ministerio-de-varones",
                    "Viernes · 7:00 PM",
                    "Formación bíblica y compañerismo enfocados en el liderazgo siervo en el hogar, el trabajo y la iglesia local.",
                    "/images/landing/community/15-biblia-pulpito-coliseo.webp",
                    "Estudio de las Escrituras y formación bíblica",
                    "center center",
                    isActive: true,
                    displayOrder: 4),
                ChurchMinistry.Create(
                    commsMinistry.Id,
                    "Ministerio de Jóvenes",
                    "ministerio-de-jovenes",
                    "Sábados · 3:00 PM",
                    "Encuentros juveniles centrados en las Escrituras, amistades saludables y servicio práctico en la congregación.",
                    "/images/landing/community/13-coliseo-adoracion-espaldas.webp",
                    "Jóvenes participando en adoración y compañerismo",
                    "center center",
                    isActive: true,
                    displayOrder: 5),
                ChurchMinistry.Create(
                    commsMinistry.Id,
                    "Ministerio de Danza y Teatro",
                    "ministerio-de-danza-y-teatro",
                    "Ensayos y presentaciones · Consultar horario",
                    "Expresión artística y escénica al servicio del Evangelio, comunicando verdades bíblicas en cultos especiales y actividades de la congregación.",
                    "/images/landing/community/10-comunion-circulo-fachada.webp",
                    "Comunidad y servicio artístico en la Iglesia Bautista Soberano Señor",
                    "center center",
                    isActive: true,
                    displayOrder: 6),
                ChurchMinistry.Create(
                    commsMinistry.Id,
                    "Comunicaciones y Transmisiones",
                    "comunicaciones-y-transmisiones",
                    "Servicio semanal y digital",
                    "Equipo de voluntarios que hace posible las transmisiones en vivo, el archivo de sermones y los recursos digitales de IBSS.",
                    "/images/landing/community/07-auditorio-soberano-senor.webp",
                    "Auditorio durante transmisión y servicio dominical",
                    "center center",
                    isActive: true,
                    displayOrder: 7)
            ];

            await dbContext.ChurchMinistries.AddRangeAsync(defaultMinistries, cancellationToken);
            logger.LogInformation("Seeded {Count} default church ministries for communications ministry.", defaultMinistries.Length);
        }

        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
