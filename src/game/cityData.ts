export const CITY_W = 1600;
export const CITY_H = 1200;

export type BuildingTemplate =
  | 'home' | 'shop' | 'house' | 'bakery' | 'tavern'
  | 'library' | 'forge' | 'herbalist' | 'hall' | 'clockshop';

export interface NpcSpec {
  /** unique id for dialogue rotation / talked tracking */
  id: string;
  name: string;
  x: number;
  y: number;
  /** 'bandit' = citizen sheet, 'hero' = hero sheet (tinted). Scale for kids. */
  sheet: 'bandit' | 'hero';
  tint?: number;
  scale?: number;
  facing?: 'down' | 'up' | 'left' | 'right';
  lines: (talkCount: number) => string[];
}

export interface BuildingSpec {
  id: string;
  name: string;
  /** exterior: bottom-center of facade sprite */
  x: number;
  y: number;
  w: number;
  h: number;
  variant: number; // facade texture variant 0..2
  enterable: boolean;
  template?: BuildingTemplate;
  npcs: NpcSpec[];
  /** Item granted by the chest inside, if any. Exactly half of enterables have one. */
  chestItem?: string;
  examines: { id: string; label: string; text: string; x: number; y: number }[];
  interiorHint?: string;
}

const L = (...lines: string[]) => (_n: number) => lines;

