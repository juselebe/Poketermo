import { saveProgressToServer } from '../api/client';
import { applyXpGain, createCreatureInstance, CREATURE_MAP } from '../data/creatures';
import {
  TOPIC_LABELS,
  type CreatureInstance,
  type Direction,
  type SaveData,
  type TopicId,
  type ZoneId,
} from '../types';

const SAVE_KEY_PREFIX = 'poketermo_save_v1_';

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'error' | 'preview';

export function createEmptySave(playerName = 'Estudiante'): SaveData {
  return {
    version: 1,
    playerName,
    zoneId: 'lab',
    playerX: 12,
    playerY: 10,
    playerFacing: 'up',
    starterChosen: false,
    team: [],
    storage: [],
    seenSpecies: [],
    caughtSpecies: [],
    defeatedTrainers: [],
    badges: [],
    inventory: {
      termobolas: 8,
      pociones: 4,
      elixires: 2,
    },
    statsByTopic: {
      ley_cero_primera: { answered: 0, correct: 0 },
      gases_ideales_reales: { answered: 0, correct: 0 },
      procesos_fases: { answered: 0, correct: 0 },
      flujo_estacionario: { answered: 0, correct: 0 },
      segunda_ley_entropia: { answered: 0, correct: 0 },
      ciclos_maquinas: { answered: 0, correct: 0 },
    },
    reviewQueue: [],
    bestStreak: 0,
    currentStreak: 0,
    totalBattlesWon: 0,
  };
}

export class GameStateManager {
  public data: SaveData;
  public userKey = 'preview';
  public syncToServer = false;
  public syncStatus: SyncStatus = 'idle';
  public onSyncStatusChange?: (status: SyncStatus) => void;

  private syncTimer: number | null = null;

  constructor() {
    this.data = createEmptySave();
  }

  private getStorageKey(): string {
    return `${SAVE_KEY_PREFIX}${this.userKey}`;
  }

  private setSyncStatus(status: SyncStatus): void {
    this.syncStatus = status;
    this.onSyncStatusChange?.(status);
  }

  public hydrateForStudent(cedula: string, displayName: string, serverSave: SaveData | null): void {
    this.userKey = cedula;
    this.syncToServer = true;

    const label = displayName.trim() || cedula;
    if (serverSave && serverSave.version === 1 && serverSave.statsByTopic) {
      this.data = serverSave;
      if (displayName.trim()) {
        this.data.playerName = displayName.trim();
      }
      this.writeLocalCache();
      this.setSyncStatus('saved');
      return;
    }

    const local = this.loadLocalCache();
    if (local) {
      this.data = local;
      if (displayName.trim()) this.data.playerName = displayName.trim();
      this.scheduleServerSync();
      return;
    }

    this.data = createEmptySave(label);
    this.writeLocalCache();
    this.scheduleServerSync();
  }

  public hydrateForPreview(): void {
    this.userKey = 'preview';
    this.syncToServer = false;
    this.data = this.loadLocalCache() ?? createEmptySave('Docente (Vista previa)');
    this.setSyncStatus('preview');
  }

  public hasExistingSave(): boolean {
    return Boolean(this.data.starterChosen && this.data.team && this.data.team.length > 0);
  }

  private loadLocalCache(): SaveData | null {
    try {
      const raw = localStorage.getItem(this.getStorageKey());
      if (!raw) return null;
      const parsed = JSON.parse(raw) as SaveData;
      if (parsed && parsed.version === 1 && parsed.statsByTopic) {
        return parsed;
      }
      return null;
    } catch {
      return null;
    }
  }

  private writeLocalCache(): void {
    try {
      localStorage.setItem(this.getStorageKey(), JSON.stringify(this.data));
    } catch {
      // ignore quota/private mode errors
    }
  }

  public save(): void {
    this.writeLocalCache();
    if (this.syncToServer) {
      this.scheduleServerSync();
    }
  }

  public scheduleServerSync(): void {
    if (!this.syncToServer) return;
    this.setSyncStatus('saving');
    if (this.syncTimer !== null) {
      window.clearTimeout(this.syncTimer);
    }
    this.syncTimer = window.setTimeout(() => {
      this.syncTimer = null;
      void this.flushServerSync();
    }, 650);
  }

  public async flushServerSync(): Promise<void> {
    if (!this.syncToServer) return;
    if (this.syncTimer !== null) {
      window.clearTimeout(this.syncTimer);
      this.syncTimer = null;
    }
    this.setSyncStatus('saving');
    try {
      await saveProgressToServer(this.data);
      this.setSyncStatus('saved');
    } catch {
      this.setSyncStatus('error');
    }
  }

  public resetNewGame(): void {
    const keepName = this.data.playerName || 'Estudiante';
    this.data = createEmptySave(keepName);
    this.save();
  }

  public chooseStarter(speciesId: string): void {
    const starter = createCreatureInstance(speciesId, 5);
    this.data.team = [starter];
    this.data.starterChosen = true;
    this.markSeen(speciesId);
    this.markCaught(speciesId);
    this.save();
    void this.flushServerSync();
  }

  public setPosition(zoneId: ZoneId, x: number, y: number, facing: Direction): void {
    this.data.zoneId = zoneId;
    this.data.playerX = x;
    this.data.playerY = y;
    this.data.playerFacing = facing;
    this.save();
  }

  public markSeen(speciesId: string): void {
    if (!this.data.seenSpecies.includes(speciesId)) {
      this.data.seenSpecies.push(speciesId);
    }
  }

