export interface MoodScriptureVerse {
  readonly reference: string;
  readonly text: string;
}

export interface ScriptureMoodTopic {
  readonly id: string;
  readonly label: string;
  readonly intro: string;
  readonly relatedGuideSlug?: string;
  readonly verses: readonly MoodScriptureVerse[];
}

export const SCRIPTURE_MOOD_TOPICS: readonly ScriptureMoodTopic[] = [
  {
    id: 'tristeza',
    label: 'Tristeza y depresión',
    intro: 'Cuando el corazón pesa y sientes que se acaban las fuerzas, Dios permanece cerca de ti.',
    relatedGuideSlug: 'cuando-atraviesas-depresion',
    verses: [
      {
        reference: 'Salmo 34:18',
        text: 'Cercano está Jehová a los quebrantados de corazón; y salva a los contritos de espíritu.'
      },
      {
        reference: 'Salmo 42:11',
        text: '¿Por qué te abates, oh alma mía, y por qué te turbas dentro de mí? Espera en Dios; porque aún he de alabarle, salvación mía y Dios mío.'
      },
      {
        reference: 'Mateo 11:28',
        text: 'Venid a mí todos los que estáis trabajados y cargados, y yo os haré descansar.'
      },
      {
        reference: 'Salmo 147:3',
        text: 'Él sana a los quebrantados de corazón, y venda sus heridas.'
      }
    ]
  },
  {
    id: 'ansiedad',
    label: 'Ansiedad y miedo',
    intro: 'Cuando la mente no descansa y el futuro preocupa, entrega cada carga en las manos del Señor.',
    relatedGuideSlug: 'paz-en-medio-de-la-ansiedad',
    verses: [
      {
        reference: 'Filipenses 4:6-7',
        text: 'Por nada estéis afanosos, sino sean conocidas vuestras peticiones delante de Dios en toda oración y ruego, con acción de gracias. Y la paz de Dios, que sobrepasa todo entendimiento, guardará vuestros corazones y vuestros pensamientos en Cristo Jesús.'
      },
      {
        reference: '1 Pedro 5:7',
        text: 'Echando toda vuestra ansiedad sobre él, porque él tiene cuidado de vosotros.'
      },
      {
        reference: 'Isaías 41:10',
        text: 'No temas, porque yo estoy contigo; no desmayes, porque yo soy tu Dios que te esfuerzo; siempre te ayudaré, siempre te sustentaré con la diestra de mi justicia.'
      },
      {
        reference: 'Juan 14:27',
        text: 'La paz os dejo, mi paz os doy; yo no os la doy como el mundo la da. No se turbe vuestro corazón, ni tenga miedo.'
      }
    ]
  },
  {
    id: 'soledad',
    label: 'Soledad',
    intro: 'Aun cuando te sientas incomprendido o apartado, el Señor promete nunca dejarte ni desampararte.',
    verses: [
      {
        reference: 'Deuteronomio 31:8',
        text: 'Y Jehová va delante de ti; él estará contigo, no te dejará, ni te desamparará; no temas ni te intimides.'
      },
      {
        reference: 'Salmo 27:10',
        text: 'Aunque mi padre y mi madre me dejaran, con todo, Jehová me recogerá.'
      },
      {
        reference: 'Mateo 28:20',
        text: 'Y he aquí yo estoy con vosotros todos los días, hasta el fin del mundo.'
      },
      {
        reference: 'Salmo 139:7-10',
        text: '¿A dónde me iré de tu Espíritu? ¿Y a dónde huiré de tu presencia? Aun allí me guiará tu mano, y me asirá tu diestra.'
      }
    ]
  },
  {
    id: 'duelo',
    label: 'Duelo y pérdida',
    intro: 'En el dolor de la despedida, Cristo comparte tus lágrimas y sostiene tu esperanza.',
    relatedGuideSlug: 'consuelo-en-el-duelo',
    verses: [
      {
        reference: 'Salmo 23:4',
        text: 'Aunque ande en valle de sombra de muerte, no temeré mal alguno, porque tú estarás conmigo; tu vara y tu cayado me infundirán aliento.'
      },
      {
        reference: '2 Corintios 1:3-4',
        text: 'Bendito sea el Dios y Padre de nuestro Señor Jesucristo, Padre de misericordias y Dios de toda consolación, el cual nos consuela en todas nuestras tribulaciones.'
      },
      {
        reference: 'Apocalipsis 21:4',
        text: 'Enjugará Dios toda lágrima de los ojos de ellos; y ya no habrá muerte, ni habrá más llanto, ni clamor, ni dolor; porque las primeras cosas pasaron.'
      },
      {
        reference: 'Mateo 5:4',
        text: 'Bienaventurados los que lloran, porque ellos recibirán consolación.'
      }
    ]
  },
  {
    id: 'culpa',
    label: 'Culpa y perdón',
    intro: 'Cuando el pasado acusa tu conciencia, recuerda la suficiencia de la gracia y el perdón en Cristo.',
    verses: [
      {
        reference: '1 Juan 1:9',
        text: 'Si confesamos nuestros pecados, él es fiel y justo para perdonar nuestros pecados, y limpiarnos de toda maldad.'
      },
      {
        reference: 'Romanos 8:1',
        text: 'Ahora, pues, ninguna condenación hay para los que están en Cristo Jesús.'
      },
      {
        reference: 'Salmo 103:12',
        text: 'Cuanto está lejos el oriente del occidente, hizo alejar de nosotros nuestras rebeliones.'
      },
      {
        reference: 'Isaías 1:18',
        text: 'Si vuestros pecados fueren como la grana, como la nieve serán emblanquecidos; si fueren rojos como el carmesí, vendrán a ser como blanca lana.'
      }
    ]
  },
  {
    id: 'cansancio',
    label: 'Cansancio y desánimo',
    intro: 'Cuando sientes que no puedes dar un paso más, el Señor renueva tus fuerzas cada mañana.',
    verses: [
      {
        reference: 'Isaías 40:29-31',
        text: 'Él da esfuerzo al cansado, y multiplica las fuerzas al que no tiene ningunas. Pero los que esperan a Jehová tendrán nuevas fuerzas; levantarán alas como las águilas.'
      },
      {
        reference: 'Lamentaciones 3:22-23',
        text: 'Por la misericordia de Jehová no hemos sido consumidos, porque nunca decayeron sus misericordias. Nuevas son cada mañana; grande es tu fidelidad.'
      },
      {
        reference: '2 Corintios 12:9',
        text: 'Bástate mi gracia; porque mi poder se perfecciona en la debilidad.'
      },
      {
        reference: 'Gálatas 6:9',
        text: 'No nos cansemos, pues, de hacer bien; porque a su tiempo segaremos, si no desmayamos.'
      }
    ]
  },
  {
    id: 'dudas',
    label: 'Dudas y dirección',
    intro: 'Cuando no ves con claridad el camino delante, Dios promete sabiduría a quien se la pide con sinceridad.',
    verses: [
      {
        reference: 'Proverbios 3:5-6',
        text: 'Fíate de Jehová de todo tu corazón, y no te apoyes en tu propia prudencia. Reconócelo en todos tus caminos, y él enderezará tus veredas.'
      },
      {
        reference: 'Santiago 1:5',
        text: 'Y si alguno de vosotros tiene falta de sabiduría, pídala a Dios, el cual da a todos abundantemente y sin reproche, y le será dada.'
      },
      {
        reference: 'Salmo 119:105',
        text: 'Lámpara es a mis pies tu palabra, y lumbrera a mi camino.'
      },
      {
        reference: 'Marcos 9:24',
        text: 'Creo; ayuda mi incredulidad.'
      }
    ]
  },
  {
    id: 'salvacion',
    label: 'Salvación y nueva vida',
    intro: 'La promesa segura de vida eterna para todo aquel que se arrepiente y confía en Jesucristo.',
    relatedGuideSlug: 'como-ser-salvo',
    verses: [
      {
        reference: 'Juan 3:16',
        text: 'Porque de tal manera amó Dios al mundo, que ha dado a su Hijo unigénito, para que todo aquel que en él cree, no se pierda, mas tenga vida eterna.'
      },
      {
        reference: 'Romanos 10:9',
        text: 'Que si confesares con tu boca que Jesús es el Señor, y creyeres en tu corazón que Dios le levantó de los muertos, serás salvo.'
      },
      {
        reference: 'Efesios 2:8-9',
        text: 'Porque por gracia sois salvos por medio de la fe; y esto no de vosotros, pues es don de Dios; no por obras, para que nadie se gloríe.'
      },
      {
        reference: '2 Corintios 5:17',
        text: 'De modo que si alguno está en Cristo, nueva criatura es; las cosas viejas pasaron; he aquí todas son hechas nuevas.'
      }
    ]
  }
];
