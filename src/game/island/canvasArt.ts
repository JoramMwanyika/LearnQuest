import type Phaser from 'phaser';

/** True when the player asked the OS/browser for reduced motion. */
export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches);
}

/** Small deterministic PRNG so baked art is identical on every device and reload. */
export function seededRandom(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (Math.imul(s, 1664525) + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

/** Creates (once) a canvas texture and runs `draw` on it. Cached by key across scene restarts. */
export function bakeCanvas(
  scene: Phaser.Scene,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): string {
  if (!scene.textures.exists(key)) {
    const tex = scene.textures.createCanvas(key, w, h);
    if (tex) {
      draw(tex.context);
      tex.refresh();
    }
  }
  return key;
}

/**
 * Bakes a rectangle of the game world into one texture and returns an image placed at that world position.
 * `draw` uses WORLD coordinates, which keeps layout maths simple and the result cheap to render
 * (one draw call instead of hundreds of Graphics commands every frame).
 */
export function bakeWorldLayer(
  scene: Phaser.Scene,
  key: string,
  wx: number,
  wy: number,
  w: number,
  h: number,
  depth: number,
  draw: (ctx: CanvasRenderingContext2D) => void
): Phaser.GameObjects.Image {
  bakeCanvas(scene, key, w, h, ctx => {
    ctx.save();
    ctx.translate(-wx, -wy);
    draw(ctx);
    ctx.restore();
  });
  return scene.add.image(wx, wy, key).setOrigin(0, 0).setDepth(depth);
}

/** Soft radial glow used for lantern halos and collectible highlights (tint it at use). */
export function ensureGlowTexture(scene: Phaser.Scene): string {
  return bakeCanvas(scene, 'island-glow', 128, 128, ctx => {
    const g = ctx.createRadialGradient(64, 64, 0, 64, 64, 64);
    g.addColorStop(0, 'rgba(255,255,255,0.95)');
    g.addColorStop(0.35, 'rgba(255,255,255,0.4)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
  });
}

/** Lightens (amt > 0) or darkens (amt < 0) a #rrggbb colour. */
export function shade(hex: string, amt: number): string {
  const n = parseInt(hex.replace('#', ''), 16);
  const f = (c: number) => Math.max(0, Math.min(255, Math.round(c + (amt >= 0 ? (255 - c) * amt : c * amt))));
  const r = f((n >> 16) & 255);
  const g = f((n >> 8) & 255);
  const b = f(n & 255);
  return `#${((1 << 24) | (r << 16) | (g << 8) | b).toString(16).slice(1)}`;
}

export function rrect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

/** Wavy wood-grain streaks inside a rectangle. */
export function woodGrain(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  rand: () => number,
  vertical: boolean,
  color = 'rgba(52,28,10,0.16)',
  streaks = 3
): void {
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, h);
  ctx.clip();
  ctx.strokeStyle = color;
  ctx.lineWidth = 1;
  for (let i = 0; i < streaks; i += 1) {
    ctx.beginPath();
    if (vertical) {
      const gx = x + 3 + rand() * (w - 6);
      const amp = 0.8 + rand() * 1.6;
      const ph = rand() * 6;
      for (let t = 0; t <= h; t += 6) {
        const px = gx + Math.sin(t / 14 + ph) * amp;
        if (t === 0) ctx.moveTo(px, y + t);
        else ctx.lineTo(px, y + t);
      }
    } else {
      const gy = y + 2 + rand() * (h - 4);
      const amp = 0.6 + rand() * 1.2;
      const ph = rand() * 6;
      for (let t = 0; t <= w; t += 8) {
        const py = gy + Math.sin(t / 18 + ph) * amp;
        if (t === 0) ctx.moveTo(x + t, py);
        else ctx.lineTo(x + t, py);
      }
    }
    ctx.stroke();
  }
  ctx.restore();
}

/** A round iron bolt / nail head with a tiny highlight. */
export function bolt(ctx: CanvasRenderingContext2D, x: number, y: number, r = 2.4): void {
  ctx.fillStyle = '#2d2a28';
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.beginPath();
  ctx.arc(x - r * 0.3, y - r * 0.3, r * 0.4, 0, Math.PI * 2);
  ctx.fill();
}

/** Tints only the already-painted pixels below `fromY` so submerged parts look underwater. */
export function tintSubmerged(
  ctx: CanvasRenderingContext2D,
  x: number,
  fromY: number,
  w: number,
  toY: number
): void {
  ctx.save();
  ctx.globalCompositeOperation = 'source-atop';
  const g = ctx.createLinearGradient(0, fromY, 0, toY);
  g.addColorStop(0, 'rgba(46,196,214,0.30)');
  g.addColorStop(1, 'rgba(7,72,120,0.68)');
  ctx.fillStyle = g;
  ctx.fillRect(x, fromY, w, toY - fromY);
  ctx.restore();
}

/** A scattering of white foam flecks along a waterline. */
export function foamLine(
  ctx: CanvasRenderingContext2D,
  x0: number,
  x1: number,
  y: number,
  rand: () => number
): void {
  ctx.save();
  ctx.strokeStyle = 'rgba(255,255,255,0.7)';
  ctx.lineCap = 'round';
  for (let x = x0; x < x1; x += 10 + rand() * 18) {
    ctx.lineWidth = 1.5 + rand() * 1.5;
    ctx.beginPath();
    ctx.moveTo(x, y + rand() * 2);
    ctx.lineTo(x + 6 + rand() * 12, y + rand() * 2);
    ctx.stroke();
  }
  ctx.restore();
}
