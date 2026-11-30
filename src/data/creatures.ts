import type { CreatureInstance, CreatureSpecies, CreatureType } from '../types';

export const CREATURES: CreatureSpecies[] = [
  {
    id: 'calorix',
    dexNumber: 1,
    name: 'Calorix',
    type: 'termico',
    isStarter: true,
    baseHp: 52,
    baseAtk: 15,
    baseDef: 12,
    baseSpd: 13,
    catchRate: 0.45,
    zones: ['lab'],
    concept: 'Ley Cero y Transferencia de Calor',
    lore: 'Almacena energía térmica interna y solo entra en equilibrio cuando alcanza la misma temperatura que su entorno.',
    moves: [
      { id: 'c_f', name: 'Pulso Térmico', difficulty: 'facil', power: 20, description: 'Pregunta conceptual básica de energía y equilibrio.' },
      { id: 'c_m', name: 'Flujo Conductivo', difficulty: 'medio', power: 32, description: 'Aplicación de procesos y transferencia de calor.' },
      { id: 'c_d', name: 'Balance de 1.ª Ley', difficulty: 'dificil', power: 46, description: 'Cálculo cuantitativo con ΔU = Q − W.' },
    ],
  },
  {
    id: 'cryon',
    dexNumber: 2,
    name: 'Cryon',
    type: 'fase',
    isStarter: true,
    baseHp: 56,
    baseAtk: 13,
    baseDef: 15,
    baseSpd: 11,
    catchRate: 0.45,
    zones: ['lab', 'bosque'],
    concept: 'Subenfriamiento y Cambios de Fase',
    lore: 'Cristaliza vapor de agua al instante liberando calor latente de condensación y solidificación sin cambiar de temperatura.',
    moves: [
      { id: 'cr_f', name: 'Escarcha Latente', difficulty: 'facil', power: 19, description: 'Conceptos de fusión, saturación y temperatura.' },
      { id: 'cr_m', name: 'Domo Saturado', difficulty: 'medio', power: 33, description: 'Interpretación de campana y calidad de vapor.' },
      { id: 'cr_d', name: 'Choque Entálpico', difficulty: 'dificil', power: 45, description: 'Cálculo de entalpía y calor latente en mezclas.' },
    ],
  },
  {
    id: 'vaporin',
    dexNumber: 3,
    name: 'Vaporín',
    type: 'flujo',
    isStarter: true,
    baseHp: 50,
    baseAtk: 14,
    baseDef: 13,
    baseSpd: 16,
    catchRate: 0.45,
    zones: ['lab', 'planta'],
    concept: 'Vapor Sobrecalentado y Flujo Estacionario',
    lore: 'Nace en calderas industriales de alta presión; aprovecha diferencias de entalpía para acelerar a gran velocidad.',
    moves: [
      { id: 'v_f', name: 'Chorro de Vapor', difficulty: 'facil', power: 20, description: 'Fundamentos de flujo estacionario y entalpía.' },
      { id: 'v_m', name: 'Expansión en Tobera', difficulty: 'medio', power: 32, description: 'Análisis de dispositivos de flujo abierto.' },
      { id: 'v_d', name: 'Potencia de Caldera', difficulty: 'dificil', power: 47, description: 'Cálculo numérico de flujo másico y energía.' },
    ],
  },
  {
    id: 'termito',
    dexNumber: 4,
    name: 'Termito',
    type: 'termico',
    baseHp: 46,
    baseAtk: 12,
    baseDef: 12,
    baseSpd: 12,
    catchRate: 0.72,
    zones: ['pradera'],
    concept: 'Equilibrio Térmico y Termometría',
    lore: 'Habita en la Pradera Isotérmica. Su caparazón actúa como un termómetro de gas a volumen constante.',
    moves: [
      { id: 't_f', name: 'Contacto Cero', difficulty: 'facil', power: 18, description: 'Ley Cero y escalas absolutas de temperatura.' },
      { id: 't_m', name: 'Capacidad Calórica', difficulty: 'medio', power: 30, description: 'Relación entre Q, masa y calor específico.' },
      { id: 't_d', name: 'Mezcla Adiabática', difficulty: 'dificil', power: 42, description: 'Cálculo de temperatura final de equilibrio.' },
    ],
  },
  {
    id: 'joulin',
    dexNumber: 5,
    name: 'Joulin',
    type: 'termico',
    baseHp: 50,
    baseAtk: 14,
    baseDef: 11,
    baseSpd: 14,
    catchRate: 0.65,
    zones: ['pradera', 'planta'],
    concept: 'Equivalente Mecánico del Calor y Trabajo',
    lore: 'Agita sus aletas como las paletas del experimento de Joule, convirtiendo trabajo de flecha en energía interna.',
    moves: [
      { id: 'j_f', name: 'Giro de Paletas', difficulty: 'facil', power: 19, description: 'Convención de signos de calor y trabajo.' },
      { id: 'j_m', name: 'Trabajo de Frontera', difficulty: 'medio', power: 31, description: 'Interpretación de área bajo la curva P-V.' },
      { id: 'j_d', name: 'Integral Politérmica', difficulty: 'dificil', power: 44, description: 'Cálculo de trabajo de frontera y ΔU.' },
    ],
  },
  {
    id: 'boylox',
    dexNumber: 6,
    name: 'Boylox',
    type: 'gas',
    baseHp: 48,
    baseAtk: 13,
    baseDef: 12,
    baseSpd: 15,
    catchRate: 0.68,
    zones: ['pradera'],
    concept: 'Ecuación de Estado del Gas Ideal',
    lore: 'Se comprime al aumentar la presión manteniendo temperatura constante; obedece PV = nRT con precisión.',
    moves: [
      { id: 'b_f', name: 'Ley de Boyle', difficulty: 'facil', power: 19, description: 'Conceptos de gas ideal y constante R.' },
      { id: 'b_m', name: 'Compresión Isotérmica', difficulty: 'medio', power: 32, description: 'Cambio de estado P, V y T en gases ideales.' },
      { id: 'b_d', name: 'Estado Pv = RT', difficulty: 'dificil', power: 44, description: 'Cálculo de masa, presión o volumen específico.' },
    ],
  },
  {
    id: 'vanderon',
    dexNumber: 7,
    name: 'Vanderon',
    type: 'gas',
    baseHp: 58,
    baseAtk: 15,
    baseDef: 15,
    baseSpd: 10,
    catchRate: 0.5,
    zones: ['pradera', 'bosque'],
    concept: 'Gases Reales y Factor de Compresibilidad Z',
    lore: 'A altas presiones sus moléculas se atraen y ocupan volumen propio, desviándose del comportamiento ideal.',
    moves: [
      { id: 'vd_f', name: 'Desviación Real', difficulty: 'facil', power: 20, description: 'Condiciones donde falla el modelo de gas ideal.' },
      { id: 'vd_m', name: 'Factor Z', difficulty: 'medio', power: 34, description: 'Estados correspondientes y propiedades reducidas.' },
      { id: 'vd_d', name: 'Ecuación Van der Waals', difficulty: 'dificil', power: 47, description: 'Cálculo con Z = Pv/(RT) y parámetros a, b.' },
    ],
  },
  {
    id: 'isobaro',
    dexNumber: 8,
    name: 'Isobaro',
    type: 'gas',
    baseHp: 54,
    baseAtk: 13,
    baseDef: 14,
    baseSpd: 12,
    catchRate: 0.6,
    zones: ['pradera', 'bosque'],
    concept: 'Procesos Isobáricos e Isocóricos',
    lore: 'Su cuerpo recuerda un cilindro-émbolo sin fricción que mantiene presión constante mientras se expande.',
    moves: [
      { id: 'i_f', name: 'Émbolo Libre', difficulty: 'facil', power: 19, description: 'Identificación de trayectorias en diagramas P-V.' },
      { id: 'i_m', name: 'Relación de Mayer', difficulty: 'medio', power: 32, description: 'Uso de cp y cv en procesos de gas ideal.' },
      { id: 'i_d', name: 'Expansión Isobárica', difficulty: 'dificil', power: 45, description: 'Cálculo de trabajo W = P·ΔV y calor Q = m·cp·ΔT.' },
    ],
  },
  {
    id: 'adiabatix',
    dexNumber: 9,
    name: 'Adiabatix',
    type: 'termico',
    baseHp: 55,
    baseAtk: 16,
    baseDef: 13,
    baseSpd: 15,
    catchRate: 0.48,
    zones: ['bosque', 'central'],
    concept: 'Procesos Adiabáticos Reversibles',
    lore: 'Envuelto en una coraza perfectamente aislada (Q = 0). Toda expansión consume su energía interna.',
    moves: [
      { id: 'a_f', name: 'Escudo Aislante', difficulty: 'facil', power: 20, description: 'Propiedades de un proceso adiabático.' },
      { id: 'a_m', name: 'Curva PV^k', difficulty: 'medio', power: 33, description: 'Comparación de pendientes isotérmica vs adiabática.' },
      { id: 'a_d', name: 'Relación Isentrópica', difficulty: 'dificil', power: 47, description: 'Cálculo de trabajo y temperatura con exponente k.' },
    ],
  },
  {
    id: 'latentix',
    dexNumber: 10,
    name: 'Latentix',
    type: 'fase',
    baseHp: 60,
    baseAtk: 14,
    baseDef: 16,
    baseSpd: 11,
    catchRate: 0.52,
    zones: ['bosque'],
    concept: 'Calidad de Vapor y Campana de Saturación',
    lore: 'Coexiste simultáneamente como líquido saturado y vapor saturado dentro de la campana T-v.',
    moves: [
      { id: 'l_f', name: 'Punto Crítico', difficulty: 'facil', power: 20, description: 'Regiones de líquido comprimido, mezcla y vapor.' },
      { id: 'l_m', name: 'Título de Vapor', difficulty: 'medio', power: 33, description: 'Interpretación de calidad x y entalpía h_fg.' },
      { id: 'l_d', name: 'Mezcla Bifásica', difficulty: 'dificil', power: 46, description: 'Cálculo de v, u o h a partir de x = mg/mtot.' },
    ],
  },
  {
    id: 'turbin',
    dexNumber: 11,
    name: 'Turbin',
    type: 'flujo',
    baseHp: 58,
    baseAtk: 17,
    baseDef: 14,
    baseSpd: 16,
    catchRate: 0.45,
    zones: ['planta', 'central'],
    concept: 'Turbinas de Vapor y Gas',
    lore: 'Sus álabes giran a miles de RPM extrayendo trabajo de eje a partir de la caída de entalpía del fluido.',
    moves: [
      { id: 'tb_f', name: 'Álabes en Giro', difficulty: 'facil', power: 21, description: 'Función termodinámica de una turbina.' },
      { id: 'tb_m', name: 'Caída Entálpica', difficulty: 'medio', power: 34, description: 'Eficiencia isentrópica y flujo estacionario.' },
      { id: 'tb_d', name: 'Potencia en Eje', difficulty: 'dificil', power: 48, description: 'Cálculo de Ẇ = ṁ(h₁ − h₂) y η_T.' },
    ],
  },
  {
    id: 'compresorx',
    dexNumber: 12,
    name: 'Compresorx',
    type: 'flujo',
    baseHp: 62,
    baseAtk: 15,
    baseDef: 17,
    baseSpd: 12,
    catchRate: 0.45,
    zones: ['planta'],
    concept: 'Compresores de Gas y Bombas Hidráulicas',
    lore: 'Eleva la presión de gases y líquidos consumiendo trabajo eléctrico. Sabe que bombear líquido cuesta mucho menos que comprimir gas.',
    moves: [
      { id: 'cp_f', name: 'Presión Arriba', difficulty: 'facil', power: 20, description: 'Diferencia entre compresor y bomba.' },
      { id: 'cp_m', name: 'Trabajo de Bomba', difficulty: 'medio', power: 34, description: 'Aproximación incompresible w = v·ΔP.' },
      { id: 'cp_d', name: 'Carga Adiabática', difficulty: 'dificil', power: 48, description: 'Cálculo de potencia requerida en compresores y bombas.' },
    ],
  },
  {
    id: 'toberon',
    dexNumber: 13,
    name: 'Toberon',
    type: 'flujo',
    baseHp: 52,
    baseAtk: 16,
    baseDef: 12,
    baseSpd: 18,
    catchRate: 0.5,
    zones: ['planta'],
    concept: 'Toberas, Difusores y Estrangulamiento',
    lore: 'No tiene partes móviles ni produce trabajo en eje; acelera fluidos convirtiendo entalpía en energía cinética.',
    moves: [
      { id: 'to_f', name: 'Válvula Isentálpica', difficulty: 'facil', power: 20, description: 'Características de toberas, difusores y válvulas.' },
      { id: 'to_m', name: 'Efecto Joule-Thomson', difficulty: 'medio', power: 33, description: 'Conservación de energía sin trabajo ni calor.' },
      { id: 'to_d', name: 'Velocidad de Salida', difficulty: 'dificil', power: 47, description: 'Cálculo de V₂ = √(2·(h₁ − h₂)) con conversión a J/kg.' },
    ],
  },
  {
    id: 'entropix',
    dexNumber: 14,
    name: 'Entropix',
    type: 'entropia',
    baseHp: 64,
    baseAtk: 17,
    baseDef: 16,
    baseSpd: 14,
    catchRate: 0.38,
    zones: ['central'],
    concept: 'Segunda Ley y Generación de Entropía',
    lore: 'Señala inexorablemente la flecha del tiempo: en todo proceso real aislado, la entropía generada es positiva.',
    moves: [
      { id: 'e_f', name: 'Flecha del Tiempo', difficulty: 'facil', power: 21, description: 'Enunciados de Kelvin-Planck y Clausius.' },
      { id: 'e_m', name: 'Desigualdad Clausius', difficulty: 'medio', power: 35, description: 'Reversibilidad, irreversibilidad y S_gen.' },
      { id: 'e_d', name: 'Salto Entrópico', difficulty: 'dificil', power: 49, description: 'Cálculo de ΔS y S_gen en transferencia térmica.' },
    ],
  },
  {
    id: 'carnotaur',
    dexNumber: 15,
    name: 'Carnotaur',
    type: 'entropia',
    baseHp: 70,
    baseAtk: 18,
    baseDef: 17,
    baseSpd: 15,
    catchRate: 0.32,
    zones: ['central'],
    concept: 'Ciclo de Carnot, Rankine, Brayton y Otto',
    lore: 'El guardián supremo de la eficiencia térmica. Ninguna máquina operando entre dos focos térmicos puede superarlo.',
    moves: [
      { id: 'ca_f', name: 'Frontera de Carnot', difficulty: 'facil', power: 22, description: 'Límites de eficiencia térmica y COP.' },
      { id: 'ca_m', name: 'Ciclo de Potencia', difficulty: 'medio', power: 36, description: 'Procesos en ciclos Rankine, Brayton y Otto.' },
      { id: 'ca_d', name: 'Rendimiento Máximo', difficulty: 'dificil', power: 50, description: 'Cálculo de η_Carnot, COP_R y relación de compresión.' },
    ],
  },
];

