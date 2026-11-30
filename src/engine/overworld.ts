import type { Direction, NpcDef, Portal, WildEncounterEntry, ZoneId, ZoneMap } from '../types';
import { audio } from './audio';
import { getCharacterSprite, getTileSprite, TILE_SIZE } from './sprites';
import { isEncounterTile, isSolidTile, ZONES } from '../world/maps';

export interface OverworldCallbacks {
  getPlayerPosition: () => { zoneId: ZoneId; x: number; y: number; facing: Direction };
  setPlayerPosition: (zoneId: ZoneId, x: number, y: number, facing: Direction) => void;
  onZoneChanged: (zone: ZoneMap) => void;
  onWildEncounter: (zone: ZoneMap, entry: WildEncounterEntry) => void;
  onInteractNpc: (npc: NpcDef) => void;
  onInteractHealStation: () => void;
  onInteractSign: (title: string, text: string) => void;
  isTrainerDefeated: (trainerId: string) => boolean;
}

export class OverworldEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private cb: OverworldCallbacks;

  private keysDown = new Set<string>();
  private externalDir: Direction | null = null;
  private paused = false;
  private rafId = 0;
  private lastTs = 0;

  // Smooth tile interpolation
  private moving = false;
  private moveProgress = 0;
  private fromX = 0;
  private fromY = 0;
  private toX = 0;
  private toY = 0;
  private stepToggle = false;
  private stepsSinceEncounter = 3;

  private zoneBannerTimer = 0;
  private zoneBannerText = '';

  constructor(canvas: HTMLCanvasElement, callbacks: OverworldCallbacks) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d')!;
    this.ctx.imageSmoothingEnabled = false;
    this.cb = callbacks;

    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
  }

  public destroy(): void {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
  }

  public start(): void {
    const { zoneId } = this.cb.getPlayerPosition();
    this.showZoneBanner(ZONES[zoneId]);
    this.lastTs = performance.now();
    const tick = (ts: number) => {
      const dt = Math.min(0.05, (ts - this.lastTs) / 1000);
      this.lastTs = ts;
      this.update(dt);
      this.render();
      this.rafId = requestAnimationFrame(tick);
    };
    this.rafId = requestAnimationFrame(tick);
  }

  public setPaused(p: boolean): void {
    this.paused = p;
    if (p) {
      this.keysDown.clear();
      this.externalDir = null;
    }
  }

  public setDirectionInput(dir: Direction | null): void {
    this.externalDir = dir;
  }

  public showZoneBanner(zone: ZoneMap): void {
    this.zoneBannerText = `${zone.name} — ${zone.subtitle}`;
    this.zoneBannerTimer = 2.8;
  }

  public triggerInteract(): void {
    if (this.paused || this.moving) return;
    const pos = this.cb.getPlayerPosition();
    const zone = ZONES[pos.zoneId];
    const [dx, dy] = this.dirDelta(pos.facing);
    const tx = pos.x + dx;
    const ty = pos.y + dy;

    // Check NPC directly in front
    const npc = zone.npcs.find((n) => n.x === tx && n.y === ty);
    if (npc) {
      audio.play('blip');
      this.cb.onInteractNpc(npc);
      return;
    }

    // Check tile in front
    if (ty >= 0 && ty < zone.height && tx >= 0 && tx < zone.width) {
      const tile = zone.tiles[ty][tx];
      if (tile === 'heal_station') {
        audio.play('heal');
        this.cb.onInteractHealStation();
        return;
      }
      if (tile === 'sign') {
        const sign = zone.signs.find((s) => s.x === tx && s.y === ty);
        if (sign) {
          audio.play('blip');
          this.cb.onInteractSign(sign.title, sign.text);
          return;
        }
      }
      if (tile === 'pedestal') {
        audio.play('blip');
        this.cb.onInteractSign(
          'Cápsula de Termomon',
          'Vitrina calibrada del laboratorio. ¡Tu Termomon inicial ya viaja contigo!'
        );
      }
    }
  }

  private handleKeyDown = (e: KeyboardEvent) => {
    const code = e.code;
    if (
      ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space'].includes(code) &&
      !this.paused
    ) {
      e.preventDefault();
    }
    if (this.paused) return;

    this.keysDown.add(code);
    if (code === 'KeyE' || code === 'Enter' || code === 'Space') {
      this.triggerInteract();
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keysDown.delete(e.code);
  };

  private getActiveDirection(): Direction | null {
    if (this.externalDir) return this.externalDir;
    if (this.keysDown.has('KeyW') || this.keysDown.has('ArrowUp')) return 'up';
    if (this.keysDown.has('KeyS') || this.keysDown.has('ArrowDown')) return 'down';
    if (this.keysDown.has('KeyA') || this.keysDown.has('ArrowLeft')) return 'left';
    if (this.keysDown.has('KeyD') || this.keysDown.has('ArrowRight')) return 'right';
    return null;
  }

  private dirDelta(dir: Direction): [number, number] {
    switch (dir) {
      case 'up':
        return [0, -1];
      case 'down':
        return [0, 1];
      case 'left':
        return [-1, 0];
      case 'right':
        return [1, 0];
    }
  }

  private update(dt: number): void {
    if (this.zoneBannerTimer > 0) {
      this.zoneBannerTimer = Math.max(0, this.zoneBannerTimer - dt);
    }
    if (this.paused) return;

    const pos = this.cb.getPlayerPosition();
    const zone = ZONES[pos.zoneId];

    if (this.moving) {
      this.moveProgress += dt * 6.5; // ~154ms per tile
      if (this.moveProgress >= 1) {
        this.moving = false;
        this.moveProgress = 0;
        this.cb.setPlayerPosition(pos.zoneId, this.toX, this.toY, pos.facing);
        this.onArrivedAtTile(zone, this.toX, this.toY);
      }
      return;
    }

    const dir = this.getActiveDirection();
    if (!dir) return;

    const [dx, dy] = this.dirDelta(dir);
    const nx = pos.x + dx;
    const ny = pos.y + dy;

    if (dir !== pos.facing) {
      this.cb.setPlayerPosition(pos.zoneId, pos.x, pos.y, dir);
    }

    if (nx < 0 || nx >= zone.width || ny < 0 || ny >= zone.height) return;

    const targetTile = zone.tiles[ny][nx];
    if (isSolidTile(targetTile)) return;
    if (zone.npcs.some((n) => n.x === nx && n.y === ny)) return;

    this.moving = true;
    this.moveProgress = 0;
    this.fromX = pos.x;
    this.fromY = pos.y;
    this.toX = nx;
    this.toY = ny;
    this.stepToggle = !this.stepToggle;
    audio.play('step');
  }

  private onArrivedAtTile(zone: ZoneMap, x: number, y: number): void {
    // 1. Check portals
    const portal: Portal | undefined = zone.portals.find((p) => p.x === x && p.y === y);
    if (portal) {
      const nextZone = ZONES[portal.targetZone];
      this.cb.setPlayerPosition(
        portal.targetZone,
        portal.targetX,
        portal.targetY,
        portal.targetFacing
      );
      this.stepsSinceEncounter = 3;
      this.showZoneBanner(nextZone);
      this.cb.onZoneChanged(nextZone);
      return;
    }

    // 2. Wild encounters
    const tile = zone.tiles[y][x];
    if (isEncounterTile(tile) && zone.encounters.length > 0) {
      this.stepsSinceEncounter += 1;
      if (this.stepsSinceEncounter >= 3 && Math.random() < 0.16) {
        this.stepsSinceEncounter = 0;
        const picked = this.pickEncounter(zone.encounters);
        audio.play('encounter');
        this.cb.onWildEncounter(zone, picked);
      }
    }
  }

  private pickEncounter(list: WildEncounterEntry[]): WildEncounterEntry {
    const total = list.reduce((acc, item) => acc + item.weight, 0);
    let r = Math.random() * total;
    for (const item of list) {
      r -= item.weight;
      if (r <= 0) return item;
    }
    return list[0];
  }

  private render(): void {
    const pos = this.cb.getPlayerPosition();
    const zone = ZONES[pos.zoneId];
    const ctx = this.ctx;

    const viewW = this.canvas.width;
    const viewH = this.canvas.height;

    const interpX = this.moving
      ? this.fromX + (this.toX - this.fromX) * this.moveProgress
      : pos.x;
    const interpY = this.moving
      ? this.fromY + (this.toY - this.fromY) * this.moveProgress
      : pos.y;

    const worldW = zone.width * TILE_SIZE;
    const worldH = zone.height * TILE_SIZE;

    let camX = interpX * TILE_SIZE + TILE_SIZE / 2 - viewW / 2;
    let camY = interpY * TILE_SIZE + TILE_SIZE / 2 - viewH / 2;

    if (worldW <= viewW) {
      camX = -(viewW - worldW) / 2;
    } else {
      camX = Math.max(0, Math.min(worldW - viewW, camX));
    }

    if (worldH <= viewH) {
      camY = -(viewH - worldH) / 2;
    } else {
      camY = Math.max(0, Math.min(worldH - viewH, camY));
    }

    ctx.fillStyle = '#0f172a';
    ctx.fillRect(0, 0, viewW, viewH);

    const startCol = Math.max(0, Math.floor(camX / TILE_SIZE));
    const endCol = Math.min(zone.width - 1, Math.ceil((camX + viewW) / TILE_SIZE));
    const startRow = Math.max(0, Math.floor(camY / TILE_SIZE));
    const endRow = Math.min(zone.height - 1, Math.ceil((camY + viewH) / TILE_SIZE));

    for (let y = startRow; y <= endRow; y++) {
      for (let x = startCol; x <= endCol; x++) {
        const sprite = getTileSprite(zone.tiles[y][x]);
        ctx.drawImage(sprite, Math.round(x * TILE_SIZE - camX), Math.round(y * TILE_SIZE - camY));
      }
    }

    // Draw NPCs
    for (const npc of zone.npcs) {
      const sx = Math.round(npc.x * TILE_SIZE - camX);
      const sy = Math.round(npc.y * TILE_SIZE - camY);
      const sprite = getCharacterSprite(npc.sprite, npc.facing, 0);
      ctx.drawImage(sprite, sx, sy);

      // Indicator badge above undefeated trainers or healing NPC
      if (npc.trainer && !this.cb.isTrainerDefeated(npc.trainer.id)) {
        ctx.fillStyle = npc.trainer.isGymLeader ? '#f59e0b' : '#ef4444';
        ctx.fillRect(sx + 11, sy - 10, 10, 10);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px monospace';
        ctx.fillText('!', sx + 14, sy - 2);
      } else if (npc.healsTeam) {
        ctx.fillStyle = '#10b981';
        ctx.fillRect(sx + 10, sy - 10, 12, 10);
        ctx.fillStyle = '#ffffff';
        ctx.font = 'bold 9px monospace';
        ctx.fillText('+', sx + 13, sy - 2);
      }
    }

    // Draw player
    const walkFrame = this.moving ? (this.stepToggle ? 1 : 2) : 0;
    const playerSprite = getCharacterSprite('player', pos.facing, walkFrame);
    ctx.drawImage(
      playerSprite,
      Math.round(interpX * TILE_SIZE - camX),
      Math.round(interpY * TILE_SIZE - camY)
    );

    // Subtle zone banner on transition
    if (this.zoneBannerTimer > 0) {
      const alpha = Math.min(1, this.zoneBannerTimer);
      ctx.save();
      ctx.globalAlpha = alpha * 0.9;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(16, 14, Math.min(viewW - 32, 520), 34);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2;
      ctx.strokeRect(16, 14, Math.min(viewW - 32, 520), 34);
      ctx.fillStyle = '#f8fafc';
      ctx.font = 'bold 13px system-ui, sans-serif';
      ctx.fillText(this.zoneBannerText, 28, 35);
      ctx.restore();
    }
  }
}
