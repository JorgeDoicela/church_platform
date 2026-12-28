import { StaticSiteSearchItem } from './global-search.models';

export const PUBLIC_SITE_SEARCH_INDEX: readonly StaticSiteSearchItem[] = [
  {
    id: 'page-sermones',
    title: 'Biblioteca de Sermones',
    subtitle: 'Explora todas las predicaciones por serie, libro bíblico o predicador.',
    category: 'page',
    categoryLabel: 'Página',
    route: '/sermones',
    keywords: [
      'sermones',
      'predicaciones',
      'mensajes',
      'prédicas',
      'enseñanza',
      'biblia',
      'series',
      'audio',
      'video',
      'estudio bíblico'
    ],
    icon: 'book',
    featuredShortcut: true
  },
  {
    id: 'page-envivo',
    title: 'Transmisión en Vivo',
    subtitle: 'Conéctate a nuestros cultos en directo y envía peticiones de oración.',
    category: 'page',
    categoryLabel: 'Página',
    route: '/envivo',
    keywords: [
      'en vivo',
      'live',
      'streaming',
      'directo',
      'culto online',
      'youtube',
      'transmision',
      'oracion',
      'peticiones de oracion'
    ],
    icon: 'live',
    featuredShortcut: true
  },
  {
    id: 'page-visitanos',
    title: 'Visítanos y Horarios',
    subtitle: 'Horarios de cultos, dirección exacta, mapa interactivo y primera visita.',
    category: 'page',
    categoryLabel: 'Página',
    route: '/visitanos',
    keywords: [
      'visitanos',
      'horarios',
      'cultos',
      'domingo',
      'miercoles',
      'direccion',
      'ubicacion',
      'mapa',
      'donde queda',
      'primera visita',
      'parqueadero'
    ],
    icon: 'map-pin',
    featuredShortcut: true
  },
  {
    id: 'page-donaciones',
    title: 'Donaciones y Ofrendas',
    subtitle: 'Canales oficiales, destinos de ofrenda y transparencia financiera.',
    category: 'page',
    categoryLabel: 'Página',
    route: '/donaciones',
    keywords: [
      'donaciones',
      'ofrendas',
      'diezmos',
      'donar',
      'ofrendar',
      'transferencia',
      'cuenta bancaria',
      'nequi',
      'bancolombia',
      'generosidad'
    ],
    icon: 'heart',
    featuredShortcut: true
  },
  {
    id: 'page-conocenos',
    title: 'Conócenos',
    subtitle: 'Historia de IBSS, misión, visión, declaración de fe y liderazgo pastoral.',
    category: 'page',
    categoryLabel: 'Página',
    route: '/conocenos',
    keywords: [
      'conocenos',
      'quienes somos',
      'iglesia',
      'ibss',
      'bautista',
      'soberano senor',
      'nosotros',
      'identidad'
    ],
    icon: 'info',
    featuredShortcut: true
  },
  {
    id: 'page-inicio',
    title: 'Inicio',
    subtitle: 'Portada principal con última prédica, eventos y accesos de la iglesia.',
    category: 'page',
    categoryLabel: 'Página',
    route: '/',
    keywords: ['inicio', 'home', 'portada', 'principal', 'bienvenida'],
    icon: 'home'
  },
  {
    id: 'section-conocenos-mision',
    title: 'Misión y Visión',
    subtitle: 'Propósito espiritual y enfoque ministerial de la iglesia.',
    category: 'section',
    categoryLabel: 'Conócenos',
    route: '/conocenos',
    fragment: 'mision-vision',
    keywords: ['mision', 'vision', 'proposito', 'valores', 'llamado', 'gran comision'],
    icon: 'sparkles'
  },
  {
    id: 'section-conocenos-creencias',
    title: 'Qué Creemos (Declaración de Fe)',
    subtitle: 'Fundamentos doctrinales y confesión bíblica de la iglesia.',
    category: 'section',
    categoryLabel: 'Conócenos',
    route: '/conocenos',
    fragment: 'que-creemos',
    keywords: [
      'que creemos',
      'doctrina',
      'declaracion de fe',
      'creencias',
      'teologia',
      'evangelio',
      'bautista',
      'escrituras',
      'confesion'
    ],
    icon: 'book'
  },
  {
    id: 'section-conocenos-pastor',
    title: 'Liderazgo y Pastorado',
    subtitle: 'Conoce a nuestro pastor y equipo de liderazgo espiritual.',
    category: 'section',
    categoryLabel: 'Conócenos',
    route: '/conocenos',
    fragment: 'pastor',
    keywords: ['pastor', 'pastores', 'liderazgo', 'ancianos', 'predicador', 'equipo'],
    icon: 'users'
  },
  {
    id: 'section-conocenos-historia',
    title: 'Nuestra Historia',
    subtitle: 'Recorrido y fidelidad de Dios a lo largo de los años en IBSS.',
    category: 'section',
    categoryLabel: 'Conócenos',
    route: '/conocenos',
    fragment: 'historia',
    keywords: ['historia', 'origen', 'fundacion', 'trayectoria', 'anos'],
    icon: 'info'
  },
  {
    id: 'section-conocenos-ministerios',
    title: 'Ministerios de la Iglesia',
    subtitle: 'Áreas de servicio, comunidad, enseñanza y apoyo congregacional.',
    category: 'section',
    categoryLabel: 'Conócenos',
    route: '/conocenos',
    fragment: 'ministerios',
    keywords: [
      'ministerios',
      'servir',
      'voluntariado',
      'jovenes',
      'ninos',
      'familias',
      'comunicaciones',
      'alabanza'
    ],
    icon: 'users'
  },
  {
    id: 'section-visitanos-como-llegar',
    title: 'Cómo Llegar (Mapa 3D)',
    subtitle: 'Ubicación exacta, rutas de acceso e indicaciones para visitarnos.',
    category: 'section',
    categoryLabel: 'Visítanos',
    route: '/visitanos',
    fragment: 'como-llegar',
    keywords: ['como llegar', 'mapa', 'ruta', 'direccion', 'ubicacion', 'gps', 'google maps'],
    icon: 'map-pin'
  },
  {
    id: 'section-donaciones-canales',
    title: 'Canales Oficiales para Ofrendar',
    subtitle: 'Cuentas bancarias, llaves y medios verificados para diezmos y ofrendas.',
    category: 'section',
    categoryLabel: 'Donaciones',
    route: '/donaciones',
    fragment: 'canales-oficiales',
    keywords: ['canales', 'cuentas', 'banco', 'transferencia', 'qr', 'ofrendar', 'diezmar'],
    icon: 'heart'
  },
  {
    id: 'section-donaciones-destinos',
    title: 'Destinos de la Ofrenda',
    subtitle: 'Cómo se administran los recursos en misiones, obra local y apoyo.',
    category: 'section',
    categoryLabel: 'Donaciones',
    route: '/donaciones',
    fragment: 'destinos-ofrenda',
    keywords: ['destinos', 'fondos', 'misiones', 'transparencia', 'administracion', 'proyectos'],
    icon: 'heart'
  },
  {
    id: 'section-donaciones-faq',
    title: 'Preguntas Frecuentes sobre Donaciones',
    subtitle: 'Dudas comunes sobre certificados, medios de pago y comprobantes.',
    category: 'section',
    categoryLabel: 'Donaciones',
    route: '/donaciones',
    fragment: 'preguntas-frecuentes',
    keywords: ['preguntas frecuentes', 'faq', 'certificado', 'comprobante', 'dudas', 'donacion'],
    icon: 'help'
  },
  {
    id: 'section-inicio-eventos',
    title: 'Próximos Eventos y Actividades',
    subtitle: 'Calendario de reuniones especiales y encuentros de la congregación.',
    category: 'section',
    categoryLabel: 'Inicio',
    route: '/',
    fragment: 'eventos',
    keywords: ['eventos', 'actividades', 'agenda', 'calendario', 'reuniones', 'especiales'],
    icon: 'calendar'
  },
  {
    id: 'section-inicio-involucrate',
    title: 'Involúcrate en la Congregación',
    subtitle: 'Da el siguiente paso para conectar y crecer en comunidad.',
    category: 'section',
    categoryLabel: 'Inicio',
    route: '/',
    fragment: 'involucrate',
    keywords: ['involucrate', 'conectar', 'grupos', 'comunidad', 'participar', 'crecer'],
    icon: 'users'
  },
  {
    id: 'action-portal-login',
    title: 'Portal de Ministerios (Ingresar)',
    subtitle: 'Acceso autenticado para servidores y administradores de ministerios.',
    category: 'action',
    categoryLabel: 'Acceso',
    route: '/auth/login',
    keywords: ['ingresar', 'login', 'iniciar sesion', 'portal', 'administracion', 'servidores', 'cuenta'],
    icon: 'shield'
  }
];
