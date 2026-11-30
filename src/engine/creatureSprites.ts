import { CREATURE_MAP } from '../data/creatures';
import type { CreatureType } from '../types';

const spriteUrlCache = new Map<string, string>();

const TYPE_PALETTES: Record<
  CreatureType,
  { main: string; light: string; dark: string; accent: string }
> = {
  termico: { main: '#ed6436', light: '#fbd38d', dark: '#9c2a10', accent: '#f6e05e' },
  gas: { main: '#4299e1', light: '#bee3f8', dark: '#2c5282', accent: '#81e6d9' },
  fase: { main: '#38b2ac', light: '#b2f5ea', dark: '#234e52', accent: '#ffffff' },
  flujo: { main: '#718096', light: '#e2e8f0', dark: '#2d3748', accent: '#ed8936' },
  entropia: { main: '#805ad5', light: '#e9d8fd', dark: '#44337a', accent: '#f687b3' },
};

function drawPixelCreature(ctx: CanvasRenderingContext2D, speciesId: string) {
  const species = CREATURE_MAP[speciesId];
  const pal = TYPE_PALETTES[species?.type ?? 'termico'];

  const p = (x: number, y: number, w: number, h: number, color: string) => {
    ctx.fillStyle = color;
    ctx.fillRect(x, y, w, h);
  };

  // Base shadow
  p(3, 14, 10, 1, 'rgba(0,0,0,0.22)');

  switch (speciesId) {
    case 'calorix': // Flame-core lizard
      p(4, 6, 8, 7, pal.main);
      p(5, 8, 6, 5, pal.light);
      p(5, 3, 6, 4, pal.main);
      p(7, 1, 2, 3, pal.accent);
      p(12, 8, 3, 2, pal.main);
      p(14, 5, 2, 3, pal.accent);
      p(6, 5, 1, 1, '#1a202c');
      p(9, 5, 1, 1, '#1a202c');
      p(4, 13, 2, 2, pal.dark);
      p(10, 13, 2, 2, pal.dark);
      break;

    case 'cryon': // Ice crystal spirit
      p(7, 1, 2, 14, pal.light);
      p(4, 4, 8, 8, pal.main);
      p(2, 7, 12, 2, pal.light);
      p(5, 5, 6, 6, pal.accent);
      p(6, 7, 1, 2, '#1a202c');
      p(9, 7, 1, 2, '#1a202c');
      p(5, 13, 6, 1, pal.dark);
      break;

    case 'vaporin': // Steam-cloud turbine sprite
      p(3, 4, 10, 7, pal.light);
      p(2, 6, 12, 4, pal.main);
      p(4, 2, 8, 3, pal.accent);
      p(5, 11, 6, 3, pal.dark);
      p(5, 7, 2, 2, '#1a202c');
      p(9, 7, 2, 2, '#1a202c');
      p(7, 10, 2, 2, '#ed8936');
      break;

    case 'termito': // Thermometer beetle
      p(4, 5, 8, 8, pal.main);
      p(5, 6, 6, 6, pal.dark);
      p(7, 3, 2, 9, '#ffffff');
      p(7, 7, 2, 5, '#e53e3e');
      p(3, 8, 1, 3, pal.dark);
      p(12, 8, 1, 3, pal.dark);
      p(5, 4, 1, 1, '#1a202c');
      p(10, 4, 1, 1, '#1a202c');
      break;

    case 'joulin': // Paddle-wheel otter
      p(4, 5, 8, 8, pal.main);
      p(5, 4, 6, 4, pal.light);
      p(1, 7, 3, 3, pal.accent);
      p(12, 7, 3, 3, pal.accent);
      p(6, 5, 1, 1, '#1a202c');
      p(9, 5, 1, 1, '#1a202c');
      p(5, 13, 2, 2, pal.dark);
      p(9, 13, 2, 2, pal.dark);
      break;

    case 'boylox': // Compressible balloon orb
      p(3, 3, 10, 10, pal.main);
      p(5, 4, 6, 7, pal.light);
      p(6, 1, 4, 2, pal.dark);
      p(6, 13, 4, 2, pal.dark);
      p(5, 7, 2, 2, '#1a202c');
      p(9, 7, 2, 2, '#1a202c');
      p(7, 10, 2, 1, pal.accent);
      break;

    case 'vanderon': // Linked molecular golem
      p(2, 4, 5, 5, pal.main);
      p(9, 4, 5, 5, pal.main);
      p(5, 6, 6, 7, pal.dark);
      p(7, 5, 2, 2, pal.accent);
      p(3, 6, 1, 1, '#ffffff');
      p(11, 6, 1, 1, '#ffffff');
      p(5, 13, 2, 2, pal.main);
      p(9, 13, 2, 2, pal.main);
      break;

    case 'isobaro': // Piston guardian
      p(4, 2, 8, 3, pal.dark);
      p(3, 5, 10, 8, pal.main);
      p(5, 7, 6, 4, pal.light);
      p(6, 8, 1, 2, '#1a202c');
      p(9, 8, 1, 2, '#1a202c');
      p(4, 13, 3, 2, pal.dark);
      p(9, 13, 3, 2, pal.dark);
      break;

    case 'adiabatix': // Insulated armored prism
      p(5, 2, 6, 11, pal.dark);
      p(3, 5, 10, 6, pal.main);
      p(6, 4, 4, 7, pal.accent);
      p(6, 6, 1, 2, '#1a202c');
      p(9, 6, 1, 2, '#1a202c');
      p(4, 13, 3, 2, pal.dark);
      p(9, 13, 3, 2, pal.dark);
      break;

    case 'latentix': // Dual-phase droplet-cloud
      p(4, 3, 8, 5, pal.light);
      p(3, 8, 10, 5, pal.main);
      p(5, 9, 6, 3, pal.dark);
      p(5, 5, 2, 2, '#1a202c');
      p(9, 5, 2, 2, '#1a202c');
      p(6, 13, 4, 2, pal.accent);
      break;

    case 'turbin': // Bladed rotor dragon
      p(2, 2, 4, 4, pal.accent);
      p(10, 2, 4, 4, pal.accent);
      p(2, 10, 4, 4, pal.accent);
      p(10, 10, 4, 4, pal.accent);
      p(5, 4, 6, 8, pal.dark);
      p(6, 5, 4, 6, pal.light);
      p(6, 7, 1, 2, '#1a202c');
      p(9, 7, 1, 2, '#1a202c');
      break;

    case 'compresorx': // Heavy hydraulic compressor mech
      p(3, 3, 10, 9, pal.dark);
      p(4, 4, 8, 7, pal.main);
      p(2, 6, 2, 5, pal.accent);
      p(12, 6, 2, 5, pal.accent);
      p(5, 6, 2, 2, '#f6e05e');
      p(9, 6, 2, 2, '#f6e05e');
      p(4, 12, 3, 3, pal.dark);
      p(9, 12, 3, 3, pal.dark);
      break;

    case 'toberon': // Supersonic nozzle falcon
      p(3, 4, 10, 6, pal.light);
      p(5, 3, 6, 8, pal.main);
      p(7, 1, 2, 3, pal.accent);
      p(1, 7, 3, 2, pal.dark);
      p(12, 7, 3, 2, pal.dark);
      p(6, 5, 1, 2, '#1a202c');
      p(9, 5, 1, 2, '#1a202c');
      p(6, 11, 4, 3, '#ed8936');
      break;

    case 'entropix': // Swirling entropy phantom
      p(4, 2, 8, 9, pal.main);
      p(2, 5, 12, 5, pal.dark);
      p(5, 4, 6, 5, pal.light);
      p(3, 11, 3, 3, pal.main);
      p(7, 11, 2, 4, pal.accent);
      p(10, 11, 3, 3, pal.main);
      p(5, 6, 2, 2, pal.accent);
      p(9, 6, 2, 2, pal.accent);
      break;

    case 'carnotaur': // Crowned Carnot boss
    default:
      p(4, 1, 2, 3, '#ecc94b');
      p(7, 0, 2, 4, '#ecc94b');
      p(10, 1, 2, 3, '#ecc94b');
      p(3, 4, 10, 9, pal.dark);
      p(4, 5, 8, 7, pal.main);
      p(5, 7, 6, 4, pal.light);
      p(5, 6, 2, 2, '#f6e05e');
      p(9, 6, 2, 2, '#f6e05e');
      p(3, 13, 3, 2, '#ecc94b');
      p(10, 13, 3, 2, '#ecc94b');
      break;
  }
}

export function getCreatureSpriteDataUrl(speciesId: string): string {
  const existing = spriteUrlCache.get(speciesId);
  if (existing) return existing;

  const base = document.createElement('canvas');
  base.width = 16;
  base.height = 16;
  const bctx = base.getContext('2d')!;
  drawPixelCreature(bctx, speciesId);

  const scaled = document.createElement('canvas');
  scaled.width = 96;
  scaled.height = 96;
  const sctx = scaled.getContext('2d')!;
  sctx.imageSmoothingEnabled = false;
  sctx.drawImage(base, 0, 0, 96, 96);

  const url = scaled.toDataURL('image/png');
  spriteUrlCache.set(speciesId, url);
  return url;
}
