import questionsJson from '../data/questions.json';
import { createCreatureInstance, CREATURE_MAP, getTypeMultiplier } from '../data/creatures';
import type { GameStateManager } from '../state/gameState';
import type {
  CreatureInstance,
  Difficulty,
  MoveSpec,
  NpcDef,
  Question,
  TopicId,
  ZoneMap,
} from '../types';

const ALL_QUESTIONS = questionsJson as Question[];

export interface BattleContext {
  kind: 'wild' | 'trainer';
  zone: ZoneMap;
  enemyParty: CreatureInstance[];
  enemyIndex: number;
  trainerNpc?: NpcDef;
  activeTeamIndex: number;
  usedQuestionIds: Set<string>;
}

export interface PendingQuestionContext {
  purpose: 'attack' | 'capture';
  move?: MoveSpec;
  question: Question;
}

export class BattleEngine {
  private state: GameStateManager;
  public ctx: BattleContext | null = null;
  public pending: PendingQuestionContext | null = null;

  constructor(state: GameStateManager) {
    this.state = state;
  }

  public startWildBattle(zone: ZoneMap, speciesId: string, level: number): BattleContext {
    const enemy = createCreatureInstance(speciesId, level);
    this.state.markSeen(speciesId);
    const activeIdx = Math.max(0, this.state.getFirstAliveIndex());
    this.ctx = {
      kind: 'wild',
      zone,
      enemyParty: [enemy],
      enemyIndex: 0,
      activeTeamIndex: activeIdx,
      usedQuestionIds: new Set<string>(),
    };
    this.pending = null;
    return this.ctx;
  }

  public startTrainerBattle(zone: ZoneMap, npc: NpcDef): BattleContext {
    const trainer = npc.trainer!;
    const party = trainer.party.map((p) => {
      this.state.markSeen(p.speciesId);
      return createCreatureInstance(p.speciesId, p.level);
    });
    const activeIdx = Math.max(0, this.state.getFirstAliveIndex());
    this.ctx = {
      kind: 'trainer',
      zone,
      enemyParty: party,
      enemyIndex: 0,
      trainerNpc: npc,
      activeTeamIndex: activeIdx,
      usedQuestionIds: new Set<string>(),
    };
    this.pending = null;
    return this.ctx;
  }

  public getPlayerCreature(): CreatureInstance {
    return this.state.data.team[this.ctx!.activeTeamIndex];
  }

  public getEnemyCreature(): CreatureInstance {
    return this.ctx!.enemyParty[this.ctx!.enemyIndex];
  }

  public pickQuestion(difficulty: Difficulty): Question {
    const ctx = this.ctx!;
    const zoneTopics = new Set<TopicId>(ctx.zone.topics);
    const reviewIds = new Set<string>(this.state.data.reviewQueue);

    const notUsed = (q: Question) => !ctx.usedQuestionIds.has(q.id);
    const byDiff = ALL_QUESTIONS.filter((q) => q.difficulty === difficulty && notUsed(q));
    const pool = byDiff.length > 0 ? byDiff : ALL_QUESTIONS.filter((q) => q.difficulty === difficulty);

    // 30% chance to reinforce a question from reviewQueue if available at same difficulty
    const reviewMatches = pool.filter((q) => reviewIds.has(q.id));
    if (reviewMatches.length > 0 && Math.random() < 0.3) {
      const picked = reviewMatches[Math.floor(Math.random() * reviewMatches.length)];
      ctx.usedQuestionIds.add(picked.id);
      return picked;
    }

    // 75% chance to pick from current zone's syllabus topics
    const zoneMatches = pool.filter((q) => zoneTopics.has(q.topic));
    if (zoneMatches.length > 0 && Math.random() < 0.78) {
      const picked = zoneMatches[Math.floor(Math.random() * zoneMatches.length)];
      ctx.usedQuestionIds.add(picked.id);
      return picked;
    }

    const picked = pool[Math.floor(Math.random() * pool.length)];
    ctx.usedQuestionIds.add(picked.id);
    return picked;
  }

  public prepareMoveQuestion(move: MoveSpec): PendingQuestionContext {
    const q = this.pickQuestion(move.difficulty);
    this.pending = { purpose: 'attack', move, question: q };
    return this.pending;
  }

  public prepareCaptureQuestion(): PendingQuestionContext {
    const q = this.pickQuestion('facil');
    this.pending = { purpose: 'capture', question: q };
    return this.pending;
  }

  public computePlayerAttack(move: MoveSpec): {
    damage: number;
    effectiveness: number;
    isCrit: boolean;
    streakBonus: number;
  } {
    const player = this.getPlayerCreature();
    const enemy = this.getEnemyCreature();
    const pSpec = CREATURE_MAP[player.speciesId];
    const eSpec = CREATURE_MAP[enemy.speciesId];

    const effectiveness = getTypeMultiplier(pSpec.type, eSpec.type);
    const streak = this.state.data.currentStreak;
    const streakBonus = streak >= 3 ? 1.15 : 1.0;
    const critChance = move.difficulty === 'dificil' ? 0.25 : move.difficulty === 'medio' ? 0.12 : 0.05;
    const isCrit = Math.random() < critChance;
    const critMult = isCrit ? 1.35 : 1.0;

    const raw =
      ((move.power * (player.atk / Math.max(8, enemy.def))) * 0.78 + 4) *
      effectiveness *
      streakBonus *
      critMult;

    const damage = Math.max(4, Math.round(raw));
    enemy.hp = Math.max(0, enemy.hp - damage);
    return { damage, effectiveness, isCrit, streakBonus };
  }

  public computeEnemyCounterattack(penaltyMultiplier = 1.0): {
    damage: number;
    moveName: string;
    effectiveness: number;
  } {
    const player = this.getPlayerCreature();
    const enemy = this.getEnemyCreature();
    const pSpec = CREATURE_MAP[player.speciesId];
    const eSpec = CREATURE_MAP[enemy.speciesId];

    const move = eSpec.moves[Math.floor(Math.random() * 2)];
    const effectiveness = getTypeMultiplier(eSpec.type, pSpec.type);

    const raw =
      ((move.power * (enemy.atk / Math.max(8, player.def))) * 0.56 + 3) *
      effectiveness *
      penaltyMultiplier;

    const damage = Math.max(3, Math.round(raw));
    player.hp = Math.max(0, player.hp - damage);
    this.state.save();
    return { damage, moveName: move.name, effectiveness };
  }

  public attemptCapture(answeredCorrect: boolean): {
    consumedBall: boolean;
    captured: boolean;
    destination: 'team' | 'storage' | null;
    probabilityPct: number;
  } {
    if (this.state.data.inventory.termobolas <= 0) {
      return { consumedBall: false, captured: false, destination: null, probabilityPct: 0 };
    }
    this.state.data.inventory.termobolas -= 1;

    const enemy = this.getEnemyCreature();
    const spec = CREATURE_MAP[enemy.speciesId];
    const hpRatio = enemy.hp / enemy.maxHp;
    const baseProb = spec.catchRate * (1.28 - 0.85 * hpRatio);
    const prob = Math.max(0.15, Math.min(0.95, baseProb + (answeredCorrect ? 0.25 : -0.15)));
    const captured = Math.random() < prob;

    let destination: 'team' | 'storage' | null = null;
    if (captured) {
      destination = this.state.addCapturedCreature(enemy);
      this.state.data.totalBattlesWon += 1;
    }
    this.state.save();

    return {
      consumedBall: true,
      captured,
      destination,
      probabilityPct: Math.round(prob * 100),
    };
  }
}