export const BUILDINGS: BuildingSpec[] = [
  // ---- Row A (north street, front faces south) ---------------------------
  {
    id: 'home', name: 'Tu casa', x: 176, y: 248, w: 128, h: 112, variant: 0, enterable: true,
    template: 'home',
    npcs: [],
    examines: [
      { id: 'bed', label: 'Tu cama', text: 'Tu cama, junto a las de tus hermanos. Todavía guarda el calor del sueño raro de esta mañana: una ciudad de nieve que no paraba de crecer.', x: 402, y: 168 },
      { id: 'wardrobe', label: 'El armario', text: 'El armario entreabierto: bufandas, un jersey que pica y la carta sin abrir de ayer. La dejarás para después: hoy apetece pasear.', x: 52, y: 118 },
      { id: 'window', label: 'La ventana', text: 'A través del cristal, Villaescarcha amanece bajo la nieve. Huele a pan, a chimenea y a calle mojada.', x: 330, y: 102 },
    ],
  },
  {
    id: 'bakery', name: 'Panadería La Espiga Dorada', x: 512, y: 248, w: 144, h: 118, variant: 1, enterable: true,
    template: 'bakery',
    chestItem: 'Pan de jengibre aún tibio',
    npcs: [{
      id: 'baker', name: 'Pilar, la panadera', x: 256, y: 152, sheet: 'bandit', tint: 0xffd9b8, facing: 'down',
      lines: (n) => n === 0
        ? ['¡Pero si es nuestro dormilón! Llevas toda la mañana sin aparecer.', 'Anoche soñé que nevaba para siempre… y míranos: nevando.', 'Pasa, huele, cotillea. Si el baúl de atrás sigue cerrado, igual es tuyo.']
        : ['El pan de jengibre de hoy tiene forma de copo. Ni a propósito me saldría.', 'La taberna siempre huele mejor a estas horas, no te lo voy a negar.'],
    }],
    examines: [
      { id: 'oven', label: 'El horno', text: 'El horno ruge bajito. Dentro se dora la tanda de la mañana y huele a mantequilla derretida.', x: 110, y: 84 },
      { id: 'shelf', label: 'Las estanterías', text: 'Pan de pueblo, trenzas dulces y bollos con azúcar escarchada. Todo ordenado como si Pilar temiera al desorden más que al frío.', x: 400, y: 72 },
    ],
  },
  {
    id: 'mirahouse', name: 'Casa de Mira', x: 1120, y: 248, w: 120, h: 110, variant: 2, enterable: true,
    template: 'house',
    chestItem: 'Carta ilustrada de Mira',
    npcs: [{
      id: 'mira', name: 'Mira', x: 230, y: 140, sheet: 'bandit', tint: 0xbfe0ff, facing: 'left',
      lines: (n) => n === 0
        ? ['¿Has dormido bien? Dicen que anoche todo el pueblo soñó lo mismo. Una ciudad… más grande.', 'Yo soñé esta casa, pero con flores en la ventana en pleno invierno.', 'Si encuentras mi carta ilustrada en el baúl, tráemela. La dibujé para mi hermana.']
        : ['Sigo dándole vueltas al sueño. ¿Y si la ciudad crece cuando la recorremos?'],
    }],
    examines: [
      { id: 'flowers', label: 'Las flores del alféizar', text: 'Flores secas de otoño, atadas con una cinta azul. Mira las cambia cada semana, nieve o no nieve.', x: 390, y: 58 },
      { id: 'sewing', label: 'La mesa de costura', text: 'Hilo rojo, agujas y un abrigo a medio remendar con botones desiguales. Mira cose de noche, cuando la calle por fin calla.', x: 120, y: 170 },
    ],
  },
  {
    id: 'clockshop', name: 'Relojería El Péndulo', x: 1440, y: 248, w: 128, h: 114, variant: 0, enterable: true,
    template: 'clockshop',
    npcs: [{
      id: 'clockmaker', name: 'Don Anselmo, relojero', x: 256, y: 152, sheet: 'bandit', tint: 0xd8c8ff, facing: 'down',
      lines: (n) => n === 0
        ? ['Tic. Tac. Llegas puntual a no saber qué hora es.', 'Todos los relojes del pueblo se pararon a la misma hora anoche. Las dos y catorce.', 'Fue en el sueño, ¿verdad? Aquí todos soñamos lo mismo.']
        : ['Si un reloj se para en el sueño, ¿deberíamos despertarlo también aquí?'],
    }],
    examines: [
      { id: 'clocks', label: 'La pared de relojes', text: 'Veinte relojes, veinte horas distintas. Ninguno marca la hora real, pero Anselmo jura que todos tienen razón.', x: 400, y: 70 },
    ],
  },
  // ---- Row B (main avenue) ------------------------------------------------
  {
    id: 'tavern', name: 'Taberna El Farol de Nieve', x: 176, y: 568, w: 144, h: 118, variant: 1, enterable: true,
    template: 'tavern',
    chestItem: 'Bolsa de 25 monedas',
    npcs: [
      {
        id: 'innkeeper', name: 'Rosa, la tabernera', x: 256, y: 152, sheet: 'bandit', tint: 0xffc0c0, facing: 'down',
        lines: (n) => n === 0
          ? ['¡Anda, el dormido! Ayer te quedaste roncando en la barra, ¿eh?', 'Tranqui: aquí nadie cobra las siestas si traes buenas historias.', 'El baúl del fondo guarda las propinas. Si nadie mira… es tu día de suerte.']
          : ['Hoy la sopa lleva más zanahoria que nieve. No es broma, es progreso.'],
      },
      {
        id: 'oldman', name: 'El viejo Tomás', x: 150, y: 190, sheet: 'bandit', tint: 0xcfcfbf, facing: 'right',
        lines: (n) => n === 0
          ? ['En mis tiempos, esta calle terminaba en un campo.', 'Ahora mírala: farolas, tiendas, gente que va y viene. La ciudad creció con nosotros.']
          : ['¿Te he contado lo del campo? […] No, mejor cuéntame tú algo nuevo.'],
      },
    ],
    examines: [
      { id: 'mugs', label: 'Las jarras', text: 'Jarras de barro alineadas como soldados. Rosa dice que cada una tiene un dueño y una historia, en ese orden.', x: 400, y: 80 },
      { id: 'fireplace', label: 'La chimenea', text: 'El fuego chisporrotea y alguien ha dejado guantes mojados secándose al calor. Huelen a lana y a calle.', x: 96, y: 78 },
    ],
  },
  {
    id: 'store', name: 'Tienda General de Baltasar', x: 512, y: 568, w: 136, h: 114, variant: 2, enterable: true,
    template: 'shop',
    npcs: [{
      id: 'baltasar', name: 'Baltasar, tendero', x: 256, y: 152, sheet: 'bandit', tint: 0xffe9a8, facing: 'down',
      lines: (n) => n === 0
        ? ['Bienvenido a la única tienda que también es almacén, trastienda y chismógrafo.', 'Hay de todo: velas, sal, botones, una brújula que solo apunta a la panadería.', '¿Comprar? Hoy no fío. Hoy cotilleo gratis.']
        : ['La brújula sigue apuntando a la panadería. Empiezo a sospechar que tiene razón.'],
    }],
    examines: [
      { id: 'goods', label: 'Los estantes', text: 'Velas, jabón, sal en sacos, botones de nácar y una caja de caramelos de miel “por si llueve”. Llueve nieve, pero cuenta.', x: 120, y: 78 },
    ],
  },
  {
    id: 'library', name: 'Biblioteca de la Plaza Alta', x: 1120, y: 568, w: 144, h: 118, variant: 0, enterable: true,
    template: 'library',
    chestItem: 'Libro de cuentos de invierno',
    npcs: [{
      id: 'librarian', name: 'Irene, la bibliotecaria', x: 250, y: 140, sheet: 'bandit', tint: 0xc6ffd9, facing: 'down',
      lines: (n) => n === 0
        ? ['Shh… Perdona, es costumbre. Habla bajito pero con ganas.', 'Anoche soñé una biblioteca infinita. Al despertar, esta parecía demasiado pequeña. Quizá crezca.', 'En el baúl guardé un libro de cuentos preciosos. Si lo lees, devuélvelo… o no.']
        : ['Sigo hojeando el mismo capítulo. La ciudad, de momento, no se deja leer entera.'],
    }],
    examines: [
      { id: 'books', label: 'Las estanterías altas', text: 'Ciudades inventadas, mapas de tesoros imposibles y un atlas donde cada página es invierno. Irene lo llama “documentación”.', x: 400, y: 72 },
      { id: 'globe', label: 'El globo terráqueo', text: 'Un globo donde solo hay un pueblo con nieve y un mar de papel en blanco. Irene insiste en que es un globo “en curso”.', x: 120, y: 180 },
    ],
  },
  {
    id: 'forge', name: 'Forja de Koldo', x: 1440, y: 568, w: 136, h: 114, variant: 1, enterable: true,
    template: 'forge',
    npcs: [{
      id: 'koldo', name: 'Koldo, el herrero', x: 256, y: 130, sheet: 'bandit', tint: 0xffb08a, facing: 'down',
      lines: (n) => n === 0
        ? ['Golpea tres veces y entra. Es la contraseña.', 'El hierro canta cuando está caliente. Escucha: parece que tararea.', 'Anoche golpeé en sueños… y el yunque estaba aquí, en medio de la nieve.']
        : ['Tres golpes. Siempre tres. El cuarto es para el eco.'],
    }],
    examines: [
      { id: 'anvil', label: 'El yunque', text: 'El yunque luce más limpio que la plaza después de nevar. Koldo dice que un yunque sucio es un yunque triste.', x: 140, y: 170 },
    ],
  },
  // ---- Row C (south street) ----------------------------------------------
  {
    id: 'albahouse', name: 'Casa de los Alba', x: 176, y: 888, w: 128, h: 112, variant: 2, enterable: true,
    template: 'house',
    npcs: [
      {
        id: 'mother', name: 'Sra. Alba', x: 220, y: 150, sheet: 'bandit', tint: 0xffd0e8, facing: 'down',
        lines: (n) => n === 0
          ? ['Pasa, pasa, que fuera hace un frío de quedarse tieso.', 'Los niños han salido ya a perseguir copos. Dicen que si atrapas uno, pide un deseo.', 'Yo ya pedí el mío anoche, en el sueño. Era algo con chimeneas.']
          : ['¿Has atrapado algún copo? Los míos se derriten antes de pedir nada.'],
      },
      {
        id: 'grandpa', name: 'El abuelo Alba', x: 330, y: 170, sheet: 'bandit', tint: 0xd0e4d8, facing: 'left',
        lines: (n) => n === 0
          ? ['Siéntate si quieres. La silla buena es la de la derecha, pero no lo digas.']
          : ['La silla buena sigue siendo la de la derecha.'],
      },
    ],
    examines: [
      { id: 'photos', label: 'Las fotos viejas', text: 'Fotos borrosas de un pueblo con cuatro casas y mucho cielo. El abuelo Alba aparece en todas, incluso antes de nacer, dice él.', x: 380, y: 64 },
    ],
  },
  {
    id: 'herbalist', name: 'Herboristería La Lavanda Nevosa', x: 512, y: 888, w: 136, h: 116, variant: 0, enterable: true,
    template: 'herbalist',
    chestItem: 'Ramillete de lavanda seca',
    npcs: [{
      id: 'lavender', name: 'Clara, la herborista', x: 256, y: 118, sheet: 'bandit', tint: 0xe2c8ff, facing: 'down',
      lines: (n) => n === 0
        ? ['Huele a lavanda, a menta y un poco a misterio. Es mi especialidad.', 'Anoche soñé que las hierbas crecían entre la nieve. Al despertar, olía igual.', 'Guardo un ramillete en el baúl para quien sepa apreciar el silencio.']
        : ['La lavanda de invierno huele a verano dormido. Cuesta creerlo, pero es verdad.'],
    }],
    examines: [
      { id: 'herbs', label: 'Los manojos colgando', text: 'Manojos de hierbas cuelgan del techo como murciélagos buenos. Cada uno está etiquetado: “para el frío”, “para el sueño”, “para las ganas de pasear”.', x: 120, y: 76 },
    ],
  },
  {
    id: 'townhall', name: 'Ayuntamiento', x: 1120, y: 888, w: 152, h: 120, variant: 1, enterable: true,
    template: 'hall',
    npcs: [{
      id: 'clerk', name: 'Simo, el secretario', x: 150, y: 158, sheet: 'bandit', tint: 0xb8d8ff, facing: 'right',
      lines: (n) => n === 0
        ? ['Documentación, sello y firma. Así funciona el pueblo.', 'Ayer sellé un papel que decía “ciudad en crecimiento”. Hoy ya hay una calle más. El papel tenía razón.', 'Si ves algo raro por ahí fuera, apúntalo. Yo lo archivo todo, incluso lo imposible.']
        : ['En curso, en curso… todo está en curso. Incluso la nieve.'],
    }],
    examines: [
      { id: 'map', label: 'El mapa del pueblo', text: 'Un mapa enorme donde alguien dibuja calles nuevas con lápiz cada mañana. La tinta aún está fresca en la calle del sur.', x: 380, y: 66 },
      { id: 'bell', label: 'La campana del concejo', text: 'La campana suena a la hora exacta, incluso cuando ningún reloj la acompaña. Simo dice que la escucha mejor que a nadie.', x: 110, y: 60 },
    ],
  },
  {
    id: 'clockhouse', name: 'Casa del Relojero', x: 1440, y: 888, w: 128, h: 114, variant: 2, enterable: true,
    template: 'house',
    chestItem: 'Reloj de bolsillo parado a las 2:14',
    npcs: [{
      id: 'niece', name: 'Nube, sobrina de Anselmo', x: 240, y: 150, sheet: 'bandit', scale: 0.82, tint: 0xaef2ff, facing: 'down',
      lines: (n) => n === 0
        ? ['¡Hola! Estoy cazando copos para pedir deseos. Llevo siete.', 'El tío Anselmo guarda un reloj que se paró en un sueño. Dice que no hay que darle cuerda todavía.', '¿Crees que la ciudad sueña con nosotros o nosotros con ella?']
        : ['Ocho copos ya. El deseo se queda en secreto, pero es bonito.'],
    }],
    examines: [
      { id: 'pendulum', label: 'El reloj de pared', text: 'Un péndulo enorme marca el tiempo despacio, como si la casa respirara. Nube jura que a veces se queda mirándolo dormida.', x: 390, y: 64 },
    ],
  },
  // ---- Closed facades (density / life, doors locked) ----------------------
  { id: 'closed1', name: 'Casa cerrada', x: 672, y: 248, w: 112, h: 104, variant: 2, enterable: false, npcs: [], examines: [] },
  { id: 'closed2', name: 'Taller cerrado', x: 960, y: 248, w: 112, h: 104, variant: 1, enterable: false, npcs: [], examines: [] },
  { id: 'closed3', name: 'Casa cerrada', x: 672, y: 568, w: 112, h: 104, variant: 0, enterable: false, npcs: [], examines: [] },
  { id: 'closed4', name: 'Pensión cerrada', x: 960, y: 568, w: 112, h: 104, variant: 2, enterable: false, npcs: [], examines: [] },
  { id: 'closed5', name: 'Casa cerrada', x: 672, y: 888, w: 112, h: 104, variant: 1, enterable: false, npcs: [], examines: [] },
  { id: 'closed6', name: 'Almacén cerrado', x: 960, y: 888, w: 112, h: 104, variant: 0, enterable: false, npcs: [], examines: [] },
];

