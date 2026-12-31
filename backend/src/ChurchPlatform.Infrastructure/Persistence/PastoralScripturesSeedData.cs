using ChurchPlatform.Domain.Pastoral;

namespace ChurchPlatform.Infrastructure.Persistence;

internal static class PastoralScripturesSeedData
{
    private sealed record VerseSeed(string Ref, string Text, string Reflection, string Prayer);
    private sealed record TopicSeed(string Slug, string Label, string Intro, string? RelatedGuideSlug, VerseSeed[] Verses);

    public static IReadOnlyList<(ScriptureTopic Topic, IReadOnlyList<ScriptureCard> Cards)> Build(Guid pastoralMinistryId)
    {
        TopicSeed[] definitions =
        [
            new(
                "tristeza",
                "Tristeza y depresión",
                "Cuando el corazón pesa y sientes que se acaban las fuerzas, Dios permanece cerca de ti.",
                "cuando-atraviesas-depresion",
                [
                    new("Salmo 34:18", "Cercano está Jehová a los quebrantados de corazón; y salva a los contritos de espíritu.", "Dios no espera a que estés fuerte para acercarse; Su presencia te acompaña precisamente cuando te sientes roto.", "Señor, hoy mi corazón está cansado y herido. Recuérdame que estás cerca de mí y sostén mi vida hoy. Amén."),
                    new("Salmo 42:11", "¿Por qué te abates, oh alma mía, y por qué te turbas dentro de mí? Espera en Dios; porque aún he de alabarle, salvación mía y Dios mío.", "Es válido hablar con honestidad a tu propia alma: este momento oscuro no es el final de tu historia en Dios.", "Padre, aunque hoy me cueste ver salida, decido esperar en ti. Renueva mi esperanza paso a paso. Amén."),
                    new("Mateo 11:28", "Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar.", "Jesús no te exige fingir que todo está bien; te invita a descansar soltando el peso que ya no puedes cargar solo.", "Señor Jesús, vengo a ti tal como estoy, cansado y cargado. Dame el descanso que mi alma necesita hoy. Amén."),
                    new("Salmo 147:3", "Él sana a los quebrantados de corazón, y venda sus heridas.", "La sanidad profunda toma tiempo, y Dios mismo cuida con ternura cada herida que otros no alcanzan a ver.", "Señor, pongo delante de ti mis heridas más profundas. Véndalas con tu gracia y enséñame a recibir ayuda. Amén.")
                ]
            ),
            new(
                "ansiedad",
                "Ansiedad y miedo",
                "Cuando la mente no descansa y el futuro preocupa, entrega cada carga en las manos del Señor.",
                "paz-en-medio-de-la-ansiedad",
                [
                    new("Filipenses 4:6-7", "Por nada estéis afanosos, sino sean conocidas vuestras peticiones delante de Dios en toda oración y ruego, con acción de gracias. Y la paz de Dios, que sobrepasa todo entendimiento, guardará vuestros corazones y vuestros pensamientos en Cristo Jesús.", "Nombra hoy una sola preocupación concreta y entrégala en oración en lugar de darle vueltas en silencio.", "Padre, entrego en tus manos esto que hoy me inquieta. Guarda mi mente y mi corazón con tu paz en Cristo. Amén."),
                    new("1 Pedro 5:7", "Echando toda vuestra ansiedad sobre él, porque él tiene cuidado de vosotros.", "Tu vida no está a la deriva; el Dios que gobierna el universo cuida personalmente de ti hoy.", "Señor, echo sobre ti toda mi ansiedad. Ayúdame a descansar sabiendo que tú cuidas de mí y de los míos. Amén."),
                    new("Isaías 41:10", "No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo; siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia.", "La razón para no temer no es que el problema sea pequeño, sino que Dios está contigo y te sostiene.", "Dios mío, cuando el miedo quiera paralizarme, recuérdame que estás conmigo y sosténme con tu mano firme. Amén."),
                    new("Juan 14:27", "La paz os dejo, mi paz os doy; yo no os la doy como el mundo la da. No se turbe vuestro corazón, ni tenga miedo.", "La paz de Cristo no depende de que todo alrededor esté resuelto, sino de pertenecer a Él.", "Señor Jesús, calma la tormenta en mis pensamientos y llena hoy mi corazón con tu paz verdadera. Amén.")
                ]
            ),
            new(
                "soledad",
                "Soledad",
                "Aun cuando te sientas incomprendido o apartado, el Señor promete nunca dejarte ni desampararte.",
                null,
                [
                    new("Deuteronomio 31:8", "Y Jehová va delante de ti; él estará contigo, no te dejará, ni te desamparará; no temas ni te intimides.", "Antes de que llegues a mañana, el Señor ya va delante preparando el camino y caminando a tu lado.", "Señor, acompáñame en este día. Que tu presencia fiel llene el vacío que siento y me anime a buscar comunidad. Amén."),
                    new("Salmo 27:10", "Aunque mi padre y mi madre me dejaran, con todo, Jehová me recogerá.", "Incluso cuando los vínculos humanos fallan o duelen, el abrazo y la fidelidad de Dios permanecen firmes.", "Padre celestial, gracias porque nunca me rechazas. Recógeme en tu amor y dame hermanos en la fe con quienes caminar. Amén."),
                    new("Mateo 28:20", "Y he aquí yo estoy con vosotros todos los días, hasta el fin del mundo.", "“Todos los días” incluye también los días silenciosos, los domingos difíciles y las noches largas.", "Señor Jesús, gracias por prometer estar conmigo cada día. Abre mis ojos para recordar que no estoy solo. Amén."),
                    new("Salmo 139:7-10", "¿A dónde me iré de tu Espíritu? ¿Y a dónde huiré de tu presencia? Aun allí me guiará tu mano, y me asirá tu diestra.", "No existe lugar ni etapa donde quedes fuera del alcance y del cuidado de la mano de Dios.", "Señor, toma mi mano hoy. Guíame con tu Espíritu y acompáñame en cada paso que debo dar. Amén.")
                ]
            ),
            new(
                "duelo",
                "Duelo y pérdida",
                "En el dolor de la despedida, Cristo comparte tus lágrimas y sostiene tu esperanza.",
                "consuelo-en-el-duelo",
                [
                    new("Salmo 23:4", "Aunque ande en valle de sombra de muerte, no temeré mal alguno, porque tú estarás conmigo; tu vara y tu cayado me infundirán aliento.", "El Buen Pastor no te mira desde lejos en el valle; camina contigo al ritmo de tu dolor.", "Buen Pastor, camina conmigo en este valle de dolor. Dame aliento y sostén a mi familia hoy. Amén."),
                    new("2 Corintios 1:3-4", "Bendito sea el Dios y Padre de nuestro Señor Jesucristo, Padre de misericordias y Dios de toda consolación, el cual nos consuela en todas nuestras tribulaciones.", "Dios es Padre de misericordias: entiende tus lágrimas y ofrece un consuelo real que no minimiza tu pérdida.", "Dios de toda consolación, abraza hoy mi tristeza y derrama tu misericordia sobre mi corazón. Amén."),
                    new("Apocalipsis 21:4", "Enjugará Dios toda lágrima de los ojos de ellos; y ya no habrá muerte, ni habrá más llanto, ni clamor, ni dolor; porque las primeras cosas pasaron.", "En Cristo, la despedida no tiene la última palabra; nos espera el día en que toda lágrima será enjugada.", "Señor, afianza mi corazón en la esperanza de la vida eterna y consuélame mientras atravieso este duelo. Amén."),
                    new("Mateo 5:4", "Bienaventurados los que lloran, porque ellos recibirán consolación.", "Llorar no es falta de fe; es parte del amor que hoy duele y que el Señor promete consolar.", "Señor Jesús, tú también lloraste ante la pérdida. Recibe mis lágrimas hoy y dame tu consuelo. Amén.")
                ]
            ),
            new(
                "culpa",
                "Culpa y perdón",
                "Cuando el pasado acusa tu conciencia, recuerda la suficiencia de la gracia y el perdón en Cristo.",
                null,
                [
                    new("1 Juan 1:9", "Si confesamos nuestros pecados, él es fiel y justo para perdonar nuestros pecados, y limpiarnos de toda maldad.", "Confesar tu falta con sinceridad delante de Dios no trae rechazo, sino perdón completo y limpieza.", "Señor, confieso delante de ti mis pecados sin excusas. Gracias por tu perdón fiel y por limpiar mi conciencia. Amén."),
                    new("Romanos 8:1", "Ahora, pues, ninguna condenación hay para los que están en Cristo Jesús.", "Si has confiado en Cristo, tu deuda ya fue pagada en la cruz; la condenación no tiene autoridad sobre ti.", "Padre, gracias porque en Cristo no hay condenación. Ayúdame a caminar en libertad y obediencia nueva. Amén."),
                    new("Salmo 103:12", "Cuanto está lejos el oriente del occidente, hizo alejar de nosotros nuestras rebeliones.", "Cuando Dios perdona, no guarda tus errores para echártelos en cara mañana; los aparta por completo.", "Señor, enséñame a descansar en tu misericordia y a dejar de cargar lo que tú ya perdonaste. Amén."),
                    new("Isaías 1:18", "Si vuestros pecados fueren como la grana, como la nieve serán emblanquecidos; si fueren rojos como el carmesí, vendrán a ser como blanca lana.", "Ningún pasado es demasiado oscuro para la gracia transformadora de Jesucristo.", "Dios de gracia, limpia hoy mi corazón y dame un nuevo comienzo caminando contigo. Amén.")
                ]
            ),
            new(
                "cansancio",
                "Cansancio y desánimo",
                "Cuando sientes que no puedes dar un paso más, el Señor renueva tus fuerzas cada mañana.",
                null,
                [
                    new("Isaías 40:29-31", "Él da esfuerzo al cansado, y multiplica las fuerzas al que no tiene ningunas. Pero los que esperan a Jehová tendrán nuevas fuerzas; levantarán alas como las águilas.", "Reconocer que no tienes fuerzas es el primer paso para recibir las fuerzas que solo Dios puede dar.", "Señor, hoy siento que ya no puedo más. Renueva mis fuerzas físicas, emocionales y espirituales en ti. Amén."),
                    new("Lamentaciones 3:22-23", "Por la misericordia de Jehová no hemos sido consumidos, porque nunca decayeron sus misericordias. Nuevas son cada mañana; grande es tu fidelidad.", "No tienes que vivir todo el mes hoy; Dios te da misericordia fresca exactamente para este día.", "Padre fiel, gracias por tu misericordia nueva esta mañana. Ayúdame a dar hoy solo el siguiente paso contigo. Amén."),
                    new("2 Corintios 12:9", "Bástate mi gracia; porque mi poder se perfecciona en la debilidad.", "Tu debilidad no te descalifica delante de Dios; es el lugar donde Su gracia se hace más visible.", "Señor, en medio de mi debilidad confío en tu gracia suficiente. Sosténme hoy con tu poder. Amén."),
                    new("Gálatas 6:9", "No nos cansemos, pues, de hacer bien; porque a su tiempo segaremos, si no desmayamos.", "Aunque todavía no veas el fruto de tu esfuerzo y tus oraciones, Dios no olvida tu fidelidad.", "Señor, guarda mi corazón del desánimo y dame perseverancia tranquila para seguir haciendo el bien. Amén.")
                ]
            ),
            new(
                "dudas",
                "Dudas y dirección",
                "Cuando no ves con claridad el camino delante, Dios promete sabiduría a quien se la pide con sinceridad.",
                null,
                [
                    new("Proverbios 3:5-6", "Fíate de Jehová de todo tu corazón, y no te apoyes en tu propia prudencia. Reconócelo en todos tus caminos, y él enderezará tus veredas.", "Cuando no entiendes todo el panorama, puedes confiar en la sabiduría de Quien sí ve el camino completo.", "Señor, no quiero apoyarme solo en mi propio entendimiento. Guíame y endereza mis pasos hoy. Amén."),
                    new("Santiago 1:5", "Y si alguno de vosotros tiene falta de sabiduría, pídala a Dios, el cual da a todos abundantemente y sin reproche, y le será dada.", "Dios nunca te reprocha por preguntar o por necesitar dirección; te invita a pedir sabiduría con confianza.", "Padre, necesito sabiduría para tomar buenas decisiones. Dame claridad y discernimiento conforme a tu Palabra. Amén."),
                    new("Salmo 119:105", "Lámpara es a mis pies tu palabra, y lumbrera a mi camino.", "Una lámpara ilumina el paso inmediato, no todo el kilómetro: confía en la luz que Dios te da hoy.", "Señor, que tu Palabra ilumine el paso que debo dar hoy y me guarde de caminar en confusión. Amén."),
                    new("Marcos 9:24", "Creo; ayuda mi incredulidad.", "Puedes acercarte a Jesús con una fe pequeña y honesta; Él recibe tu sinceridad y fortalece tu confianza.", "Señor Jesús, quiero confiar más en ti. Ayuda mis dudas y fortalece mi fe cada día. Amén.")
                ]
            ),
            new(
                "salvacion",
                "Salvación y nueva vida",
                "La promesa segura de vida eterna para todo aquel que se arrepiente y confía en Jesucristo.",
                "como-ser-salvo",
                [
                    new("Juan 3:16", "Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.", "El amor de Dios no es una teoría: se demostró entregando a Jesucristo para darte perdón y vida eterna.", "Dios mío, gracias por amarme y enviar a Jesucristo por mí. Hoy creo en Él y recibo su perdón. Amén."),
                    new("Romanos 10:9", "Que si confesares con tu boca que Jesús es el Señor, y creyeres en tu corazón que Dios le levantó de los muertos, serás salvo.", "La salvación comienza al reconocer con sinceridad a Jesús como tu Señor y confiar en Su obra en la cruz y resurrección.", "Señor Jesús, confieso que tú eres el Señor y creo que resucitaste. Sálvame y guía mi vida desde hoy. Amén."),
                    new("Efesios 2:8-9", "Porque por gracia sois salvos por medio de la fe; y esto no de vosotros, pues es don de Dios; no por obras, para que nadie se gloríe.", "No tienes que “ganarte” el favor de Dios con méritos imposibles; la salvación es un regalo de pura gracia.", "Padre, dejo de confiar en mis propios méritos y recibo por fe el regalo de salvación en Cristo Jesús. Amén."),
                    new("2 Corintios 5:17", "De modo que si alguno está en Cristo, nueva criatura es; las cosas viejas pasaron; he aquí todas son hechas nuevas.", "En Cristo tu identidad no la define tu pasado, sino la nueva vida que Dios comienza hoy en ti.", "Señor, gracias por hacer nuevas todas las cosas en Cristo. Enséñame a vivir esta nueva vida contigo. Amén.")
                ]
            )
        ];

        var result = new List<(ScriptureTopic, IReadOnlyList<ScriptureCard>)>(definitions.Length);
        for (var i = 0; i < definitions.Length; i++)
        {
            var def = definitions[i];
            var topic = ScriptureTopic.Create(
                pastoralMinistryId,
                def.Slug,
                def.Label,
                def.Intro,
                def.RelatedGuideSlug,
                isActive: true,
                displayOrder: i);

            var cards = new List<ScriptureCard>(def.Verses.Length);
            for (var j = 0; j < def.Verses.Length; j++)
            {
                var v = def.Verses[j];
                cards.Add(ScriptureCard.Create(topic.Id, v.Ref, v.Text, v.Reflection, v.Prayer, isActive: true, displayOrder: j));
            }

            result.Add((topic, cards));
        }

        return result;
    }
}
