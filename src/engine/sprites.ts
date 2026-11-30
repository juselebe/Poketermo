import type { Direction, NpcSpriteKind, TileType } from '../types';

export const TILE_SIZE = 32;

const tileCache = new Map<TileType, HTMLCanvasElement>();
const charCache = new Map<string, HTMLCanvasElement>();

function makeCanvas(w = TILE_SIZE, h = TILE_SIZE): [HTMLCanvasElement, CanvasRenderingContext2D] {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const ctx = c.getContext('2d')!;
  ctx.imageSmoothingEnabled = false;
  return [c, ctx];
}

function px(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, color: string) {
  ctx.fillStyle = color;
  ctx.fillRect(x, y, w, h);
}

export function getTileSprite(type: TileType): HTMLCanvasElement {
  const existing = tileCache.get(type);
  if (existing) return existing;

  const [c, ctx] = makeCanvas(TILE_SIZE, TILE_SIZE);

  switch (type) {
    case 'lab_floor':
      px(ctx, 0, 0, 32, 32, '#e6ecf5');
      px(ctx, 0, 0, 32, 2, '#d5dfed');
      px(ctx, 0, 0, 2, 32, '#d5dfed');
      px(ctx, 16, 16, 2, 2, '#cbd7e8');
      break;

    case 'lab_wall':
      px(ctx, 0, 0, 32, 32, '#3b4f6e');
      px(ctx, 0, 24, 32, 8, '#28364d');
      px(ctx, 2, 4, 28, 16, '#4d658a');
      px(ctx, 6, 8, 8, 8, '#7ec8e3');
      break;

    case 'lab_desk':
      px(ctx, 0, 0, 32, 32, '#e6ecf5');
      px(ctx, 2, 4, 28, 22, '#9c6b43');
      px(ctx, 2, 4, 28, 6, '#c28b5b');
      px(ctx, 6, 6, 8, 7, '#4fd1c5');
      px(ctx, 18, 6, 8, 5, '#fefcbf');
      break;

    case 'heal_station':
      px(ctx, 0, 0, 32, 32, '#e6ecf5');
      px(ctx, 3, 3, 26, 26, '#2b6cb0');
      px(ctx, 5, 5, 22, 20, '#ebf8ff');
      px(ctx, 13, 8, 6, 14, '#e53e3e');
      px(ctx, 9, 12, 14, 6, '#e53e3e');
      px(ctx, 7, 25, 18, 3, '#68d391');
      break;

    case 'pedestal':
      px(ctx, 0, 0, 32, 32, '#e6ecf5');
      px(ctx, 6, 6, 20, 22, '#718096');
      px(ctx, 8, 8, 16, 12, '#a0aec0');
      px(ctx, 11, 7, 10, 10, '#f56565');
      px(ctx, 11, 12, 10, 5, '#ffffff');
      px(ctx, 11, 11, 10, 2, '#1a202c');
      break;

    case 'sign':
      px(ctx, 0, 0, 32, 32, '#74b85b');
      px(ctx, 13, 18, 6, 11, '#7b4b2a');
      px(ctx, 4, 6, 24, 14, '#b87a46');
      px(ctx, 6, 8, 20, 10, '#e8bc82');
      px(ctx, 8, 11, 16, 2, '#5f3718');
      px(ctx, 8, 15, 12, 2, '#5f3718');
      break;

    case 'grass':
      px(ctx, 0, 0, 32, 32, '#74b85b');
      px(ctx, 4, 6, 3, 2, '#62a44a');
      px(ctx, 20, 18, 3, 2, '#62a44a');
      px(ctx, 12, 25, 2, 2, '#84c96b');
      break;

    case 'tall_grass':
      px(ctx, 0, 0, 32, 32, '#5da346');
      for (let i = 0; i < 4; i++) {
        const bx = 3 + i * 7;
        px(ctx, bx, 6, 4, 20, '#367527');
        px(ctx, bx + 1, 4, 2, 18, '#468e34');
        px(ctx, bx + 2, 10, 2, 14, '#88d66c');
      }
      break;

    case 'path':
      px(ctx, 0, 0, 32, 32, '#d8be8b');
      px(ctx, 6, 8, 4, 3, '#c4a874');
      px(ctx, 20, 22, 5, 3, '#c4a874');
      px(ctx, 14, 14, 3, 2, '#e6d2a5');
      break;

    case 'flower':
      px(ctx, 0, 0, 32, 32, '#74b85b');
      px(ctx, 7, 9, 6, 6, '#f6e05e');
      px(ctx, 9, 11, 2, 2, '#dd6b20');
      px(ctx, 19, 18, 6, 6, '#f687b3');
      px(ctx, 21, 20, 2, 2, '#fefcbf');
      break;

    case 'tree':
      px(ctx, 0, 0, 32, 32, '#5da346');
      px(ctx, 12, 20, 8, 12, '#6e4324');
      px(ctx, 4, 4, 24, 20, '#275922');
      px(ctx, 6, 2, 20, 16, '#34732e');
      px(ctx, 9, 5, 10, 7, '#4a9142');
      break;

    case 'water':
      px(ctx, 0, 0, 32, 32, '#3182ce');
      px(ctx, 4, 8, 10, 3, '#63b3ed');
      px(ctx, 16, 20, 11, 3, '#63b3ed');
      px(ctx, 8, 25, 6, 2, '#90cdf4');
      break;

    case 'mist_grass':
      px(ctx, 0, 0, 32, 32, '#3f7c74');
      for (let i = 0; i < 4; i++) {
        const bx = 3 + i * 7;
        px(ctx, bx, 7, 4, 19, '#235954');
        px(ctx, bx + 1, 5, 2, 16, '#4fd1c5');
      }
      break;

    case 'ice_rock':
      px(ctx, 0, 0, 32, 32, '#4c8b82');
      px(ctx, 5, 8, 22, 20, '#63b3ed');
      px(ctx, 7, 6, 16, 16, '#bee3f8');
      px(ctx, 10, 9, 6, 6, '#ffffff');
      break;

    case 'pine':
      px(ctx, 0, 0, 32, 32, '#4c8b82');
      px(ctx, 13, 22, 6, 10, '#5a3821');
      px(ctx, 4, 14, 24, 10, '#1e4a44');
      px(ctx, 7, 8, 18, 9, '#286159');
      px(ctx, 11, 2, 10, 8, '#367d73');
      break;

    case 'plant_floor':
      px(ctx, 0, 0, 32, 32, '#7b8794');
      px(ctx, 0, 0, 32, 2, '#616e7c');
      px(ctx, 0, 0, 2, 32, '#616e7c');
      px(ctx, 6, 6, 2, 2, '#9aa5b1');
      px(ctx, 24, 24, 2, 2, '#9aa5b1');
      break;

    case 'plant_wall':
      px(ctx, 0, 0, 32, 32, '#323f4b');
      px(ctx, 0, 22, 32, 10, '#1f2933');
      px(ctx, 4, 6, 24, 10, '#f6ad55');
      px(ctx, 8, 6, 4, 10, '#1f2933');
      px(ctx, 20, 6, 4, 10, '#1f2933');
      break;

    case 'pipe':
      px(ctx, 0, 0, 32, 32, '#7b8794');
      px(ctx, 0, 8, 32, 16, '#c05621');
      px(ctx, 0, 11, 32, 5, '#ed8936');
      px(ctx, 12, 6, 8, 20, '#9c4221');
      break;

    case 'steam_grate':
      px(ctx, 0, 0, 32, 32, '#52606d');
      for (let y = 4; y < 28; y += 6) {
        px(ctx, 4, y, 24, 3, '#1f2933');
        px(ctx, 6, y - 1, 20, 2, '#a3bffa');
      }
      break;

    case 'basalt':
      px(ctx, 0, 0, 32, 32, '#3b3347');
      px(ctx, 8, 10, 4, 4, '#4c425c');
      px(ctx, 20, 22, 5, 3, '#2d2638');
      break;

    case 'plasma_grass':
      px(ctx, 0, 0, 32, 32, '#443359');
      for (let i = 0; i < 4; i++) {
        const bx = 3 + i * 7;
        px(ctx, bx, 6, 4, 20, '#805ad5');
        px(ctx, bx + 1, 4, 2, 16, '#f687b3');
      }
      break;

    case 'gym_floor':
      px(ctx, 0, 0, 32, 32, '#2d3748');
      px(ctx, 1, 1, 30, 30, '#374151');
      px(ctx, 14, 14, 4, 4, '#ecc94b');
      break;

    case 'gym_wall':
      px(ctx, 0, 0, 32, 32, '#1a202c');
      px(ctx, 2, 4, 28, 20, '#742a2a');
      px(ctx, 4, 6, 24, 4, '#f56565');
      break;

    case 'trophy_mat':
      px(ctx, 0, 0, 32, 32, '#9b2c2c');
      px(ctx, 4, 4, 24, 24, '#c53030');
      px(ctx, 10, 10, 12, 12, '#ecc94b');
      break;

    case 'portal':
      px(ctx, 0, 0, 32, 32, '#d8be8b');
      px(ctx, 4, 4, 24, 24, '#38b2ac');
      px(ctx, 8, 8, 16, 16, '#81e6d9');
      px(ctx, 12, 12, 8, 8, '#ffffff');
      break;
  }

  tileCache.set(type, c);
  return c;
}