export function buildingById(id: string): BuildingSpec {
  const b = BUILDINGS.find((x) => x.id === id);
  if (!b) throw new Error(`Edificio desconocido: ${id}`);
  return b;
}

/** Rectangular walking loops (waypoints in px). Citizens follow them forever. */
export interface WalkerRoute { name: string; points: { x: number; y: number }[] }

export const WALKER_ROUTES: WalkerRoute[] = [
  { name: 'plaza', points: [{ x: 736, y: 520 }, { x: 864, y: 520 }, { x: 864, y: 632 }, { x: 736, y: 632 }] },
  { name: 'avenida', points: [{ x: 80, y: 584 }, { x: 1520, y: 584 }] },
  { name: 'avenidaSur', points: [{ x: 1520, y: 600 }, { x: 80, y: 600 }] },
  { name: 'norte', points: [{ x: 80, y: 272 }, { x: 1520, y: 272 }] },
  { name: 'sur', points: [{ x: 1520, y: 912 }, { x: 80, y: 912 }] },
  { name: 'oeste', points: [{ x: 336, y: 96 }, { x: 336, y: 1104 }] },
  { name: 'este', points: [{ x: 1264, y: 1104 }, { x: 1264, y: 96 }] },
  { name: 'centro', points: [{ x: 800, y: 96 }, { x: 800, y: 1104 }] },
  { name: 'manzanaNO', points: [{ x: 96, y: 272 }, { x: 304, y: 272 }, { x: 304, y: 352 }, { x: 96, y: 352 }] },
  { name: 'manzanaSE', points: [{ x: 1296, y: 800 }, { x: 1504, y: 800 }, { x: 1504, y: 912 }, { x: 1296, y: 912 }] },
  { name: 'parque', points: [{ x: 480, y: 1040 }, { x: 1120, y: 1040 }, { x: 1120, y: 1120 }, { x: 480, y: 1120 }] },
];

