using ChurchPlatform.Application.Common.Interfaces;
using ChurchPlatform.Domain.Broadcasting;
using ChurchPlatform.Domain.Communications;
using ChurchPlatform.Domain.Donations;
using ChurchPlatform.Domain.Identity;
using ChurchPlatform.Domain.Ministries;
using ChurchPlatform.Domain.Pastoral;
using ChurchPlatform.Domain.Schedules;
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

        foreach (var perm in existingPermissions.Values.Where(p =>
            p.Module is "Communications" or "Broadcasting" or "Sermons" or "Schedules" or "Events" or "Ministries"
            || p.Code is Permissions.Pastoral.GuidesRead or Permissions.Pastoral.GuidesManage or Permissions.Pastoral.GuidesDelete))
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

        var pastoralMinistry = await dbContext.Ministries
            .FirstOrDefaultAsync(m => m.Code == "pastoral", cancellationToken);

        if (pastoralMinistry is null)
        {
            pastoralMinistry = Ministry.Create(
                "pastoral",
                "Cuidado Pastoral",
                "Acompañamiento pastoral, guías bíblicas de ayuda y solicitudes confidenciales de oración y consejería.");
            await dbContext.Ministries.AddAsync(pastoralMinistry, cancellationToken);
        }

        var pastoralLeaderRole = await dbContext.Roles
            .Include(r => r.RolePermissions)
            .FirstOrDefaultAsync(r => r.Name == "Pastoral Care Leader", cancellationToken);

        if (pastoralLeaderRole is null)
        {
            pastoralLeaderRole = Role.Create(
                "Pastoral Care Leader",
                "Acceso completo a guías de ayuda y solicitudes confidenciales de cuidado pastoral.",
                isSystemRole: true);
            await dbContext.Roles.AddAsync(pastoralLeaderRole, cancellationToken);
        }

        foreach (var perm in existingPermissions.Values.Where(p => p.Module == "Pastoral"))
        {
            pastoralLeaderRole.GrantPermission(perm.Id);
        }

        var pastoralCounselorRole = await dbContext.Roles
            .Include(r => r.RolePermissions)
            .FirstOrDefaultAsync(r => r.Name == "Pastoral Counselor", cancellationToken);

        if (pastoralCounselorRole is null)
        {
            pastoralCounselorRole = Role.Create(
                "Pastoral Counselor",
                "Lectura de guías y seguimiento confidencial de solicitudes pastorales.",
                isSystemRole: true);
            await dbContext.Roles.AddAsync(pastoralCounselorRole, cancellationToken);
        }

        string[] counselorPermCodes =
        [
            Permissions.Pastoral.GuidesRead,
            Permissions.Pastoral.RequestsRead,
            Permissions.Pastoral.RequestsManage
        ];

        foreach (var code in counselorPermCodes)
        {
            if (existingPermissions.TryGetValue(code, out var perm))
            {
                pastoralCounselorRole.GrantPermission(perm.Id);
            }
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
                admin.AssignRole(pastoralLeaderRole.Id, pastoralMinistry.Id);
                await dbContext.Users.AddAsync(admin, cancellationToken);
                logger.LogInformation("Bootstrap super administrator account created for {Email}.", normalizedEmail);
            }
            else
            {
                existingUser.AssignRole(leaderRole.Id, commsMinistry.Id);
                existingUser.AssignRole(treasuryLeaderRole.Id, treasuryMinistry.Id);
                existingUser.AssignRole(pastoralLeaderRole.Id, pastoralMinistry.Id);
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
            superAdmin.AssignRole(pastoralLeaderRole.Id, pastoralMinistry.Id);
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

        var hasCareGuides = await dbContext.CareGuides.AnyAsync(cancellationToken);
        if (!hasCareGuides)
        {
            CareGuide[] defaultCareGuides =
            [
                CareGuide.Create(
                    pastoralMinistry.Id,
                    "como-ser-salvo",
                    "¿Cómo ser salvo?",
                    "El mensaje del Evangelio y cómo comenzar una nueva vida en Cristo Jesús",
                    CareGuideCategory.Salvation,
                    "Descubre con claridad bíblica qué hizo Jesucristo por ti, qué significa el arrepentimiento y la fe, y cómo dar tus primeros pasos con Dios.",
                    """
                    ## La verdad más importante de tu vida

                    La Biblia enseña que Dios es santo, justo y lleno de amor. Fuimos creados para conocerle y vivir en comunión con Él, pero todos hemos pecado y nos hemos apartado de Su camino.

                    ### 1. Reconoce tu necesidad de Dios
                    Ninguna buena obra humana puede borrar el pecado ni ganar el favor de Dios por mérito propio. La Escritura declara que *todos pecaron y están destituidos de la gloria de Dios* (Romanos 3:23), y que *la paga del pecado es muerte, mas la dádiva de Dios es vida eterna en Cristo Jesús Señor nuestro* (Romanos 6:23).

                    ### 2. Comprende lo que Jesucristo hizo en la cruz
                    Por amor y pura gracia, Dios envió a Su Hijo Jesucristo. Él vivió una vida perfecta sin pecado, murió voluntariamente en la cruz cargando el castigo que nosotros merecíamos y resucitó al tercer día venciendo a la muerte.

                    ### 3. Arrepiéntete y confía únicamente en Cristo
                    La salvación no es una fórmula mágica ni una religión externa: es volverse a Dios en **arrepentimiento** (reconociendo tu pecado y el deseo sincero de seguirle) y depositar tu **fe** exclusivamente en Jesucristo como tu Señor y Salvador.

                    ### Primeros pasos después de creer
                    - **Habla con Dios cada día:** la oración es conversar con sinceridad con tu Padre celestial.
                    - **Lee la Biblia:** puedes comenzar leyendo el Evangelio de Juan.
                    - **Camina acompañado en una iglesia bíblica:** Dios diseñó la iglesia local para que crezcas, seas cuidado y aprendas las Escrituras junto a otros creyentes.

                    Si hoy has tomado una decisión por Cristo o tienes preguntas sobre la salvación, nos encantaría conversar contigo y regalarte acompañamiento pastoral.
                    """,
                    """[{"reference":"Juan 3:16","text":"Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna."},{"reference":"Romanos 10:9","text":"Que si confesares con tu boca que Jesús es el Señor, y creyeres en tu corazón que Dios le levantó de los muertos, serás salvo."},{"reference":"Efesios 2:8-9","text":"Porque por gracia sois salvos por medio de la fe; y esto no de vosotros, pues es don de Dios; no por obras, para que nadie se gloríe."}]""",
                    "Señor Jesús, reconozco delante de ti que soy pecador y que no puedo salvarme por mis propias fuerzas. Creo que moriste en la cruz por mis pecados y resucitaste para darme vida eterna. Hoy me arrepiento y confío únicamente en ti como mi Salvador y Señor. Enséñame a caminar contigo desde hoy. Amén.",
                    "[]",
                    isFeatured: true,
                    isCrisisTopic: false,
                    CareGuideStatus.Published,
                    displayOrder: 0),
                CareGuide.Create(
                    pastoralMinistry.Id,
                    "cuando-atraviesas-depresion",
                    "Cuando atraviesas depresión o tristeza profunda",
                    "No estás solo en la oscuridad: consuelo bíblico y pasos honestos para hoy",
                    CareGuideCategory.Depression,
                    "Si sientes un peso constante, agotamiento emocional o falta de fuerzas para continuar, aquí encontrarás palabras de verdad bíblica y un espacio confidencial para pedir ayuda.",
                    """
                    ## Dios no se aparta cuando te faltan las fuerzas

                    Atravesar depresión o una tristeza profunda no significa que Dios te haya abandonado ni que tu vida haya perdido valor. A lo largo de las Escrituras, hombres fieles como David, Elías y Jeremías conocieron noches de profundo abatimiento y derramaron su alma con total honestidad delante de Dios.

                    ### 1. Puedes hablar con Dios tal como estás
                    No necesitas fingir fortaleza para acercarte a Él. Los Salmos nos muestran que Dios recibe nuestras lágrimas, preguntas y cansancio con compasión: *Cercano está Jehová a los quebrantados de corazón; y salva a los contritos de espíritu* (Salmo 34:18).

                    ### 2. No cargues esto en silencio
                    El aislamiento profundiza el dolor. Dar un paso pequeño hoy —compartir lo que sientes con un pastor, un familiar de confianza o un profesional de la salud— es un acto de valentía y sabiduría, no de debilidad.

                    ### 3. Pasos pequeños para hoy
                    - **Un día a la vez:** no intentes resolver todo el mes hoy; concéntrate en el paso que tienes delante.
                    - **Aférrate a la verdad, no solo a la emoción:** tus sentimientos son reales y duelen, pero no definen la verdad de quién eres ni el amor de Dios hacia ti.
                    - **Busca acompañamiento integral:** el cuidado espiritual, la oración y el apoyo médico o psicológico profesional se complementan para cuidar tu vida.

                    Nuestro equipo pastoral está disponible para escucharte, orar contigo y acompañarte con total confidencialidad.
                    """,
                    """[{"reference":"Salmo 34:18","text":"Cercano está Jehová a los quebrantados de corazón; y salva a los contritos de espíritu."},{"reference":"Mateo 11:28","text":"Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar."},{"reference":"Isaías 41:10","text":"No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo; siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia."}]""",
                    "Señor, hoy vengo delante de ti sin fuerzas y con el corazón pesado. Tú conoces exactamente lo que estoy sintiendo aunque me cueste ponerlo en palabras. Te pido que sostengas mi mente y mi corazón, que me des luz para dar el siguiente paso y me rodees de personas que puedan acompañarme. Amén.",
                    "[]",
                    isFeatured: false,
                    isCrisisTopic: true,
                    CareGuideStatus.Published,
                    displayOrder: 1),
                CareGuide.Create(
                    pastoralMinistry.Id,
                    "paz-en-medio-de-la-ansiedad",
                    "Paz en medio de la ansiedad y el temor",
                    "Cómo entregar tus preocupaciones a un Dios soberano que cuida de ti",
                    CareGuideCategory.Anxiety,
                    "Cuando la mente no descansa y el futuro genera angustia, las Escrituras nos invitan a descansar en el cuidado fiel de Dios.",
                    """
                    ## Cuando el corazón se acelera y el futuro abruma

                    La ansiedad suele aparecer cuando intentamos cargar solos el control de situaciones que nos superan: salud, economía, familia o decisiones importantes. La Biblia no minimiza esa lucha; nos dirige hacia Quien sí tiene el control absoluto.

                    ### 1. Cambia la preocupación solitaria por oración concreta
                    En Filipenses 4:6-7, Dios nos invita a presentarle con nombre propio aquello que nos inquieta. La paz de Dios no siempre elimina el problema al instante, pero guarda el corazón y los pensamientos en Cristo.

                    ### 2. Recuerda el carácter de tu Padre celestial
                    Jesús nos recuerda en Mateo 6 que nuestro Padre conoce lo que necesitamos antes de que se lo pidamos. Su soberanía significa que nada en tu vida ocurre fuera de Su mirada y Su cuidado.

                    ### 3. Prácticas sencillas para hoy
                    - Escribe en una hoja aquello que te preocupa y entrégalo en oración punto por punto.
                    - Lee en voz alta el Salmo 23 o el Salmo 46 con calma.
                    - Comparte tu carga con alguien de la iglesia para que ore contigo esta semana.
                    """,
                    """[{"reference":"Filipenses 4:6-7","text":"Por nada estéis afanosos, sino sean conocidas vuestras peticiones delante de Dios en toda oración y ruego, con acción de gracias. Y la paz de Dios, que sobrepasa todo entendimiento, guardará vuestros corazones y vuestros pensamientos en Cristo Jesús."},{"reference":"1 Pedro 5:7","text":"Echando toda vuestra ansiedad sobre él, porque él tiene cuidado de vosotros."}]""",
                    "Padre celestial, reconozco que mi mente está inquieta y llena de temor. Entrego en tus manos las situaciones que no puedo controlar. Guarda mi corazón y mis pensamientos con tu paz, y ayúdame a confiar en tu cuidado hoy. Amén.",
                    "[]",
                    isFeatured: false,
                    isCrisisTopic: false,
                    CareGuideStatus.Published,
                    displayOrder: 2),
                CareGuide.Create(
                    pastoralMinistry.Id,
                    "consuelo-en-el-duelo",
                    "Consuelo en el duelo y la pérdida",
                    "Caminando por el valle de sombra con la esperanza viva en Cristo",
                    CareGuideCategory.Grief,
                    "Ante la pérdida de un ser querido o una etapa dolorosa, Dios acompaña tu llanto con ternura y esperanza firme.",
                    """
                    ## El llanto no es falta de fe

                    Ante la tumba de su amigo Lázaro, *Jesús lloró* (Juan 11:35). Incluso sabiendo que estaba a punto de resucitarlo, el Señor compartió el dolor real de la pérdida. Tu tristeza es natural y merece tiempo, respeto y compañía.

                    ### 1. Date permiso de lamentar delante de Dios
                    El duelo no sigue un calendario rígido. Hay días más llevaderos y días en los que el recuerdo duele con fuerza. Dios no te apura; Él camina contigo en el valle de sombra.

                    ### 2. La esperanza que sostiene al creyente
                    En Cristo, la muerte no tiene la última palabra. El Evangelio nos ofrece una esperanza segura en la resurrección y en el día en que Dios enjugará toda lágrima.

                    ### 3. Permítenos acompañarte
                    No tienes que atravesar el luto en soledad. Puedes dejarnos tu petición de oración o solicitar una visita o conversación pastoral cuando te sientas listo.
                    """,
                    """[{"reference":"Salmo 23:4","text":"Aunque ande en valle de sombra de muerte, no temeré mal alguno, porque tú estarás conmigo; tu vara y tu cayado me infundirán aliento."},{"reference":"2 Corintios 1:3-4","text":"Bendito sea el Dios y Padre de nuestro Señor Jesucristo, Padre de misericordias y Dios de toda consolación, el cual nos consuela en todas nuestras tribulaciones."}]""",
                    "Señor, Dios de toda consolación, tú conoces el vacío y el dolor que deja esta pérdida. Te pido que abraces mi corazón y el de mi familia, que nos sostengas en cada recuerdo y nos renueves con la esperanza que tenemos en Jesucristo. Amén.",
                    "[]",
                    isFeatured: false,
                    isCrisisTopic: false,
                    CareGuideStatus.Published,
                    displayOrder: 3)
            ];

            await dbContext.CareGuides.AddRangeAsync(defaultCareGuides, cancellationToken);
            logger.LogInformation("Seeded {Count} default pastoral care guides.", defaultCareGuides.Length);
        }

        var hasScriptureTopics = await dbContext.ScriptureTopics.AnyAsync(cancellationToken);
        if (!hasScriptureTopics)
        {
            var seededTopics = PastoralScripturesSeedData.Build(pastoralMinistry.Id);
            foreach (var (topic, cards) in seededTopics)
            {
                await dbContext.ScriptureTopics.AddAsync(topic, cancellationToken);
                await dbContext.ScriptureCards.AddRangeAsync(cards, cancellationToken);
            }

            logger.LogInformation("Seeded {Count} default pastoral scripture topics with 3D reflection cards.", seededTopics.Count);
        }

        var hasCareVideos = await dbContext.CareVideos.AnyAsync(cancellationToken);
        if (!hasCareVideos)
        {
            CareVideo[] defaultCareVideos =
            [
                CareVideo.Create(
                    pastoralMinistry.Id,
                    "Esperanza y salvación en Cristo Jesús",
                    "Mensaje expositivo de nuestra iglesia sobre la gracia de Dios, el perdón y la nueva vida en Cristo.",
                    CareGuideCategory.Salvation,
                    "como-ser-salvo",
                    "https://www.youtube.com/live/JBRxrAfZM9Y",
                    isVerticalOverride: false,
                    thumbnailUrl: null,
                    speakerName: "Pastor Adrián Muñoz",
                    durationLabel: "YouTube",
                    isFeatured: true,
                    isActive: true,
                    displayOrder: 0),
                CareVideo.Create(
                    pastoralMinistry.Id,
                    "Aliento en medio de las pruebas",
                    "Palabra bíblica para recordar la fidelidad de Dios cuando atraviesas tristeza, cansancio o momentos difíciles.",
                    CareGuideCategory.Depression,
                    "cuando-atraviesas-depresion",
                    "https://www.youtube.com/live/J2pc6Aar_eY",
                    isVerticalOverride: false,
                    thumbnailUrl: null,
                    speakerName: "Pastor Adrián Muñoz",
                    durationLabel: "YouTube",
                    isFeatured: false,
                    isActive: true,
                    displayOrder: 1),
                CareVideo.Create(
                    pastoralMinistry.Id,
                    "Paz de Dios para tu semana",
                    "Reflexión compartida en nuestra página oficial de Facebook para entregar tus preocupaciones al Señor.",
                    CareGuideCategory.Anxiety,
                    "paz-en-medio-de-la-ansiedad",
                    "https://www.facebook.com/IBSoberanoSenor/videos/1659206855952429/",
                    isVerticalOverride: false,
                    thumbnailUrl: "/images/landing/community/12-biblia-pulpito-adoracion.webp",
                    speakerName: "Iglesia Bautista Soberano Señor",
                    durationLabel: "Facebook",
                    isFeatured: false,
                    isActive: true,
                    displayOrder: 2)
            ];

            await dbContext.CareVideos.AddRangeAsync(defaultCareVideos, cancellationToken);
            logger.LogInformation("Seeded {Count} default pastoral care videos.", defaultCareVideos.Length);
        }

        var hasLiveChannels = await dbContext.LiveChannels.AnyAsync(cancellationToken);
        if (!hasLiveChannels)
        {
            LiveChannel[] defaultChannels =
            [
                LiveChannel.Create(commsMinistry.Id, LivePlatform.YouTube, "YouTube", "https://www.youtube.com/@ibss-ecuador/live", isActive: true, displayOrder: 1),
                LiveChannel.Create(commsMinistry.Id, LivePlatform.Facebook, "Facebook", "https://www.facebook.com/IBSoberanoSenor/live", isActive: true, displayOrder: 2),
                LiveChannel.Create(commsMinistry.Id, LivePlatform.TikTok, "TikTok", "https://www.tiktok.com/@ibss_ecuador", isActive: true, displayOrder: 3)
            ];

            await dbContext.LiveChannels.AddRangeAsync(defaultChannels, cancellationToken);
            logger.LogInformation("Seeded {Count} default official live channels.", defaultChannels.Length);
        }

        var hasSchedules = await dbContext.ServiceSchedules.AnyAsync(cancellationToken);
        if (!hasSchedules)
        {
            ServiceSchedule[] defaultSchedules =
            [
                ServiceSchedule.Create(commsMinistry.Id, "Servicio Dominical — Primer Servicio", "Primer servicio", "Adoración congregacional, lectura bíblica y predicación expositiva para toda la familia.", DayOfWeek.Sunday, new TimeOnly(8, 0), new TimeOnly(10, 0), 120, ScheduleModality.InPerson, "Templo · IBSS", null, "Abierto a toda la familia", isActive: true, showInHeroSummary: true, displayOrder: 1, isLiveStreamed: true),
                ServiceSchedule.Create(commsMinistry.Id, "Servicio Dominical — Segundo Servicio", "Segundo servicio", "Segundo culto dominical de adoración y enseñanza bíblica expositiva.", DayOfWeek.Sunday, new TimeOnly(11, 0), new TimeOnly(13, 0), 120, ScheduleModality.InPerson, "Templo · IBSS", null, "Abierto a toda la familia", isActive: true, showInHeroSummary: true, displayOrder: 2, isLiveStreamed: true),
                ServiceSchedule.Create(commsMinistry.Id, "Oración", "Oración", "Tiempo semanal de intercesión por las familias de la iglesia y la comunidad.", DayOfWeek.Monday, new TimeOnly(20, 0), null, 60, ScheduleModality.Online, "Por Zoom", null, "Congregación general", isActive: true, showInHeroSummary: false, displayOrder: 3, isLiveStreamed: false),
                ServiceSchedule.Create(commsMinistry.Id, "Oración", "Oración", "Reunión presencial de oración y estudio breve de las Escrituras.", DayOfWeek.Wednesday, new TimeOnly(18, 30), null, 90, ScheduleModality.InPerson, "Templo · IBSS", null, "Congregación general", isActive: true, showInHeroSummary: true, displayOrder: 4, isLiveStreamed: false),
                ServiceSchedule.Create(commsMinistry.Id, "Reunión de Mujeres", "Mujeres", "Estudio bíblico, discipulado y aliento mutuo para mujeres.", DayOfWeek.Friday, new TimeOnly(18, 30), null, 90, ScheduleModality.Online, "Por Zoom", null, "Ministerio de Mujeres", isActive: true, showInHeroSummary: false, displayOrder: 5, isLiveStreamed: false),
                ServiceSchedule.Create(commsMinistry.Id, "Reunión de Varones", "Varones", "Formación bíblica y compañerismo enfocados en el liderazgo siervo.", DayOfWeek.Friday, new TimeOnly(19, 0), null, 90, ScheduleModality.InPerson, "Templo · IBSS", null, "Ministerio de Varones", isActive: true, showInHeroSummary: false, displayOrder: 6, isLiveStreamed: false),
                ServiceSchedule.Create(commsMinistry.Id, "Reunión de Jóvenes", "Jóvenes", "Encuentro juvenil centrado en las Escrituras y servicio práctico.", DayOfWeek.Saturday, new TimeOnly(15, 0), null, 120, ScheduleModality.InPerson, "Templo · IBSS", null, "Ministerio de Jóvenes", isActive: true, showInHeroSummary: false, displayOrder: 7, isLiveStreamed: false)
            ];

            await dbContext.ServiceSchedules.AddRangeAsync(defaultSchedules, cancellationToken);
            logger.LogInformation("Seeded {Count} default service schedules.", defaultSchedules.Length);
        }

        await dbContext.SaveChangesAsync(cancellationToken);
    }
}
