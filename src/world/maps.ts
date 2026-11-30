import type { TileType, ZoneId, ZoneMap } from '../types';

const CHAR_TO_TILE: Record<string, TileType> = {
  '#': 'lab_wall',
  '.': 'lab_floor',
  'D': 'lab_desk',
  'H': 'heal_station',
  'O': 'pedestal',
  'S': 'sign',
  ',': 'grass',
  'g': 'tall_grass',
  '_': 'path',
  'T': 'tree',
  '~': 'water',
  '*': 'flower',
  'm': 'mist_grass',
  'I': 'ice_rock',
  'P': 'pine',
  'f': 'plant_floor',
  'W': 'plant_wall',
  '=': 'pipe',
  's': 'steam_grate',
  'b': 'basalt',
  'x': 'plasma_grass',
  'a': 'gym_floor',
  'G': 'gym_wall',
  'r': 'trophy_mat',
  '@': 'portal',
};

function parseGrid(rows: string[]): TileType[][] {
  return rows.map((row) =>
    row.split('').map((ch) => {
      const tile = CHAR_TO_TILE[ch];
      if (!tile) {
        throw new Error(`Carácter de mapa desconocido: "${ch}"`);
      }
      return tile;
    })
  );
}

const LAB_ROWS = [
  '##########################',
  '#........................#',
  '#..DDDD..........O.O.O...#',
  '#........................#',
  '#.....H..................#',
  '#........................#',
  '#........................#',
  '#..DD..............DD....#',
  '#..DD..............DD....#',
  '#........................#',
  '#..........S.............#',
  '#........................#',
  '#........................#',
  '#........................#',
  '#........................#',
  '#........................#',
  '#...........__...........#',
  '############@@############',
];

const PRADERA_ROWS = [
  'TTTTTTTTTTTT@@TTTTTTTTTTTT',
  'T,,,,gggg,,,__,,,gggg,,,,T',
  'T,,,gggggg,,__,,gggggg,,,T',
  'T,,gggggg,,S__,,,ggggg,,,T',
  'T,,,,**,,,,,__,,,,,**,,,,T',
  'T,,,,,,,,,,,__,,,,,,,,,,,T',
  'T~~,,,,,,,,,__,,,,,,,**,,T',
  'T~~~,,,,,,,,__,,,,,,,,,,,T',
  'T~~,,,,____________......@'.replace('.', '_').replace('.', '_').replace('.', '_').replace('.', '_').replace('.', '_').replace('.', '_'),
  'T,,,,,,_,,,,__,,,,,,,,,,,@',
  'T,,**,,_,,,,__,,,,gggg,,,T',
  'T,,,,,,_,,,,__,,,,gggg,,,T',
  'T,,,gggg,,,,__,,,,gggg,,,T',
  'T,,,gggggg,,__,,,,**,,,,,T',
  'T,,,ggggg,,,__,,,,,,,,,,,T',
  'T,,,,,**,,,,__,,,,,,~~~,,T',
  'T,,,,,,,,,,,__,,,,,,~~~,,T',
  'TTTTTTTTTTTT@@TTTTTTTTTTTT',
];
// Ensure exact 26-char width on row 8 of PRADERA_ROWS:
PRADERA_ROWS[8] = 'T~~,,,,__________________@';

const BOSQUE_ROWS = [
  'PPPPPPPPPPPPPPPPPPPPPPPPPP',
  'P,,,,,,,,I,,,,,,,,,,,,,,,P',
  'P,,mmmm,,,,,,mmmm,,,I,,,,P',
  'P,,mmmmmm,,,,mmmmmm,,,,,,P',
  'P,,mmmm,,,,,,mmmm,,,,,,,,P',
  'P,,,,,,,,__,,,,,,,,,,,,,,P',
  'P,,,,I,,,__,,,,,,mmmm,,,,P',
  'P,,,,S___,,,,,,,,mmmmmm,,P',
  '@________,,,,,,,,mmmm,,,,P',
  '@___,,,,,__,,,,,,,,,,,,,,P',
  'P,,,,,,,,__,,,I,,,,,,,,,,P',
  'P,,mmmm,,__,,,,,,,mmmm,,,P',
  'P,,mmmm,,____,,,,,mmmm,,,P',
  'P,,mmmm,,,,,,__,,,mmmm,,,P',
  'P,,,,,I,,,,,,__,,,,,,,,,,P',
  'P,,,,,,,,,,,,__,,,,I,,,,,P',
  'P,,,,,,,,,,,,__,,,,,,,,,,P',
  'PPPPPPPPPPPP@@PPPPPPPPPPPP',
];