export interface WalkerSpec {
  id: string;
  name: string;
  route: number;
  tint: number;
  scale?: number;
  speed?: number;
  startAt?: number; // waypoint index offset
  lines: string[];
}

const WALK_LINES: Record<string, string[]> = {
  default: ['Bonito día para pasear, ¿no?', '¿Has visto qué bien huele la panadería hoy?', 'La nieve hace que todo suene más bajito.'],
  hurry: ['¡Perdona, llego tarde a la taberna… a cenar!', 'Voy a cazar copos. Es un trabajo serio.'],
  gossip: ['Dicen que anoche todo el pueblo soñó lo mismo…', 'La bibliotecaria lo sabe todo, pregúntale a ella.'],
};

export const WALKERS: WalkerSpec[] = [
  { id: 'w1', name: 'Vecina con cesta', route: 0, tint: 0xffffff, lines: WALK_LINES.default },
  { id: 'w2', name: 'Don Fausto', route: 0, tint: 0xd8e2ff, startAt: 2, lines: WALK_LINES.gossip },
  { id: 'w3', name: 'Niña con trineo', route: 0, tint: 0xffd3e0, scale: 0.8, speed: 66, lines: WALK_LINES.hurry },
  { id: 'w4', name: 'Comerciante', route: 1, tint: 0xffe0b0, lines: WALK_LINES.default },
  { id: 'w5', name: 'Carpintero', route: 2, tint: 0xcfe8c8, lines: WALK_LINES.default },
  { id: 'w6', name: 'Aprendiz de herrero', route: 1, tint: 0xffc9a8, startAt: 1, speed: 52, lines: WALK_LINES.hurry },
  { id: 'w7', name: 'Vecina del norte', route: 3, tint: 0xf2d8ff, lines: WALK_LINES.default },
  { id: 'w8', name: 'Don Anselmo (de paseo)', route: 3, tint: 0xd8c8ff, startAt: 1, lines: WALK_LINES.gossip },
  { id: 'w9', name: 'Niño del sur', route: 4, tint: 0xbfe8ff, scale: 0.8, speed: 62, lines: WALK_LINES.hurry },
  { id: 'w10', name: 'Leñador', route: 5, tint: 0xd6cfc0, lines: WALK_LINES.default },
  { id: 'w11', name: 'Modista', route: 6, tint: 0xffd9ec, lines: WALK_LINES.default },
  { id: 'w12', name: 'Sereno', route: 7, tint: 0xaec6e8, lines: WALK_LINES.gossip },
  { id: 'w13', name: 'Jardinera', route: 8, tint: 0xc8f0c8, speed: 30, lines: WALK_LINES.default },
  { id: 'w14', name: 'Paseante del parque', route: 10, tint: 0xffffff, speed: 34, lines: WALK_LINES.default },
  { id: 'w15', name: 'Cartero', route: 4, tint: 0xffe9a8, startAt: 1, speed: 54, lines: WALK_LINES.hurry },
];