  public markCaught(speciesId: string): void {
    this.markSeen(speciesId);
    if (!this.data.caughtSpecies.includes(speciesId)) {
      this.data.caughtSpecies.push(speciesId);
    }
  }

  public addCapturedCreature(creature: CreatureInstance): 'team' | 'storage' {
    this.markCaught(creature.speciesId);
    if (this.data.team.length < 6) {
      this.data.team.push(creature);
      this.save();
      return 'team';
    }
    this.data.storage.push(creature);
    this.save();
    return 'storage';
  }

  public healAllTeam(): void {
    for (const c of this.data.team) {
      c.hp = c.maxHp;
    }
    this.save();
  }

  public getFirstAliveIndex(): number {
    return this.data.team.findIndex((c) => c.hp > 0);
  }

  public swapTeamLead(index: number): void {
    if (index <= 0 || index >= this.data.team.length) return;
    const temp = this.data.team[0];
    this.data.team[0] = this.data.team[index];
    this.data.team[index] = temp;
    this.save();
  }

  public swapTeamWithStorage(teamIdx: number, storageIdx: number): void {
    const t = this.data.team[teamIdx];
    const s = this.data.storage[storageIdx];
    if (!t || !s) return;
    this.data.team[teamIdx] = s;
    this.data.storage[storageIdx] = t;
    this.save();
  }

  public usePotionOn(index: number, isElixir = false): boolean {
    const target = this.data.team[index];
    if (!target || target.hp <= 0 || target.hp >= target.maxHp) return false;
    if (isElixir) {
      if (this.data.inventory.elixires <= 0) return false;
      this.data.inventory.elixires -= 1;
      target.hp = target.maxHp;
    } else {
      if (this.data.inventory.pociones <= 0) return false;
      this.data.inventory.pociones -= 1;
      target.hp = Math.min(target.maxHp, target.hp + Math.max(25, Math.round(target.maxHp * 0.5)));
    }
    this.save();
    return true;
  }

  public recordQuestionResult(questionId: string, topic: TopicId, isCorrect: boolean): void {
    const bucket = this.data.statsByTopic[topic];
    bucket.answered += 1;
    if (isCorrect) {
      bucket.correct += 1;
      this.data.currentStreak += 1;
      if (this.data.currentStreak > this.data.bestStreak) {
        this.data.bestStreak = this.data.currentStreak;
      }
      this.data.reviewQueue = this.data.reviewQueue.filter((id) => id !== questionId);
    } else {
      this.data.currentStreak = 0;
      if (!this.data.reviewQueue.includes(questionId)) {
        this.data.reviewQueue.push(questionId);
      }
    }
    this.save();
  }

  public awardXpToCreature(index: number, xp: number) {
    const c = this.data.team[index];
    if (!c) return { leveledUp: false, levelsGained: 0, newLevel: 1 };
    const res = applyXpGain(c, xp);
    this.save();
    return res;
  }

  public recoverToLab(): void {
    this.data.zoneId = 'lab';
    this.data.playerX = 12;
    this.data.playerY = 10;
    this.data.playerFacing = 'down';
    this.healAllTeam();
    this.save();
  }

  public getOverallAccuracy(): { answered: number; correct: number; pct: number } {
    let answered = 0;
    let correct = 0;
    for (const s of Object.values(this.data.statsByTopic)) {
      answered += s.answered;
      correct += s.correct;
    }
    return {
      answered,
      correct,
      pct: answered > 0 ? Math.round((correct / answered) * 100) : 0,
    };
  }

  public exportProgressReport(): string {
    const overall = this.getOverallAccuracy();
    const lines: string[] = [
      '======================================================',
      '   POKETERMO — REPORTE DE DESEMPEÑO EN TERMODINÁMICA',
      '======================================================',
      `Cédula / Usuario: ${this.userKey}`,
      `Estudiante: ${this.data.playerName}`,
      `Fecha: ${new Date().toLocaleString('es-ES')}`,
      `Termomon capturados (especies): ${this.data.caughtSpecies.length} / ${Object.keys(CREATURE_MAP).length}`,
      `Batallas ganadas: ${this.data.totalBattlesWon}`,
      `Medallas: ${this.data.badges.length > 0 ? this.data.badges.join(', ') : 'Ninguna aún'}`,
      `Precisión global: ${overall.correct} / ${overall.answered} (${overall.pct} %)`,
      `Mejor racha de aciertos: ${this.data.bestStreak}`,
      '',
      '--- DESEMPEÑO POR UNIDAD DEL TEMARIO ---',
    ];

    (Object.keys(TOPIC_LABELS) as TopicId[]).forEach((topic) => {
      const s = this.data.statsByTopic[topic];
      const pct = s.answered > 0 ? Math.round((s.correct / s.answered) * 100) : 0;
      lines.push(
        `• ${TOPIC_LABELS[topic]}: ${s.correct}/${s.answered} correctas (${pct} %)`
      );
    });

    lines.push('');
    lines.push('--- EQUIPO ACTUAL ---');
    this.data.team.forEach((c, idx) => {
      const sp = CREATURE_MAP[c.speciesId];
      lines.push(`${idx + 1}. ${sp?.name ?? c.speciesId} (Nv. ${c.level}) — PS ${c.hp}/${c.maxHp}`);
    });
    lines.push('======================================================');
    return lines.join('\n');
  }
}