const PLANTA_ROWS = [
  'WWWWWWWWWWWW@@WWWWWWWWWWWW',
  'Wfffffffffff__fffffffffffW',
  'Wff===ffffff__ffffff===ffW',
  'Wfffffffffff__fffffffffffW',
  'WffffHffffff__fffsssssfffW',
  'Wfffffffffff__fffsssssfffW',
  'Wffsssssffff__fffsssssfffW',
  'Wffsssssffff__fffffffffffW',
  'Wffsssssffff_____________@',
  'Wfffffffffff_____________@',
  'Wfffffffffff__fffffffffffW',
  'Wff===ffffff__fffsssssfffW',
  'Wfffffffffff__fffsssssfffW',
  'Wffsssssffff__fffsssssfffW',
  'Wffsssssffff__fffffffffffW',
  'Wfffffffffff__fff===fffffW',
  'WffffffffffffffffffffffffW',
  'WWWWWWWWWWWWWWWWWWWWWWWWWW',
];

const CENTRAL_ROWS = [
  'GGGGGGGGGGGG@@GGGGGGGGGGGG',
  'Gbbbbbbbbbbb__bbbbbbbbbbbG',
  'Gbbxxxxbbbbb__bbbbbxxxxbbG',
  'Gbbxxxxbbbbb__bbbbbxxxxbbG',
  'Gbbbbbbbbbbb__bbbbbbbbbbbG',
  'Gbbxxxxbbbbb__bbbbbxxxxbbG',
  'GbbbbbbbHbbb__bbbbbbbbbbbG',
  'Gbbbbbbbbbbb__bbbbbbbbbbbG',
  '@_____________bbbbbbbbbbbG',
  '@_____________bbbbbbbbbbbG',
  'GbbbbbbGGGG_GGGGbbbbbbbbbG',
  'GbbbbbbGaaaaaaaGbbbxxxxbbG',
  'GbbbbbbGaaaaaaaGbbbxxxxbbG',
  'GbbbbbbGaaararaGbbbbbbbbbG',
  'GbbbbbbGaaararaGbbbbbbbbbG',
  'GbbbbbbGaaaaaaaGbbbbbbbbbG',
  'GbbbbbbGGGGGGGGGbbbbbbbbbG',
  'GGGGGGGGGGGGGGGGGGGGGGGGGG',
];

