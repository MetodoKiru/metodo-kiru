// Causas de Ancla. Cada ficha puede tener varias.
// "claves" sirve para clasificar solas las fichas que llegan del formulario.
export const CAUSAS = [
  {
    slug: 'discapacidad',
    nombre: 'Discapacidad y neurodiversidad',
    corto: 'Discapacidad',
    claves: ['discapacidad', 'neurodiver', 'autismo', 'tea', 'tdah', 'diversidad funcional', 'inclusivo'],
    titulo: 'Voluntariado con personas con discapacidad en Madrid',
    descripcion: 'Voluntariado con personas con discapacidad, autismo o TDAH en Madrid: ocio inclusivo, acompañamiento y campamentos. Muchas plazas sin experiencia previa.',
    intro: 'Acompañar en el ocio, en una excursión o en un campamento a niños y jóvenes con discapacidad o con autismo. Suele ser el primer voluntariado de mucha gente: casi siempre te forman antes de empezar.'
  },
  {
    slug: 'infancia',
    nombre: 'Infancia y adolescencia',
    corto: 'Infancia',
    claves: ['infancia', 'nino', 'nina', 'ninos', 'menores', 'adolescen', 'juventud', 'jovenes'],
    titulo: 'Voluntariado con niños y adolescentes en Madrid',
    descripcion: 'Voluntariado con niños y adolescentes en Madrid: ocio, apoyo escolar y acompañamiento. Requisitos, horarios y certificado de horas de cada entidad.',
    intro: 'Actividades con niños y adolescentes: ocio, apoyo escolar o acompañamiento. Por ley, para trabajar con menores siempre te pedirán el certificado negativo de delitos sexuales, que es gratis y se pide en un momento.'
  },
  {
    slug: 'salud',
    nombre: 'Salud y hospitales',
    corto: 'Salud',
    claves: ['hospital', 'enferm', 'salud', 'cancer', 'paciente'],
    titulo: 'Voluntariado en hospitales y salud en Madrid',
    descripcion: 'Voluntariado en hospitales y con familias de pacientes en Madrid: acompañamiento, actividades y apoyo. Requisitos y edad mínima de cada entidad.',
    intro: 'Acompañar a pacientes o a sus familias, organizar actividades o echar una mano en la casa o el hospital. Casi siempre piden ser mayor de edad.'
  },
  {
    slug: 'mayores',
    nombre: 'Personas mayores',
    corto: 'Mayores',
    claves: ['mayores', 'tercera edad', 'soledad', 'residencia'],
    titulo: 'Voluntariado con personas mayores en Madrid',
    descripcion: 'Voluntariado con personas mayores en Madrid: acompañamiento, paseos y actividades contra la soledad no deseada.',
    intro: 'Paseos, conversación y actividades con personas mayores que viven solas o en residencias. Una o dos horas a la semana ya cambian mucho.'
  },
  {
    slug: 'inclusion-social',
    nombre: 'Inclusión social',
    corto: 'Inclusión',
    claves: ['exclusion', 'pobreza', 'migrante', 'refugiad', 'sin hogar', 'sinhogar', 'inclusion social', 'alimentos', 'comedor'],
    titulo: 'Voluntariado de inclusión social en Madrid',
    descripcion: 'Voluntariado de inclusión social en Madrid: personas sin hogar, migrantes y refugiados, bancos de alimentos y comedores.',
    intro: 'Bancos de alimentos, comedores, clases de español o acompañamiento a personas migrantes y sin hogar.'
  },
  {
    slug: 'educacion',
    nombre: 'Educación y apoyo escolar',
    corto: 'Educación',
    claves: ['educa', 'refuerzo', 'apoyo escolar', 'deberes', 'alfabetiza', 'clases'],
    titulo: 'Voluntariado de apoyo escolar en Madrid',
    descripcion: 'Voluntariado de apoyo escolar y educación en Madrid: refuerzo, deberes y alfabetización. Ideal para estudiantes de Bachillerato y universidad.',
    intro: 'Ayudar con los deberes, dar refuerzo o enseñar a leer y escribir. Encaja muy bien si estudias Bachillerato o en la universidad.'
  },
  {
    slug: 'medio-ambiente',
    nombre: 'Medio ambiente',
    corto: 'Medio ambiente',
    claves: ['ambiente', 'ambiental', 'naturaleza', 'reforest', 'limpieza', 'clima', 'huerto'],
    titulo: 'Voluntariado ambiental en Madrid',
    descripcion: 'Voluntariado ambiental en Madrid: limpiezas, reforestación, huertos y educación ambiental. Actividades puntuales de fin de semana.',
    intro: 'Limpiezas de ríos, reforestaciones, huertos urbanos o educación ambiental. Suelen ser actividades puntuales de fin de semana.'
  },
  {
    slug: 'animales',
    nombre: 'Animales',
    corto: 'Animales',
    claves: ['animal', 'protectora', 'perros', 'gatos', 'refugio'],
    titulo: 'Voluntariado con animales en Madrid',
    descripcion: 'Voluntariado con animales en Madrid: protectoras, refugios y santuarios. Edad mínima y requisitos de cada entidad.',
    intro: 'Protectoras, refugios y santuarios: paseos, limpieza, socialización y difusión para adopciones.'
  }
];

export const causaPorSlug = Object.fromEntries(CAUSAS.map(c => [c.slug, c]));
