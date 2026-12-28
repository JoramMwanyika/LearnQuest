import type Phaser from 'phaser';
import { bakeCanvas, prefersReducedMotion, rrect } from './canvasArt';

/**
 * Optional drop-in PNG sprite sheet override for the child explorer.
 *
 * Spec (matches our design plan):
 *   - File: src/assets/sprites/explorer-sheet.png (1024 x 960 transparent PNG)
 *   - Cell size: 128 x 160 px (8 columns x 6 rows)
 *   - Rows: 0=idle(4), 1=walk(6), 2=jump(2), 3=fall(2), 4=climb(4), 5=celebrate(4)
 *
 * To activate:
 *   1. Place the PNG at src/assets/sprites/explorer-sheet.png
 *   2. Uncomment the import and assign it to EXPLORER_SPRITE_SHEET_URL below.
 */
// import explorerSheetPng from '../../assets/sprites/explorer-sheet.png';
export const EXPLORER_SPRITE_SHEET_URL: string | null = null;

export type ExplorerAnimState = 'idle' | 'walk' | 'jump' | 'fall' | 'climb' | 'celebrate';

const CELL_W = 84;
const CELL_H = 112;
const COLS = 6; // baked procedural sheet columns

interface FramePose {
  bobY: number;
  armL: number;
  armR: number;
  legL: number;
  legR: number;
  blink?: boolean;
  cheer?: boolean;
  climb?: boolean;
}