export const ZONES: Record<ZoneId, ZoneMap> = {
  lab: {
    id: 'lab',
    name: 'Laboratorio del Prof. Carnot',
    subtitle: 'Inicio y Estación de Equilibrio Térmico',
    topics: ['ley_cero_primera'],
    width: 26,
    height: 18,
    tiles: parseGrid(LAB_ROWS),
    portals: [
      { x: 12, y: 17, targetZone: 'pradera', targetX: 12, targetY: 1, targetFacing: 'down' },
      { x: 13, y: 17, targetZone: 'pradera', targetX: 13, targetY: 1, targetFacing: 'down' },
    ],
    npcs: [
      {
        id: 'prof_carnot',
        name: 'Prof. Carnot',
        role: 'Director del Laboratorio',
        sprite: 'prof_carnot',
        x: 12,
        y: 5,
        facing: 'down',
        dialogue: [
          '¡Bienvenido a Poketermo! Aquí entrenarás tu equipo respondiendo desafíos de Termodinámica para Ingeniería.',
          'Recuerda que los ataques difíciles infligen más daño y multiplican tu racha, y siempre puedes abrir el Formulario (tecla F) sin perder turno.',
          'Sal por el sur hacia la Pradera Isotérmica para comenzar tu recorrido hasta el Gimnasio del Dr. Boltzmann.',
        ],
      },
      {
        id: 'asistente_lab',
        name: 'Asistente Clara',
        role: 'Estación de Equilibrio Térmico',
        sprite: 'nurse',
        x: 7,
        y: 4,
        facing: 'down',
        healsTeam: true,
        dialogue: [
          '¡He restaurado el equilibrio térmico de todo tu equipo! Tus Termomon están al 100 % de PS.',
        ],
      },
    ],
    signs: [
      {
        x: 11,
        y: 10,
        title: 'Tablero del Laboratorio',
        text: 'Controles: WASD o Flechas para caminar | E / Espacio para hablar o curar en la cruz roja | T = Termodex | F = Formulario | P = Reporte.',
      },
    ],
    encounters: [],
  },

  pradera: {
    id: 'pradera',
    name: 'Pradera Isotérmica',
    subtitle: 'Ley Cero, 1.ª Ley y Gases Ideales / Reales',
    topics: ['ley_cero_primera', 'gases_ideales_reales'],
    width: 26,
    height: 18,
    tiles: parseGrid(PRADERA_ROWS),
    portals: [
      { x: 12, y: 0, targetZone: 'lab', targetX: 12, targetY: 16, targetFacing: 'up' },
      { x: 13, y: 0, targetZone: 'lab', targetX: 13, targetY: 16, targetFacing: 'up' },
      { x: 25, y: 8, targetZone: 'bosque', targetX: 1, targetY: 8, targetFacing: 'right' },
      { x: 25, y: 9, targetZone: 'bosque', targetX: 1, targetY: 9, targetFacing: 'right' },
      { x: 12, y: 17, targetZone: 'planta', targetX: 12, targetY: 1, targetFacing: 'down' },
      { x: 13, y: 17, targetZone: 'planta', targetX: 13, targetY: 1, targetFacing: 'down' },
    ],
    npcs: [
      {
        id: 'guia_gases',
        name: 'Tesista Andrés',
        role: 'Investigador de Gases Reales',
        sprite: 'trainer_m',
        x: 8,
        y: 9,
        facing: 'down',
        dialogue: [
          'Consejo para tus batallas: el modelo de gas ideal (PV = nRT) falla a altas presiones o bajas temperaturas cerca de la saturación.',
          'Ahí usamos el factor de compresibilidad Z = Pv/(RT) y las propiedades reducidas P_R = P/P_cr y T_R = T/T_cr.',
        ],
      },
      {
        id: 'trainer_nadia',
        name: 'Estudiante Nadia',
        role: 'Retadora de 1.ª Ley',
        sprite: 'trainer_f',
        x: 15,
        y: 11,
        facing: 'left',
        dialogue: [
          '¡Ya dominé la convención ΔU = Q − W! ¡Enfrentemos nuestros equipos!',
        ],
        trainer: {
          id: 'trainer_nadia',
          title: 'Estudiante Nadia',
          introDialogue: 'Estudiante Nadia: "¡Veamos qué tanto dominas gases ideales y Primera Ley!"',
          victoryDialogue: '¡Excelente dominio de signos y ecuaciones de estado! Toma unas Termobolas extra.',
          rewardTermobolas: 4,
          rewardPociones: 2,
          party: [
            { speciesId: 'boylox', level: 4 },
            { speciesId: 'vanderon', level: 5 },
          ],
        },
      },
    ],
    signs: [
      {
        x: 11,
        y: 3,
        title: 'Ruta Termodinámica',
        text: 'Norte: Laboratorio | Este: Bosque Adiabático (Procesos y Fases) | Sur: Planta de Flujo Estacionario (Turbinas, Bombas y Toberas).',
      },
    ],
    encounters: [
      { speciesId: 'termito', minLevel: 2, maxLevel: 4, weight: 30 },
      { speciesId: 'joulin', minLevel: 3, maxLevel: 5, weight: 25 },
      { speciesId: 'boylox', minLevel: 3, maxLevel: 5, weight: 25 },
      { speciesId: 'vanderon', minLevel: 4, maxLevel: 6, weight: 12 },
      { speciesId: 'isobaro', minLevel: 4, maxLevel: 5, weight: 8 },
    ],
  },

  bosque: {
    id: 'bosque',
    name: 'Bosque Adiabático',
    subtitle: 'Procesos Termodinámicos y Cambios de Fase',
    topics: ['procesos_fases', 'gases_ideales_reales'],
    width: 26,
    height: 18,
    tiles: parseGrid(BOSQUE_ROWS),
    portals: [
      { x: 0, y: 8, targetZone: 'pradera', targetX: 24, targetY: 8, targetFacing: 'left' },
      { x: 0, y: 9, targetZone: 'pradera', targetX: 24, targetY: 9, targetFacing: 'left' },
      { x: 12, y: 17, targetZone: 'central', targetX: 12, targetY: 1, targetFacing: 'down' },
      { x: 13, y: 17, targetZone: 'central', targetX: 13, targetY: 1, targetFacing: 'down' },
    ],
    npcs: [
      {
        id: 'guia_fases',
        name: 'Monitora Valeria',
        role: 'Especialista en Vapor',
        sprite: 'nurse',
        x: 11,
        y: 5,
        facing: 'down',
        dialogue: [
          'Dentro de la campana de saturación, presión y temperatura son dependientes: T = T_sat(P).',
          'Usa la calidad x = m_vapor / m_total para interpolar propiedades: h = h_f + x·(h_g − h_f).',
        ],
      },
      {
        id: 'trainer_mateo',
        name: 'Auxiliar Mateo',
        role: 'Guardián de la Campana T-s',
        sprite: 'trainer_m',
        x: 15,
        y: 12,
        facing: 'left',
        dialogue: [
          '¡En este bosque nadie pasa calor! Todo proceso es adiabático.',
        ],
        trainer: {
          id: 'trainer_mateo',
          title: 'Auxiliar Mateo',
          introDialogue: 'Auxiliar Mateo: "¡Pon a prueba tus conocimientos de PV^k y cambios de fase!"',
          victoryDialogue: '¡Impresionante! Estás listo para la Central de Entropía al sur.',
          rewardTermobolas: 4,
          rewardPociones: 2,
          party: [
            { speciesId: 'adiabatix', level: 6 },
            { speciesId: 'latentix', level: 7 },
          ],
        },
      },
    ],
    signs: [
      {
        x: 5,
        y: 7,
        title: 'Bosque Adiabático',
        text: 'Camina sobre la niebla verde para encontrar Termomon de fases y procesos. Sur: Central de Entropía.',
      },
    ],
    encounters: [
      { speciesId: 'adiabatix', minLevel: 5, maxLevel: 7, weight: 28 },
      { speciesId: 'latentix', minLevel: 5, maxLevel: 7, weight: 28 },
      { speciesId: 'isobaro', minLevel: 5, maxLevel: 6, weight: 20 },
      { speciesId: 'cryon', minLevel: 5, maxLevel: 7, weight: 14 },
      { speciesId: 'vanderon', minLevel: 6, maxLevel: 7, weight: 10 },
    ],
  },

  planta: {
    id: 'planta',
    name: 'Planta de Flujo Estacionario',
    subtitle: 'Turbinas, Compresores, Bombas, Toberas y Válvulas',
    topics: ['flujo_estacionario'],
    width: 26,
    height: 18,
    tiles: parseGrid(PLANTA_ROWS),
    portals: [
      { x: 12, y: 0, targetZone: 'pradera', targetX: 12, targetY: 16, targetFacing: 'up' },
      { x: 13, y: 0, targetZone: 'pradera', targetX: 13, targetY: 16, targetFacing: 'up' },
      { x: 25, y: 8, targetZone: 'central', targetX: 1, targetY: 8, targetFacing: 'right' },
      { x: 25, y: 9, targetZone: 'central', targetX: 1, targetY: 9, targetFacing: 'right' },
    ],
    npcs: [
      {
        id: 'ing_sofia',
        name: 'Ing. Sofía',
        role: 'Jefa de Planta Térmica',
        sprite: 'engineer',
        x: 7,
        y: 5,
        facing: 'down',
        dialogue: [
          'En volúmenes de control usamos entalpía h = u + Pv porque el trabajo de flujo ya viene incluido.',
          'Recuerda: Ẇ_turbina = ṁ(h₁ − h₂), w_bomba ≈ v·ΔP, y en toberas V₂ = √(2000·Δh[kJ/kg]).',
        ],
      },
      {
        id: 'trainer_lucas',
        name: 'Operador Lucas',
        role: 'Técnico de Turbomáquinas',
        sprite: 'engineer',
        x: 17,
        y: 10,
        facing: 'left',
        dialogue: [
          '¡Mis turbinas y compresores trabajan al 100 % de flujo estacionario!',
        ],
        trainer: {
          id: 'trainer_lucas',
          title: 'Operador Lucas',
          introDialogue: 'Operador Lucas: "¡Demuestra que sabes balancear turbinas, bombas y toberas!"',
          victoryDialogue: '¡Tremendo cálculo entálpico! Tienes el nivel para enfrentar al Dr. Boltzmann al este.',
          rewardTermobolas: 5,
          rewardPociones: 3,
          party: [
            { speciesId: 'toberon', level: 7 },
            { speciesId: 'compresorx', level: 8 },
            { speciesId: 'turbin', level: 8 },
          ],
        },
      },
    ],
    signs: [],
    encounters: [
      { speciesId: 'turbin', minLevel: 6, maxLevel: 8, weight: 28 },
      { speciesId: 'compresorx', minLevel: 6, maxLevel: 8, weight: 28 },
      { speciesId: 'toberon', minLevel: 6, maxLevel: 8, weight: 24 },
      { speciesId: 'vaporin', minLevel: 6, maxLevel: 8, weight: 12 },
      { speciesId: 'joulin', minLevel: 6, maxLevel: 7, weight: 8 },
    ],
  },

  central: {
    id: 'central',
    name: 'Central de Entropía y Gimnasio',
    subtitle: '2.ª Ley, Entropía, Carnot y Ciclos de Potencia',
    topics: ['segunda_ley_entropia', 'ciclos_maquinas'],
    width: 26,
    height: 18,
    tiles: parseGrid(CENTRAL_ROWS),
    portals: [
      { x: 12, y: 0, targetZone: 'bosque', targetX: 12, targetY: 16, targetFacing: 'up' },
      { x: 13, y: 0, targetZone: 'bosque', targetX: 13, targetY: 16, targetFacing: 'up' },
      { x: 0, y: 8, targetZone: 'planta', targetX: 24, targetY: 8, targetFacing: 'left' },
      { x: 0, y: 9, targetZone: 'planta', targetX: 24, targetY: 9, targetFacing: 'left' },
    ],
    npcs: [
      {
        id: 'dr_boltzmann',
        name: 'Dr. Boltzmann',
        role: 'Líder del Gimnasio Termodinámico',
        sprite: 'gym_leader',
        x: 12,
        y: 13,
        facing: 'up',
        dialogue: [
          '¡Has recorrido todas las leyes y máquinas térmicas para llegar aquí!',
          '¡Demuéstrame tu dominio de la Segunda Ley, entropía y ciclos de Carnot para ganar la Medalla de Carnot!',
        ],
        trainer: {
          id: 'dr_boltzmann',
          title: 'Líder Dr. Boltzmann',
          introDialogue: 'Líder Dr. Boltzmann: "¡Que comience el examen definitivo de Entropía y Máquinas Térmicas!"',
          victoryDialogue: '¡Extraordinario! Has superado el límite práctico y dominado la Termodinámica. ¡La Medalla de Carnot es tuya!',
          rewardTermobolas: 8,
          rewardPociones: 5,
          isGymLeader: true,
          party: [
            { speciesId: 'turbin', level: 9 },
            { speciesId: 'entropix', level: 10 },
            { speciesId: 'carnotaur', level: 11 },
          ],
        },
      },
    ],
    signs: [],
    encounters: [
      { speciesId: 'entropix', minLevel: 8, maxLevel: 10, weight: 35 },
      { speciesId: 'carnotaur', minLevel: 9, maxLevel: 11, weight: 25 },
      { speciesId: 'turbin', minLevel: 8, maxLevel: 10, weight: 22 },
      { speciesId: 'adiabatix', minLevel: 8, maxLevel: 9, weight: 18 },
    ],
  },
};

export function isSolidTile(tile: TileType): boolean {
  return (
    tile === 'lab_wall' ||
    tile === 'lab_desk' ||
    tile === 'heal_station' ||
    tile === 'pedestal' ||
    tile === 'sign' ||
    tile === 'tree' ||
    tile === 'water' ||
    tile === 'ice_rock' ||
    tile === 'pine' ||
    tile === 'plant_wall' ||
    tile === 'pipe' ||
    tile === 'gym_wall'
  );
}

export function isEncounterTile(tile: TileType): boolean {
  return (
    tile === 'tall_grass' ||
    tile === 'mist_grass' ||
    tile === 'steam_grate' ||
    tile === 'plasma_grass'
  );
}
