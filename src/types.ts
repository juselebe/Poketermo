export type TopicId =
  | 'ley_cero_primera'
  | 'gases_ideales_reales'
  | 'procesos_fases'
  | 'flujo_estacionario'
  | 'segunda_ley_entropia'
  | 'ciclos_maquinas';

export type Difficulty = 'facil' | 'medio' | 'dificil';

export type CreatureType = 'termico' | 'gas' | 'fase' | 'flujo' | 'entropia';

export type DiagramKey =
  | 'pv_isobaric'
  | 'pv_isothermal'
  | 'pv_adiabatic'
  | 'ts_dome'
  | 'turbine'
  | 'compressor'
  | 'pump'
  | 'nozzle'
  | 'throttle'
  | 'carnot';

export interface MoveSpec {
  id: string;
  name: string;
  difficulty: Difficulty;
  power: number;
  description: string;
}

export interface CreatureSpecies {
  id: string;
  dexNumber: number;
  name: string;
  type: CreatureType;
  isStarter?: boolean;
  baseHp: number;
  baseAtk: number;
  baseDef: number;
  baseSpd: number;
  catchRate: number;
  zones: ZoneId[];
  concept: string;
  lore: string;
  moves: [MoveSpec, MoveSpec, MoveSpec];
}

export interface CreatureInstance {
  uid: string;
  speciesId: string;
  level: number;
  xp: number;
  nextLevelXp: number;
  maxHp: number;
  hp: number;
  atk: number;
  def: number;
  spd: number;
}

export interface Question {
  id: string;
  topic: TopicId;
  difficulty: Difficulty;
  prompt: string;
  options: [string, string, string, string];
  correctIndex: 0 | 1 | 2 | 3;
  formula: string;
  explanation: string;
  diagram?: DiagramKey;
}

export type ZoneId = 'lab' | 'pradera' | 'bosque' | 'planta' | 'central';

export type TileType =
  | 'lab_floor'
  | 'lab_wall'
  | 'lab_desk'
  | 'heal_station'
  | 'pedestal'
  | 'sign'
  | 'grass'
  | 'tall_grass'
  | 'path'
  | 'tree'
  | 'water'
  | 'flower'
  | 'mist_grass'
  | 'ice_rock'
  | 'pine'
  | 'plant_floor'
  | 'plant_wall'
  | 'pipe'
  | 'steam_grate'
  | 'basalt'
  | 'plasma_grass'
  | 'gym_floor'
  | 'gym_wall'
  | 'trophy_mat'
  | 'portal';

export type Direction = 'up' | 'down' | 'left' | 'right';

export type NpcSpriteKind =
  | 'prof_carnot'
  | 'nurse'
  | 'trainer_f'
  | 'trainer_m'
  | 'engineer'
  | 'gym_leader';

export interface TrainerPartyEntry {
  speciesId: string;
  level: number;
}

export interface NpcDef {
  id: string;
  name: string;
  role: string;
  sprite: NpcSpriteKind;
  x: number;
  y: number;
  facing: Direction;
  dialogue: string[];
  healsTeam?: boolean;
  trainer?: {
    id: string;
    title: string;
    introDialogue: string;
    victoryDialogue: string;
    rewardTermobolas: number;
    rewardPociones: number;
    isGymLeader?: boolean;
    party: TrainerPartyEntry[];
  };
}

export interface Portal {
  x: number;
  y: number;
  targetZone: ZoneId;
  targetX: number;
  targetY: number;
  targetFacing: Direction;
}

export interface WildEncounterEntry {
  speciesId: string;
  minLevel: number;
  maxLevel: number;
  weight: number;
}

export interface ZoneMap {
  id: ZoneId;
  name: string;
  subtitle: string;
  topics: TopicId[];
  width: number;
  height: number;
  tiles: TileType[][];
  portals: Portal[];
  npcs: NpcDef[];
  signs: Array<{ x: number; y: number; title: string; text: string }>;
  encounters: WildEncounterEntry[];
}

export interface Inventory {
  termobolas: number;
  pociones: number;
  elixires: number;
}

export interface TopicStats {
  answered: number;
  correct: number;
}

export interface SaveData {
  version: number;
  playerName: string;
  zoneId: ZoneId;
  playerX: number;
  playerY: number;
  playerFacing: Direction;
  starterChosen: boolean;
  team: CreatureInstance[];
  storage: CreatureInstance[];
  seenSpecies: string[];
  caughtSpecies: string[];
  defeatedTrainers: string[];
  badges: string[];
  inventory: Inventory;
  statsByTopic: Record<TopicId, TopicStats>;
  reviewQueue: string[];
  bestStreak: number;
  currentStreak: number;
  totalBattlesWon: number;
}

export const TOPIC_LABELS: Record<TopicId, string> = {
  ley_cero_primera: 'Ley Cero y 1.ª Ley',
  gases_ideales_reales: 'Gases Ideales y Reales',
  procesos_fases: 'Procesos y Cambios de Fase',
  flujo_estacionario: 'Flujo Estacionario y Máquinas',
  segunda_ley_entropia: '2.ª Ley y Entropía',
  ciclos_maquinas: 'Ciclos y Máquinas Térmicas',
};

export const TYPE_LABELS: Record<CreatureType, string> = {
  termico: 'Térmico',
  gas: 'Gas',
  fase: 'Fase',
  flujo: 'Flujo',
  entropia: 'Entropía',
};

export const DIFFICULTY_LABELS: Record<Difficulty, string> = {
  facil: 'Fácil',
  medio: 'Medio',
  dificil: 'Difícil',
};