export const CREATURE_MAP: Record<string, CreatureSpecies> = Object.fromEntries(
  CREATURES.map((c) => [c.id, c])
);

const TYPE_ADVANTAGE: Record<CreatureType, CreatureType> = {
  termico: 'fase',
  fase: 'gas',
  gas: 'flujo',
  flujo: 'entropia',
  entropia: 'termico',
};

export function getTypeMultiplier(
  attacker: CreatureType,
  defender: CreatureType
): number {
  if (TYPE_ADVANTAGE[attacker] === defender) return 1.25;
  if (TYPE_ADVANTAGE[defender] === attacker) return 0.85;
  return 1.0;
}

export function calcStatsForLevel(species: CreatureSpecies, level: number) {
  const maxHp = Math.round(species.baseHp + level * 7 + species.baseDef * 0.4);
  const atk = Math.round(species.baseAtk + level * 2.1);
  const def = Math.round(species.baseDef + level * 1.9);
  const spd = Math.round(species.baseSpd + level * 1.8);
  return { maxHp, atk, def, spd };
}

export function nextLevelXpThreshold(level: number): number {
  return Math.round(35 * Math.pow(level, 1.45));
}

export function createCreatureInstance(
  speciesId: string,
  level: number
): CreatureInstance {
  const species = CREATURE_MAP[speciesId];
  if (!species) {
    throw new Error(`Especie desconocida: ${speciesId}`);
  }
  const stats = calcStatsForLevel(species, level);
  return {
    uid: `${speciesId}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    speciesId,
    level,
    xp: 0,
    nextLevelXp: nextLevelXpThreshold(level),
    maxHp: stats.maxHp,
    hp: stats.maxHp,
    atk: stats.atk,
    def: stats.def,
    spd: stats.spd,
  };
}

export function applyXpGain(
  creature: CreatureInstance,
  xpGain: number
): { leveledUp: boolean; levelsGained: number; newLevel: number } {
  const species = CREATURE_MAP[creature.speciesId];
  creature.xp += xpGain;
  let levelsGained = 0;

  while (creature.xp >= creature.nextLevelXp && creature.level < 50) {
    creature.xp -= creature.nextLevelXp;
    creature.level += 1;
    levelsGained += 1;
    const prevMax = creature.maxHp;
    const stats = calcStatsForLevel(species, creature.level);
    creature.maxHp = stats.maxHp;
    creature.atk = stats.atk;
    creature.def = stats.def;
    creature.spd = stats.spd;
    creature.hp = Math.min(creature.maxHp, creature.hp + Math.max(2, stats.maxHp - prevMax));
    creature.nextLevelXp = nextLevelXpThreshold(creature.level);
  }

  return {
    leveledUp: levelsGained > 0,
    levelsGained,
    newLevel: creature.level,
  };
}
