import { VisitPageContent } from '../models/visit.models';

export const VISIT_PAGE_CONTENT: VisitPageContent = {
  churchShortName: 'IBSS',
  churchFullName: 'Iglesia Bautista Soberano Señor',
  heroEyebrow: 'PLANIFICA TU VISITA',
  heroTitle: 'Te esperamos en casa',
  heroSubtitle:
    'Encuentra nuestros horarios, el mapa interactivo en 2D/3D, rutas paso a paso desde el sur de Quito y todo lo que necesitas saber para tu primera visita.',
  heroImageUrl: '/images/landing/community/11-portada-iglesia-exterior.webp',
  heroImageAlt: 'Fachada exterior de la Iglesia Bautista Soberano Señor en Guamaní - Cornejo, Quito',
  addressShort: 'Guamaní - Cornejo · Quito',
  addressFull: 'Leopoldo Chávez y Francisco Campos, sector Guamaní - Cornejo · Quito',
  sectorLabel: 'Iglesia Bautista Soberano Señor',
  coordinatesLabel: '-0.3263, -78.5592',
  latitude: -0.3262868,
  longitude: -78.5592133,
  googleMapsUrl: 'https://maps.app.goo.gl/rHErApan2rfUk6YG8',
  googleDirectionsUrl: 'https://www.google.com/maps/dir/?api=1&destination=-0.3262868,-78.5592133',
  wazeUrl: 'https://waze.com/ul?ll=-0.3262868,-78.5592133&navigate=yes',
  googleEmbedUrl:
    'https://maps.google.com/maps?q=Iglesia+Bautista+Soberano+Se%C3%B1or,@-0.3262868,-78.5592133&hl=es&z=16&output=embed',
  transportGuides: [
    {
      id: 'car',
      label: 'En auto o taxi',
      summary: 'Acceso directo desde la Av. Mariscal Sucre o la Av. Pedro Vicente Maldonado hacia Guamaní - Cornejo.',
      estimatedNote: 'Referencia clave: Gasolinera Petroecuador (Av. Mariscal Sucre y Leopoldo Chávez)',
      steps: [
        {
          title: 'Por la Av. Mariscal Sucre (Gasolinera Petroecuador)',
          detail: 'Avanza hasta la Gasolinera Petroecuador en la esquina de Av. Mariscal Sucre y Leopoldo Chávez (a 350 m del templo) e ingresa hacia el oeste por Leopoldo Chávez hasta Francisco Campos.'
        },
        {
          title: 'Desde el sur (Retén Policial de Guamaní)',
          detail: 'Pasando el Retén de Guamaní (UPC), sube hacia el norte por la Av. Mariscal Sucre aproximadamente 700 m hasta la gasolinera y gira a la izquierda en Leopoldo Chávez.'
        },
        {
          title: 'Llegada y estacionamiento',
          detail: 'Nuestro equipo de recepción y logística orienta el ingreso los domingos desde las 7:40 AM y 10:40 AM.'
        }
      ]
    },
    {
      id: 'transit',
      label: 'Transporte público',
      summary: 'Conexión directa mediante el corredor Ecovía Sur y rutas urbanas sobre la Av. Mariscal Sucre.',
      estimatedNote: 'Paradas cercanas: Ecovía Caupicho o Santo Tomás (sector Teojama)',
      steps: [
        {
          title: 'Corredor Ecovía Sur (Paradas Caupicho o Santo Tomás)',
          detail: 'Desciende en la parada Caupicho (San José de Guamaní) o en Santo Tomás (diagonal a Teojama Comercial) sobre la Av. Pedro Vicente Maldonado.'
        },
        {
          title: 'Buses hacia Guamaní - Av. Mariscal Sucre',
          detail: 'Aborda un bus local o taxi hacia la Av. Mariscal Sucre y solicita parada en la Gasolinera Petroecuador (esquina de Leopoldo Chávez) o en El Palacio del Bolón.'
        },
        {
          title: 'Tramo final caminando',
          detail: 'Desde la Gasolinera Petroecuador en la Av. Mariscal Sucre, el recorrido a pie por Leopoldo Chávez hacia el oeste toma alrededor de 4 minutos.'
        }
      ]
    },
    {
      id: 'walk',
      label: 'Referencias locales',
      summary: 'Puntos clave en el sector Guamaní - Cornejo para ubicar rápidamente el templo.',
      estimatedNote: 'Explora todos estos puntos directamente en el Mapa 3D',
      steps: [
        {
          title: 'Gasolinera Petroecuador y Retén de Guamaní',
          detail: 'La gasolinera en Av. Mariscal Sucre y Leopoldo Chávez está a 350 m al este; el Retén Policial de Guamaní (UPC) se ubica a 780 m al sureste.'
        },
        {
          title: 'Escuela María Isabel Ruilova y Camal Metropolitano',
          detail: 'Si vienes desde la zona norte o alta de Guamaní, la Escuela María Isabel Ruilova queda a 410 m al noroeste de la esquina de Leopoldo Chávez y Francisco Campos.'
        },
        {
          title: 'Centro de Salud Tipo C y recepción en puerta',
          detail: 'Al cruzar la Av. Maldonado se ubica el Centro de Salud Guamaní Tipo C. Al llegar al templo, nuestro equipo de bienvenida te recibe en la puerta principal.'
        }
      ]
    }
  ],
  landmarks: [
    {
      id: 'lm-gasolinera',
      title: 'Gasolinera Petroecuador (350 m)',
      detail: 'Sobre la Av. Mariscal Sucre, esquina con Leopoldo Chávez: el punto más directo para girar hacia el templo.'
    },
    {
      id: 'lm-reten',
      title: 'Retén Policial de Guamaní (780 m)',
      detail: 'Referencia conocida sobre la Av. Mariscal Sucre al sur del sector, junto a la Plazoleta de Guamaní.'
    },
    {
      id: 'lm-ecovia',
      title: 'Paradas Ecovía Caupicho y Santo Tomás',
      detail: 'Acceso desde la Av. Pedro Vicente Maldonado y el Centro de Salud Guamaní Tipo C.'
    }
  ],
  firstVisitHighlights: [
    {
      id: 'fv-bible',
      icon: 'shield',
      title: 'Predicación expositiva de las Escrituras',
      description: 'La Palabra de Dios ocupa el lugar central en cada reunión. Proclamamos el consejo de Dios pasaje por pasaje, llamando a la fe en Cristo y a la obediencia (2 Timoteo 4:2).'
    },
    {
      id: 'fv-time',
      icon: 'clock',
      title: 'Adoración reverente y centrada en Cristo',
      description: 'Nuestros cultos dominicales duran aproximadamente dos horas e incluyen lectura pública de las Escrituras, oración congregacional, cánticos bíblicos y predicación.'
    },
    {
      id: 'fv-family',
      icon: 'users',
      title: 'Comunión en el Cuerpo de Cristo',
      description: 'Recibimos con amor fraternal a familias, jóvenes, niños y visitantes, buscando edificarnos mutuamente en la doctrina de los apóstoles y la oración (Hechos 2:42).'
    },
    {
      id: 'fv-welcome',
      icon: 'heart',
      title: 'Un corazón dispuesto ante Dios',
      description: 'El Señor mira el corazón y no las apariencias (1 Samuel 16:7). Te animamos a venir con modestia, reverencia y disposición para escuchar Su Palabra; si no tienes Biblia, te facilitaremos una.'
    }
  ],
  faqs: [
    {
      id: 'faq-register',
      question: '¿Debo registrarme o cumplir algún requisito para asistir?',
      answer: 'Ninguno. Todas nuestras reuniones son abiertas para todo aquel que desee escuchar el Evangelio y adorar al Señor. Puedes acompañarnos directamente en cualquiera de los horarios publicados.'
    },
    {
      id: 'faq-service',
      question: '¿Cómo se desarrolla un culto dominical?',
      answer: 'Nos reunimos con orden y reverencia alrededor de los medios de gracia establecidos en las Escrituras: oración congregacional, lectura bíblica, alabanza centrada en Dios y predicación expositiva.'
    },
    {
      id: 'faq-bible',
      question: '¿Debo llevar mi propia Biblia?',
      answer: 'Te animamos a traer tu Biblia para seguir la lectura y examinar cada enseñanza a la luz de las Escrituras. Si aún no tienes una, con gusto te prestaremos un ejemplar al llegar.'
    },
    {
      id: 'faq-online',
      question: '¿Qué hago si por enfermedad o distancia no puedo asistir presencialmente?',
      answer: 'Aunque la comunión presencial de la iglesia es irremplazable (Hebreos 10:25), transmitimos nuestros cultos en la sección En vivo y conservamos las predicaciones en la Biblioteca de Sermones para quienes no pueden congregarse.'
    }
  ]
};
