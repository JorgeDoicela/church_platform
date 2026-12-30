import { AboutPageContent } from '../models/about.models';

export const ABOUT_PAGE_CONTENT: AboutPageContent = {
  churchShortName: 'IBSS',
  churchFullName: 'Iglesia Bautista Soberano Señor',
  locationLabel: 'Guamaní - Cornejo · Sur de Quito, Ecuador',
  hero: {
    eyebrow: 'NUESTRA IDENTIDAD',
    title: 'Una iglesia arraigada en Cristo y Su Palabra',
    subtitle:
      'Somos una congregación bautista en el sur de Quito comprometida con la predicación expositiva de las Escrituras, la adoración reverente y el discipulado en comunidad.',
    verseText: '“Porque de él, y por él, y para él, son todas las cosas. A él sea la gloria por los siglos.”',
    verseReference: 'Romanos 11:36',
    imageUrl: '/images/about/hero-fachada.webp',
    imageAlt: 'Fachada principal y jardín de la Iglesia Bautista Soberano Señor en Guamaní - Cornejo, Quito'
  },
  missionVision: [
    {
      id: 'mission',
      eyebrow: 'MISIÓN I.B.S.S',
      title: '',
      statement:
        'Ser una iglesia que comparta, modele y viva el amor, gracia, misericordia y perdón de Dios a la humanidad por medio del mensaje de salvación de nuestro Soberano Señor Jesucristo sellado en nuestros corazones.',
      scriptureReference: 'Juan 3:16 · Mateo 28:19-20 · Hechos 4:24'
    },
    {
      id: 'vision',
      eyebrow: 'VISIÓN I.B.S.S',
      title: 'Trastornar al mundo por la causa de Jesucristo',
      statement: '',
      scriptureReference:
        'Hechos 17:6 · Filipenses 1:6 · 2 Corintios 5:17-20, 13:5-8 · Efesios 4:12-16 · 2 Timoteo 3:7-8'
    }
  ],
  values: [
    {
      id: 'val-escrituras',
      title: 'Autoridad de las Escrituras',
      description:
        'La Biblia es nuestra única regla infalible de fe y práctica. Predicamos libro por libro para que la Palabra de Dios marque el rumbo de la iglesia.',
      scriptureReference: '2 Timoteo 3:16-17'
    },
    {
      id: 'val-adoracion',
      title: 'Adoración Centrada en Dios',
      description:
        'Nos reunimos cada domingo con reverencia y gozo para rendir culto al Señor en espíritu y en verdad, recordando Su gracia redentora.',
      scriptureReference: 'Juan 4:23-24'
    },
    {
      id: 'val-comunion',
      title: 'Comunión y Cuidado Mutuo',
      description:
        'Caminamos juntos como familia espiritual, orando unos por otros, sobrellevando las cargas y creciendo en santidad cotidiana.',
      scriptureReference: 'Hechos 2:42-47'
    },
    {
      id: 'val-mision',
      title: 'Compromiso Misionero',
      description:
        'Compartimos las buenas nuevas de salvación con nuestros vecinos en el sur de Quito y respaldamos la extensión del Evangelio más allá de nuestras fronteras.',
      scriptureReference: 'Romanos 10:14-15'
    }
  ],
  history: {
    eyebrow: 'NUESTRA HISTORIA',
    heading: 'Fidelidad de Dios a lo largo de los años',
    lead:
      'La historia de la Iglesia Bautista Soberano Señor es el testimonio de cómo el Señor edifica Su iglesia con paciencia, gracia y el compromiso fiel de familias rendidas a Cristo.',
    paragraphs: [
      'Nacimos en el sur de Quito con el anhelo profundo de establecer una congregación bautista donde la Palabra de Dios fuese enseñada con claridad, fidelidad y amor pastoral. Desde las primeras reuniones de estudio bíblico y oración en comunidad, el Señor fue uniendo corazones dispuestos a servir.',
      'Con el paso de los años, la congregación se consolidó en el sector de Guamaní - Cornejo (Leopoldo Chávez y Francisco Campos), convirtiéndose en un hogar espiritual abierto para familias, jóvenes, matrimonios y niños de toda la zona sur de la ciudad.',
      'Hoy continuamos caminando con la misma convicción del primer día: predicar a Cristo crucificado y resucitado, discipular con paciencia a cada generación y servir con integridad para la gloria de nuestro Soberano Señor.'
    ],
    imageUrl: '/images/landing/community/11-portada-iglesia-exterior.webp',
    imageAlt: 'Fachada exterior del templo de la Iglesia Bautista Soberano Señor en Guamaní - Cornejo, Quito',
    secondaryImageUrl: '/images/landing/community/07-auditorio-soberano-senor.webp',
    secondaryImageAlt: 'Congregación reunida en el templo durante la predicación dominical',
    milestones: [
      {
        id: 'hist-origen',
        period: 'Inicios',
        title: 'Primeras reuniones de oración y estudio bíblico',
        description:
          'Un grupo de creyentes en el sur de Quito comenzó a reunirse con el propósito firme de estudiar las Escrituras, orar por el sector y plantar una iglesia bíblica.',
        imageUrl: '/images/landing/community/08-auditorio-espaldas-culto.webp',
        imageAlt: 'Congregación reunida en oración y estudio bíblico'
      },
      {
        id: 'hist-consolidacion',
        period: 'Consolidación',
        title: 'Establecimiento en Guamaní - Cornejo',
        description:
          'El Señor proveyó un lugar de reunión permanente en el sector de Guamaní, permitiendo organizar los cultos dominicales, la escuela bíblica y los grupos de oración.',
        imageUrl: '/images/landing/community/11-portada-iglesia-exterior.webp',
        imageAlt: 'Fachada del templo de la Iglesia Bautista Soberano Señor en Guamaní - Cornejo'
      },
      {
        id: 'hist-crecimiento',
        period: 'Crecimiento ministerial',
        title: 'Formación de ministerios y discipulado familiar',
        description:
          'Se estructuraron espacios dedicados para varones, mujeres, jóvenes y oración semanal, fortaleciendo la vida comunitaria y el cuidado pastoral.',
        imageUrl: '/images/landing/community/14-salon-luces-comunion.webp',
        imageAlt: 'Salón de comunión y discipulado de la iglesia'
      },
      {
        id: 'hist-actualidad',
        period: 'Presente',
        title: 'Alcance local y enseñanza digital',
        description:
          'Con dos servicios dominicales presenciales, transmisiones en vivo y una biblioteca pública de sermones expositivos, seguimos sirviendo a la iglesia local y a quienes nos escuchan a distancia.',
        imageUrl: '/images/landing/community/07-auditorio-soberano-senor.webp',
        imageAlt: 'Congregación reunida durante el servicio dominical en IBSS'
      }
    ]
  },
  pastor: {
    eyebrow: 'LIDERAZGO PASTORAL',
    fullName: 'Pastor Adrián Muñoz',
    role: 'Pastor Principal · Iglesia Bautista Soberano Señor',
    summary:
      'Llamado al ministerio de la Palabra y al cuidado cercano de la congregación, sirve a la Iglesia Bautista Soberano Señor guiando la predicación expositiva y el discipulado.',
    bioParagraphs: [
      'El Pastor Adrián Muñoz dedica su ministerio a la exposición fiel de las Escrituras versículo por versículo, ayudando a la congregación a comprender el consejo completo de Dios y aplicarlo con sabiduría a la vida familiar y cotidiana.',
      'Junto con el equipo de servidores y líderes de la iglesia, acompaña pastoralmente a las familias de IBSS en oración, consejería bíblica y formación de nuevos discípulos comprometidos con Cristo.'
    ],
    quote:
      'La misma gracia de Dios que nos trajo a Su presencia es la gracia que nos sostiene cada día y nos preserva hasta el final.',
    imageUrl: '/images/landing/community/12-biblia-pulpito-adoracion.webp',
    imageAlt: 'Biblia abierta en el púlpito de la Iglesia Bautista Soberano Señor durante la enseñanza',
    imagePosition: 'center 35%',
    leadershipNoteTitle: 'Servicio compartido y liderazgo bíblico',
    leadershipNote:
      'Creemos en el modelo neotestamentario de una iglesia que sirve unida: pastores que apacientan con la Palabra, diáconos y voluntarios que cuidan las necesidades prácticas, y miembros que ejercen sus dones para la edificación del cuerpo de Cristo.'
  },
  beliefs: [
    {
      id: 'belief-scripture',
      title: 'Las Sagradas Escrituras',
      summary:
        'Creemos que los 66 libros del Antiguo y Nuevo Testamento son la Palabra inspirada, inerrante y suficiente de Dios. Constituyen la autoridad suprema y final en todo asunto de fe, doctrina y conducta cristiana.',
      references: ['2 Timoteo 3:16-17', '2 Pedro 1:20-21', 'Salmo 19:7-11']
    },
    {
      id: 'belief-god',
      title: 'Dios Trino y Soberano',
      summary:
        'Creemos en un solo Dios vivo y verdadero, eterno, infinito en santidad, sabiduría, amor y poder, que existe eternamente en tres personas distintas e iguales en esencia: Padre, Hijo y Espíritu Santo.',
      references: ['Deuteronomio 6:4', 'Mateo 28:19', 'Isaías 46:9-10']
    },
    {
      id: 'belief-christ',
      title: 'La Persona y Obra de Jesucristo',
      summary:
        'Creemos que Jesucristo es plenamente Dios y plenamente hombre, concebido por el Espíritu Santo y nacido de la virgen María. Vivió una vida sin pecado, murió en la cruz como sacrificio sustitutivo por nuestros pecados, resucitó corporalmente al tercer día y ascendió a la diestra del Padre.',
      references: ['Juan 1:1-14', '1 Corintios 15:3-4', 'Hebreos 4:14-16']
    },
    {
      id: 'belief-salvation',
      title: 'La Salvación por Gracia mediante la Fe',
      summary:
        'Creemos que toda persona ha pecado y necesita reconciliación con Dios. La salvación es un regalo enteramente por gracia, recibido únicamente mediante el arrepentimiento y la fe personal en Jesucristo, nunca por obras humanas.',
      references: ['Efesios 2:8-9', 'Romanos 3:23-24', 'Juan 14:6']
    },
    {
      id: 'belief-church',
      title: 'La Iglesia Local y sus Ordenanzas',
      summary:
        'Creemos que la iglesia local es una congregación autónoma de creyentes bautizados unidos por el pacto del Evangelio para adorar, predicar la Palabra, observar las dos ordenanzas instituidas por Cristo —el Bautismo por inmersión y la Cena del Señor— y cumplir la Gran Comisión.',
      references: ['Hechos 2:41-42', '1 Corintios 11:23-26', 'Efesios 4:11-16']
    },
    {
      id: 'belief-return',
      title: 'La Esperanza Bienaventurada',
      summary:
        'Creemos en el regreso personal, visible y glorioso de nuestro Señor Jesucristo, en la resurrección de los muertos y en la vida eterna junto a Dios para todos los que han confiado en Cristo.',
      references: ['Tito 2:13', '1 Tesalonicenses 4:16-18', 'Apocalipsis 21:1-5']
    }
  ],
  ministries: [
    {
      id: 'min-dominical',
      name: 'Cultos Dominicales y Enseñanza',
      scheduleHint: 'Domingos · 8:00 AM y 11:00 AM',
      description:
        'Dos reuniones semanales de adoración congregacional, lectura bíblica y predicación expositiva abiertas a toda la familia.',
      imageUrl: '/images/landing/community/03-auditorio-adoracion-amplio.webp',
      imageAlt: 'Congregación reunida en adoración dominical'
    },
    {
      id: 'min-oracion',
      name: 'Oración Congregacional',
      scheduleHint: 'Lunes (Zoom) · Miércoles (Presencial)',
      description:
        'Tiempos dedicados a interceder juntos por las familias de la iglesia, las necesidades de la comunidad y la obra misionera.',
      imageUrl: '/images/landing/community/16-silueta-luz-adoracion.webp',
      imageAlt: 'Tiempo de oración y adoración en la iglesia'
    },
    {
      id: 'min-mujeres',
      name: 'Ministerio de Mujeres',
      scheduleHint: 'Viernes · 6:30 PM',
      description:
        'Espacio de estudio bíblico, discipulado y aliento mutuo para mujeres en cada etapa de la vida.',
      imageUrl: '/images/landing/community/14-salon-luces-comunion.webp',
      imageAlt: 'Espacio de comunión y estudio bíblico para mujeres'
    },
    {
      id: 'min-varones',
      name: 'Ministerio de Varones',
      scheduleHint: 'Viernes · 7:00 PM',
      description:
        'Formación bíblica y compañerismo enfocados en el liderazgo siervo en el hogar, el trabajo y la iglesia local.',
      imageUrl: '/images/landing/community/15-biblia-pulpito-coliseo.webp',
      imageAlt: 'Estudio de las Escrituras y formación bíblica'
    },
    {
      id: 'min-jovenes',
      name: 'Ministerio de Jóvenes',
      scheduleHint: 'Sábados · 3:00 PM',
      description:
        'Encuentros juveniles centrados en las Escrituras, amistades saludables y servicio práctico en la congregación.',
      imageUrl: '/images/landing/community/13-coliseo-adoracion-espaldas.webp',
      imageAlt: 'Jóvenes participando en adoración y compañerismo'
    },
    {
      id: 'min-danza-teatro',
      name: 'Ministerio de Danza y Teatro',
      scheduleHint: 'Ensayos y presentaciones · Consultar horario',
      description:
        'Expresión artística y escénica al servicio del Evangelio, comunicando verdades bíblicas en cultos especiales y actividades de la congregación.',
      imageUrl: '/images/landing/community/10-comunion-circulo-fachada.webp',
      imageAlt: 'Comunidad y servicio artístico en la Iglesia Bautista Soberano Señor',
      imagePosition: 'center center'
    },
    {
      id: 'min-comunicaciones',
      name: 'Comunicaciones y Transmisiones',
      scheduleHint: 'Servicio semanal y digital',
      description:
        'Equipo de voluntarios que hace posible las transmisiones en vivo, el archivo de sermones y los recursos digitales de IBSS.',
      imageUrl: '/images/landing/community/07-auditorio-soberano-senor.webp',
      imageAlt: 'Auditorio durante transmisión y servicio dominical'
    }
  ]
};