export const PLAZA_NPCS: NpcSpec[] = [
  {
    id: 'vendor1', name: 'Vendedora de castañas', x: 752, y: 648, sheet: 'bandit', tint: 0xffc490, facing: 'up',
    lines: L('Castañas calientes, recién hechas. Cogen frío solo de mirarlas.', '¿Has probado a caminar despacio por la plaza? Se oye la nieve crujir como papel.'),
  },
  {
    id: 'hortensia', name: 'Hortensia, vecina mayor', x: 850, y: 648, sheet: 'bandit', tint: 0xe8dff0, facing: 'up',
    lines: (n) => n === 0
      ? ['Ay, qué mañana tan bonita para estar despierto… aunque sea domingo de nieve.', 'Antes aquí solo había un camino y cuatro casas. Mira ahora: ¡una ciudad!', 'Camina, entra en las casas, habla con la gente. Así se conoce un pueblo de verdad.']
      : ['Sigo pensando que la nieve de hoy sabe a menta. Será la edad.'],
  },
  {
    id: 'stallkeeper', name: 'Tendero del mercado', x: 718, y: 540, sheet: 'bandit', tint: 0xd8ffb8, facing: 'down',
    lines: L('Bufandas, guanteletes y calcetines de lana. Todo hecho a mano, menos el frío.', 'La entrada de la mina del parque sur lleva cerrada años. Mejor así, dicen los mayores.'),
  },
];