export function getCharacterSprite(
  kind: 'player' | NpcSpriteKind,
  facing: Direction,
  frame = 0
): HTMLCanvasElement {
  const key = `${kind}_${facing}_${frame}`;
  const existing = charCache.get(key);
  if (existing) return existing;

  const [c, ctx] = makeCanvas(TILE_SIZE, TILE_SIZE);

  const palettes: Record<
    'player' | NpcSpriteKind,
    { hat: string; shirt: string; hair: string; skin: string; pants: string }
  > = {
    player: { hat: '#e53e3e', shirt: '#3182ce', hair: '#2d3748', skin: '#fbd38d', pants: '#2b6cb0' },
    prof_carnot: { hat: '#edf2f7', shirt: '#ffffff', hair: '#a0aec0', skin: '#fbd38d', pants: '#4a5568' },
    nurse: { hat: '#f687b3', shirt: '#fed7e2', hair: '#97266d', skin: '#fbd38d', pants: '#ffffff' },
    trainer_f: { hat: '#805ad5', shirt: '#d53f8c', hair: '#744210', skin: '#fbd38d', pants: '#2d3748' },
    trainer_m: { hat: '#38a169', shirt: '#dd6b20', hair: '#1a202c', skin: '#f6ad55', pants: '#2d3748' },
    engineer: { hat: '#ecc94b', shirt: '#2b6cb0', hair: '#4a5568', skin: '#fbd38d', pants: '#1a202c' },
    gym_leader: { hat: '#9b2c2c', shirt: '#1a202c', hair: '#e2e8f0', skin: '#fbd38d', pants: '#742a2a' },
  };

  const pal = palettes[kind];
  const stepOffset = frame === 1 ? -2 : frame === 2 ? 2 : 0;

  // shadow
  px(ctx, 7, 27, 18, 4, 'rgba(0,0,0,0.28)');

  // legs
  px(ctx, 10, 21 + (stepOffset > 0 ? 1 : 0), 5, 7, pal.pants);
  px(ctx, 17, 21 + (stepOffset < 0 ? 1 : 0), 5, 7, pal.pants);

  // torso
  px(ctx, 8, 14, 16, 8, pal.shirt);
  if (kind === 'prof_carnot') {
    px(ctx, 13, 15, 6, 7, '#63b3ed');
  } else if (kind === 'gym_leader') {
    px(ctx, 14, 14, 4, 8, '#ecc94b');
  }

  // arms
  px(ctx, 5, 14 + (stepOffset < 0 ? 1 : 0), 3, 7, pal.shirt);
  px(ctx, 24, 14 + (stepOffset > 0 ? 1 : 0), 3, 7, pal.shirt);

  // head
  px(ctx, 9, 4, 14, 10, pal.skin);

  // hat / hair
  if (facing === 'up') {
    px(ctx, 8, 3, 16, 10, pal.hair);
    px(ctx, 8, 2, 16, 5, pal.hat);
  } else {
    px(ctx, 8, 2, 16, 5, pal.hat);
    px(ctx, 9, 6, 14, 2, pal.hair);

    // eyes
    if (facing === 'down') {
      px(ctx, 11, 9, 2, 3, '#1a202c');
      px(ctx, 19, 9, 2, 3, '#1a202c');
    } else if (facing === 'left') {
      px(ctx, 10, 9, 2, 3, '#1a202c');
    } else if (facing === 'right') {
      px(ctx, 20, 9, 2, 3, '#1a202c');
    }
  }

  charCache.set(key, c);
  return c;
}