function drawExplorerFrame(ctx: CanvasRenderingContext2D, ox: number, oy: number, pose: FramePose): void {
  const cx = ox + CELL_W / 2;
  const footY = oy + CELL_H - 8;
  const outline = '#2b1a0e';

  ctx.save();
  ctx.translate(cx, footY + pose.bobY);
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';

  // Backpack behind torso (warm leather with brass compass)
  ctx.fillStyle = '#9e5d24';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.6;
  rrect(ctx, -23, -58, 17, 29, 6);
  ctx.fill();
  ctx.stroke();
  // Backpack flap & brass compass buckle
  ctx.fillStyle = '#c47c38';
  rrect(ctx, -23, -58, 17, 11, 5);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = '#ffd54f';
  ctx.beginPath();
  ctx.arc(-16, -42, 4.2, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Legs (rolled khaki shorts + calves + sneakers)
  const drawLeg = (hipX: number, swingDeg: number, isBack: boolean) => {
    ctx.save();
    ctx.translate(hipX, -29);
    ctx.rotate((swingDeg * Math.PI) / 180);
    // Shorts
    ctx.fillStyle = isBack ? '#bfa06b' : '#d8ba84';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.5;
    rrect(ctx, -6, 0, 12, 11, 3);
    ctx.fill();
    ctx.stroke();
    // Calf
    ctx.fillStyle = isBack ? '#7d4a2c' : '#945a38';
    rrect(ctx, -4.5, 9, 9, 13, 3.5);
    ctx.fill();
    ctx.stroke();
    // Sneaker
    ctx.fillStyle = isBack ? '#d9534f' : '#ff6b57';
    rrect(ctx, -6, 19, 16, 9, 4);
    ctx.fill();
    ctx.stroke();
    // Cream sneaker sole
    ctx.fillStyle = '#fff5df';
    ctx.fillRect(-5, 25, 14, 2.5);
    ctx.restore();
  };

  drawLeg(-7, pose.legL, true);
  drawLeg(7, pose.legR, false);

  // Back arm
  const drawArm = (sx: number, sy: number, deg: number, isBack: boolean) => {
    ctx.save();
    ctx.translate(sx, sy);
    ctx.rotate((deg * Math.PI) / 180);
    // Sleeve
    ctx.fillStyle = isBack ? '#e0a92b' : '#ffca42';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    rrect(ctx, -5.5, -2, 11, 10, 4);
    ctx.fill();
    ctx.stroke();
    // Forearm & hand
    ctx.fillStyle = isBack ? '#7d4a2c' : '#945a38';
    rrect(ctx, -4.5, 7, 9, 14, 4);
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  };

  drawArm(-13, -52, pose.armL, true);

  // Torso (warm golden tee + teal explorer vest)
  ctx.fillStyle = '#ffca42';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.6;
  rrect(ctx, -14, -56, 28, 30, 8);
  ctx.fill();
  ctx.stroke();

  // Teal explorer vest panels
  ctx.fillStyle = '#158f99';
  rrect(ctx, -15, -56, 11, 29, 5);
  ctx.fill();
  ctx.stroke();
  rrect(ctx, 4, -56, 11, 29, 5);
  ctx.fill();
  ctx.stroke();
  // Vest pocket highlight
  ctx.fillStyle = '#24b3bf';
  ctx.fillRect(6, -40, 7, 6);
  // Belt
  ctx.fillStyle = '#5c3416';
  ctx.fillRect(-14, -32, 28, 5);
  ctx.fillStyle = '#ffd54f';
  ctx.fillRect(-3.5, -32.5, 7, 6);

  // Front arm
  drawArm(13, -52, pose.armR, false);

  // Head
  ctx.fillStyle = '#945a38';
  ctx.strokeStyle = outline;
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.arc(0, -72, 18.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Soft cheek warmth
  ctx.fillStyle = 'rgba(255,140,115,0.28)';
  ctx.beginPath();
  ctx.ellipse(-6, -67, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.ellipse(9, -67, 4, 2.5, 0, 0, Math.PI * 2);
  ctx.fill();

  // Dark curly hair crown
  ctx.fillStyle = '#21130c';
  const curls: [number, number, number][] = [
    [-12, -83, 8], [-4, -89, 9.5], [5, -89, 9.5], [13, -82, 8],
    [-16, -75, 6.5], [16, -75, 5.5], [0, -84, 9],
  ];
  curls.forEach(([hx, hy, hr]) => {
    ctx.beginPath();
    ctx.arc(hx, hy, hr, 0, Math.PI * 2);
    ctx.fill();
  });

  // Expressive eyes
  if (pose.blink) {
    ctx.strokeStyle = outline;
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(-6, -71);
    ctx.lineTo(-1, -71);
    ctx.moveTo(6, -71);
    ctx.lineTo(11, -71);
    ctx.stroke();
  } else {
    // White sclera + dark iris + bright sparkle highlight
    [-3.5, 8.5].forEach(ex => {
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.ellipse(ex, -71.5, 4.1, 4.8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#1b110c';
      ctx.beginPath();
      ctx.arc(ex + 0.9, -71, 2.7, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(ex + 1.8, -72.4, 1.15, 0, Math.PI * 2);
      ctx.fill();
    });
  }

  // Friendly eyebrows
  ctx.strokeStyle = '#21130c';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(-7, -77.5);
  ctx.quadraticCurveTo(-3.5, -79.5, 0, -77.5);
  ctx.moveTo(5, -77.5);
  ctx.quadraticCurveTo(8.5, -79.5, 12, -77.5);
  ctx.stroke();

  // Smile (open cheer when celebrating)
  if (pose.cheer) {
    ctx.fillStyle = '#fff5e6';
    ctx.strokeStyle = outline;
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(2.5, -65, 5.2, 0.05 * Math.PI, 0.95 * Math.PI);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#3b1e10';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.arc(2.5, -66.5, 4.8, 0.16 * Math.PI, 0.84 * Math.PI);
    ctx.stroke();
  }

  ctx.restore();
}

const PROCEDURAL_KEY = 'explorer-procedural-sheet';
const CUSTOM_KEY = 'explorer-custom-sheet';

/**
 * Ensures either the drop-in PNG sprite sheet or the high-detail procedural
 * animated sprite sheet is registered and defines all 6 animations:
 *   idle, walk, jump, fall, climb, celebrate
 */
export function ensureExplorerAnimations(scene: Phaser.Scene): {
  textureKey: string;
  frameW: number;
  frameH: number;
} {
  if (EXPLORER_SPRITE_SHEET_URL && scene.textures.exists(CUSTOM_KEY)) {
    registerAnims(scene, CUSTOM_KEY, true);
    return { textureKey: CUSTOM_KEY, frameW: 128, frameH: 160 };
  }

  if (!scene.textures.exists(PROCEDURAL_KEY)) {
    // 6 rows x 6 cols (we draw idle=2, walk=4, jump=1, fall=1, climb=2, celebrate=2)
    bakeCanvas(scene, PROCEDURAL_KEY, CELL_W * COLS, CELL_H * 6, ctx => {
      // Row 0: idle (0..1)
      drawExplorerFrame(ctx, 0 * CELL_W, 0 * CELL_H, { bobY: 0, armL: 10, armR: -8, legL: 0, legR: 0 });
      drawExplorerFrame(ctx, 1 * CELL_W, 0 * CELL_H, { bobY: -1.5, armL: 12, armR: -10, legL: 0, legR: 0 });
      drawExplorerFrame(ctx, 2 * CELL_W, 0 * CELL_H, { bobY: -0.5, armL: 10, armR: -8, legL: 0, legR: 0, blink: true });

      // Row 1: walk (0..3)
      drawExplorerFrame(ctx, 0 * CELL_W, 1 * CELL_H, { bobY: -1, armL: -26, armR: 26, legL: 24, legR: -24 });
      drawExplorerFrame(ctx, 1 * CELL_W, 1 * CELL_H, { bobY: 1, armL: -8, armR: 8, legL: 6, legR: -6 });
      drawExplorerFrame(ctx, 2 * CELL_W, 1 * CELL_H, { bobY: -1, armL: 26, armR: -26, legL: -24, legR: 24 });
      drawExplorerFrame(ctx, 3 * CELL_W, 1 * CELL_H, { bobY: 1, armL: 8, armR: -8, legL: -6, legR: 6 });

      // Row 2: jump
      drawExplorerFrame(ctx, 0 * CELL_W, 2 * CELL_H, { bobY: -4, armL: -120, armR: -115, legL: -18, legR: 22 });

      // Row 3: fall
      drawExplorerFrame(ctx, 0 * CELL_W, 3 * CELL_H, { bobY: -2, armL: 65, armR: -70, legL: 16, legR: -14 });

      // Row 4: climb (0..1)
      drawExplorerFrame(ctx, 0 * CELL_W, 4 * CELL_H, { bobY: -1, armL: -145, armR: -40, legL: 24, legR: -10, climb: true });
      drawExplorerFrame(ctx, 1 * CELL_W, 4 * CELL_H, { bobY: -1, armL: -40, armR: -145, legL: -10, legR: 24, climb: true });

      // Row 5: celebrate (0..1)
      drawExplorerFrame(ctx, 0 * CELL_W, 5 * CELL_H, { bobY: -5, armL: -148, armR: 148, legL: -8, legR: 8, cheer: true });
      drawExplorerFrame(ctx, 1 * CELL_W, 5 * CELL_H, { bobY: 0, armL: -130, armR: 130, legL: 0, legR: 0, cheer: true });
    });

    const tex = scene.textures.get(PROCEDURAL_KEY);
    for (let r = 0; r < 6; r += 1) {
      for (let c = 0; c < COLS; c += 1) {
        tex.add(r * COLS + c, 0, c * CELL_W, r * CELL_H, CELL_W, CELL_H);
      }
    }
  }

  registerAnims(scene, PROCEDURAL_KEY, false);
  return { textureKey: PROCEDURAL_KEY, frameW: CELL_W, frameH: CELL_H };
}

function registerAnims(scene: Phaser.Scene, key: string, isCustom: boolean): void {
  const anims = scene.anims;
  const cols = isCustom ? 8 : COLS;
  const add = (name: string, row: number, frames: number[], frameRate: number, repeat = -1) => {
    const animKey = `explorer-${name}`;
    if (anims.exists(animKey)) return;
    anims.create({
      key: animKey,
      frames: frames.map(c => ({ key, frame: row * cols + c })),
      frameRate,
      repeat,
    });
  };

  if (isCustom) {
    add('idle', 0, [0, 1, 2, 3], 4);
    add('walk', 1, [0, 1, 2, 3, 4, 5], 10);
    add('jump', 2, [0, 1], 6, 0);
    add('fall', 3, [0, 1], 6);
    add('climb', 4, [0, 1, 2, 3], 7);
    add('celebrate', 5, [0, 1, 2, 3], 8);
  } else {
    add('idle', 0, [0, 0, 1, 0, 0, 2, 1], 3);
    add('walk', 1, [0, 1, 2, 3], 9);
    add('jump', 2, [0], 6, 0);
    add('fall', 3, [0], 6);
    add('climb', 4, [0, 1], 6);
    add('celebrate', 5, [0, 1], 6);
  }
}

export function playExplorerAnim(sprite: Phaser.GameObjects.Sprite, state: ExplorerAnimState): void {
  const key = `explorer-${state}`;
  if (prefersReducedMotion()) {
    if (sprite.anims.currentAnim?.key !== 'explorer-idle') {
      sprite.play('explorer-idle');
    }
    sprite.anims.pause();
    return;
  }
  if (sprite.anims.currentAnim?.key !== key) {
    sprite.play(key, true);
  }
}