export const SIGNS: { id: string; name: string; x: number; y: number; text: string }[] = [
  { id: 'sign1', name: 'Cartel de la plaza', x: 712, y: 660, text: 'VILLAESCARCHA · Plaza Mayor. Al norte, la calle de la Panadería; al sur, la calle del Ayuntamiento. No perderse: las farolas guían.' },
  { id: 'sign2', name: 'Cartel de la avenida', x: 340, y: 616, text: 'Avenida Mayor. Taberna El Farol de Nieve a la zurda. Procura no resbalar: patinar es gratis, pero da vergüenza.' },
  { id: 'sign3', name: 'Cartel del parque', x: 800, y: 1008, text: 'Parque de la Mina. Prohibido cavar después de nevar. La entrada vieja está clausurada… por ahora.' },
];

// Wake-up scene in the bedroom, in four acts. Staging between acts (in
// InteriorScene): the brothers get up, Lucrecia kneels, Luca leaves his bed.
export const WAKE_ACT1: { speaker: string | null; text: string }[] = [
  { speaker: 'Lucrecia', text: '¡Chicos, despiértense ya mismo!' },
  { speaker: 'Luca', text: '¿Qué hora es, mami? Apagá la luz, por fa…' },
];

export const WAKE_ACT2: { speaker: string | null; text: string }[] = [
  { speaker: 'Gary', text: '¿Estás bien, mamá? ¿Estuviste tomando? ¿Estás hablando dormida? ¿Qué hora es?' },
  { speaker: 'Lucrecia', text: 'Hijos, escúchenme atentamente. Algo grave va a pasar en Córdoba.' },
  { speaker: 'Lucrecia', text: 'Tienen que irse ya mismo de acá, a la Patagonia.' },
  { speaker: 'Lucrecia', text: 'En el tren directo que inauguraron hace unos días.' },
  { speaker: 'Lucrecia', text: 'Les preparé estas tres mochilas: cada uno tiene su pasaje y algunas pertenencias.' },
  { speaker: 'Lucrecia', text: 'No tienen que mostrar su documento bajo ningún punto de vista.' },
  { speaker: 'Lucrecia', text: 'Si no, no van a poder subirse al tren. Tienen que irse antes de que sea demasiado tarde.' },
];

export const WAKE_ACT3: { speaker: string | null; text: string }[] = [
  { speaker: 'Luca', text: '¿Mamá, es en serio? ¿Qué va a pasar? ¿Tiene algo que ver con el tío Pablito?' },
  { speaker: 'Luca', text: 'Además, hoy es mi acto por el Día de la Bandera…' },
  { speaker: 'Luca', text: 'Vos sabés lo importante que es para mí: me puede ayudar a ser abanderado.' },
  { speaker: 'Gary', text: '¡Sí, mamá! ¡Íbamos a ir todos a ver cómo Luca sostenía la bandera argentina!' },
  { speaker: 'Gary', text: '¡Íbamos a comer cosas recontra ricas!' },
  { speaker: 'Gary', text: '¡Además, ni siquiera desayunamos!' },
  { speaker: 'Grimburg', text: '¡Basta! Escuchemos a nuestra madre.' },
];

export const WAKE_ACT4: { speaker: string | null; text: string }[] = [
  { speaker: 'Lucrecia', text: 'Van a salir en 30 minutos. Tienen que estar unidos.' },
  { speaker: 'Lucrecia', text: 'Perdón por no poder dar más explicaciones. Los amo, hijos. Tienen que irse ya mismo.' },
  { speaker: 'Luca', text: '¡Mamá! ¿Qué va a pasar con nuestros tíos que están en Buenos Aires cuando vuelvan?' },
  { speaker: 'Luca', text: 'Nos van a querer ver.' },
  { speaker: 'Luca', text: 'Pablito es re fuerte, fue nombrado guerrero defensor hace poco.' },
  { speaker: 'Luca', text: 'Podemos pedirle ayuda a él y al tío Bebocho.' },
];

export const WAKE_ACT5: { speaker: string | null; text: string }[] = [
  { speaker: 'Lucrecia', text: 'Hijos, pónganse toda esa ropa. Va a hacer mucho frío.' },
  { speaker: 'Lucrecia', text: 'Es de vida o muerte: tienen que irse ya mismo.' },
  { speaker: 'Lucrecia', text: 'Grimburg va a ser el responsable; si les preguntan, él es el mayor.' },
  { speaker: 'Lucrecia', text: 'Pase lo que pase, no miren hacia atrás.' },
  { speaker: 'Lucrecia', text: 'Ustedes son muy fuertes: se tienen unos a otros.' },
  { speaker: 'Lucrecia', text: 'Luca, hijo mío, te amo.' },
  { speaker: 'Lucrecia', text: 'Tu conocimiento e inteligencia son de admirar: tomá, ponete esto, te define muy bien.' },
  { speaker: 'Lucrecia', text: 'Ponete el uniforme del colegio.' },
  { speaker: 'Lucrecia', text: 'Te dejé tu cuaderno, en el que anotás todo, en tu mochila.' },
  { speaker: 'Lucrecia', text: 'Prestale mucha atención y anotá ahí tu experiencia y la de tus hermanos.' },
  { speaker: 'Lucrecia', text: 'Lo voy a leer cuando regresen. Cualquier cosa: están yendo a un viaje escolar.' },
  { speaker: 'Lucrecia', text: 'Gary, tenés mucho potencial: sos muy inteligente y capaz.' },
  { speaker: 'Lucrecia', text: 'Grimburg, cuidá de tus dos hermanos. Tomen siempre la mejor decisión.' },
];
