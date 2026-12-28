import type Phaser from 'phaser';
import type { ArtMovingPlatform, IslandArt, IslandArtContext } from './types';
import {
  bakeCanvas,
  bakeWorldLayer,
  bolt,
  foamLine,
  rrect,
  seededRandom,
  shade,
  tintSubmerged,
  woodGrain,
} from './canvasArt';

export interface IslandThemePalette {
  id: string;
  skyTop: string;
  skyMid: string;
  skyBot: string;
  sunX: number;
  sunY: number;
  sunColor: string;
  seaTop: string;
  seaMid: string;
  seaDeep: string;
  seaAbyss: string;
  farRidgeColor: string;
  midRidgeColor: string;
  grassTop: string;
  grassEdge: string;
  earthTop: string;
  earthBot: string;
  stoneMain: string;
  stoneDark: string;
  stoneTrim: string;
  woodMain: string;
  woodDark: string;
  accent: string;
  accentGlow: string;
  silhouette: 'ruins' | 'dunes' | 'reef' | 'crystals';
  label: string;
}

const THEMES: Record<string, IslandThemePalette> = {
  'shape-shore': {
    id: 'shape-shore',
    skyTop: '#2c6eb5',
    skyMid: '#7cbce2',
    skyBot: '#f5e7c9',
    sunX: 300,
    sunY: 120,
    sunColor: 'rgba(255,244,195,0.92)',
    seaTop: '#3ad1d9',
    seaMid: '#1598ad',
    seaDeep: '#0d667a',
    seaAbyss: '#084152',
    farRidgeColor: 'rgba(130,136,154,0.48)',
    midRidgeColor: 'rgba(104,148,116,0.58)',
    grassTop: '#6ec46e',
    grassEdge: '#3e8d47',
    earthTop: '#c9b38c',
    earthBot: '#7d6847',
    stoneMain: '#dfd6c2',
    stoneDark: '#8c826e',
    stoneTrim: '#f2ece0',
    woodMain: '#9d7448',
    woodDark: '#5b3f24',
    accent: '#2ec4b6',
    accentGlow: '#7ff5ea',
    silhouette: 'ruins',
    label: '△ 90°',
  },
  'data-dunes': {
    id: 'data-dunes',
    skyTop: '#c96f32',
    skyMid: '#f2a957',
    skyBot: '#fce2b0',
    sunX: 460,
    sunY: 135,
    sunColor: 'rgba(255,242,190,0.95)',
    seaTop: '#39b8b8',
    seaMid: '#1a8b96',
    seaDeep: '#0f5c6c',
    seaAbyss: '#093947',
    farRidgeColor: 'rgba(186,118,62,0.55)',
    midRidgeColor: 'rgba(214,150,74,0.72)',
    grassTop: '#e7bd73',
    grassEdge: '#c58f3d',
    earthTop: '#c68443',
    earthBot: '#7a4522',
    stoneMain: '#d9a468',
    stoneDark: '#8a5930',
    stoneTrim: '#f0cfa0',
    woodMain: '#8c5a32',
    woodDark: '#4f3018',
    accent: '#e63946',
    accentGlow: '#ff9b54',
    silhouette: 'dunes',
    label: '📊',
  },
  'ratio-reef': {
    id: 'ratio-reef',
    skyTop: '#1d78c2',
    skyMid: '#5ec9e8',
    skyBot: '#d9f8f7',
    sunX: 380,
    sunY: 112,
    sunColor: 'rgba(255,253,225,0.95)',
    seaTop: '#3ce8d8',
    seaMid: '#14b2b5',
    seaDeep: '#0b7085',
    seaAbyss: '#064759',
    farRidgeColor: 'rgba(72,148,164,0.45)',
    midRidgeColor: 'rgba(42,158,136,0.58)',
    grassTop: '#56cf9a',
    grassEdge: '#2c966a',
    earthTop: '#b79e79',
    earthBot: '#6a553d',
    stoneMain: '#c8d6d4',
    stoneDark: '#6b8585',
    stoneTrim: '#e5f2f0',
    woodMain: '#9b6b43',
    woodDark: '#573920',
    accent: '#ff6f61',
    accentGlow: '#ffb3a7',
    silhouette: 'reef',
    label: '⚖️',
  },
  'algebra-atoll': {
    id: 'algebra-atoll',
    skyTop: '#2a3d8f',
    skyMid: '#5f6ec2',
    skyBot: '#b6d6f5',
    sunX: 340,
    sunY: 118,
    sunColor: 'rgba(235,232,255,0.92)',
    seaTop: '#4ec9f0',
    seaMid: '#2482b8',
    seaDeep: '#164c7d',
    seaAbyss: '#0c2c4d',
    farRidgeColor: 'rgba(92,82,156,0.50)',
    midRidgeColor: 'rgba(66,106,158,0.62)',
    grassTop: '#54bfa0',
    grassEdge: '#2c826e',
    earthTop: '#6c7296',
    earthBot: '#393d5c',
    stoneMain: '#c9cae0',
    stoneDark: '#66698c',
    stoneTrim: '#e7e8f7',
    woodMain: '#7d638f',
    woodDark: '#443252',
    accent: '#9d4edd',
    accentGlow: '#e0aaff',
    silhouette: 'crystals',
    label: 'x + y',
  },
};

export function createThemedIslandArt(islandId: string): IslandArt | null {
  const theme = THEMES[islandId];
  if (!theme) return null;
  const pfx = theme.id;

  return {
    id: theme.id,

    paintParallax({ scene, reducedMotion }: IslandArtContext) {
      // 1. Sky + light glow + rich ocean gradient
      const sky = bakeWorldLayer(scene, `${pfx}-sky`, 0, 0, 1440, 720, 0, ctx => {
        const skyG = ctx.createLinearGradient(0, 0, 0, 515);
        skyG.addColorStop(0, theme.skyTop);
        skyG.addColorStop(0.54, theme.skyMid);
        skyG.addColorStop(1, theme.skyBot);
        ctx.fillStyle = skyG;
        ctx.fillRect(0, 0, 1440, 515);

        const sunG = ctx.createRadialGradient(theme.sunX, theme.sunY, 12, theme.sunX, theme.sunY, 200);
        sunG.addColorStop(0, theme.sunColor);
        sunG.addColorStop(0.35, theme.sunColor.replace(/0\.\d+\)/, '0.38)'));
        sunG.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = sunG;
        ctx.fillRect(theme.sunX - 210, 0, 420, 340);

        const seaG = ctx.createLinearGradient(0, 505, 0, 720);
        seaG.addColorStop(0, theme.seaTop);
        seaG.addColorStop(0.24, theme.seaMid);
        seaG.addColorStop(0.65, theme.seaDeep);
        seaG.addColorStop(1, theme.seaAbyss);
        ctx.fillStyle = seaG;
        ctx.fillRect(0, 505, 1440, 215);

        // Sun reflections in water
        ctx.fillStyle = 'rgba(255,255,255,0.12)';
        for (let rx = 80; rx < 1440; rx += 180) {
          ctx.beginPath();
          ctx.moveTo(rx, 505);
          ctx.lineTo(rx + 64, 505);
          ctx.lineTo(rx - 14, 720);
          ctx.lineTo(rx - 72, 720);
          ctx.closePath();
          ctx.fill();
        }
      });
      sky.setScrollFactor(0);
      sky.setDisplaySize(Math.max(1440, scene.scale.width + 40), 720);

      // 2. Layered distant themed silhouette (scrollFactor 0.14)
      const far = bakeWorldLayer(scene, `${pfx}-far`, 0, 140, 2000, 380, 1, ctx => {
        ctx.fillStyle = theme.farRidgeColor;
        ctx.beginPath();
        ctx.moveTo(0, 520);
        if (theme.silhouette === 'dunes') {
          ctx.quadraticCurveTo(240, 290, 520, 370);
          ctx.quadraticCurveTo(840, 240, 1180, 360);
          ctx.quadraticCurveTo(1520, 230, 2000, 360);
        } else if (theme.silhouette === 'ruins') {
          ctx.lineTo(0, 350);
          ctx.lineTo(260, 310);
          ctx.lineTo(310, 220);
          ctx.lineTo(390, 220);
          ctx.lineTo(420, 320);
          ctx.lineTo(780, 330);
          ctx.lineTo(830, 205);
          ctx.lineTo(940, 205);
          ctx.lineTo(980, 340);
          ctx.lineTo(1420, 310);
          ctx.lineTo(1490, 225);
          ctx.lineTo(1600, 225);
          ctx.lineTo(1660, 340);
          ctx.lineTo(2000, 350);
        } else if (theme.silhouette === 'crystals') {
          ctx.lineTo(0, 360);
          ctx.lineTo(280, 340);
          ctx.lineTo(340, 195);
          ctx.lineTo(395, 340);
          ctx.lineTo(760, 320);
          ctx.lineTo(830, 165);
          ctx.lineTo(895, 325);
          ctx.lineTo(1320, 345);
          ctx.lineTo(1390, 190);
          ctx.lineTo(1465, 340);
          ctx.lineTo(2000, 350);
        } else {
          ctx.quadraticCurveTo(220, 280, 480, 355);
          ctx.quadraticCurveTo(780, 255, 1080, 365);
          ctx.quadraticCurveTo(1440, 240, 2000, 360);
        }
        ctx.lineTo(2000, 520);
        ctx.closePath();
        ctx.fill();

        // Closer ridge
        ctx.fillStyle = theme.midRidgeColor;
        ctx.beginPath();
        ctx.moveTo(0, 520);
        ctx.quadraticCurveTo(260, 365, 580, 430);
        ctx.quadraticCurveTo(960, 330, 1340, 435);
        ctx.quadraticCurveTo(1660, 350, 2000, 440);
        ctx.lineTo(2000, 520);
        ctx.closePath();
        ctx.fill();

        // Subtle glowing accents for crystals / desert banners
        if (theme.silhouette === 'crystals') {
          ctx.fillStyle = 'rgba(224,170,255,0.45)';
          ctx.beginPath();
          ctx.moveTo(830, 165);
          ctx.lineTo(855, 290);
          ctx.lineTo(830, 290);
          ctx.closePath();
          ctx.fill();
        }
      });
      far.setScrollFactor(0.14);

      // 3. Soft drifting clouds
      [[220, 82, 1.0], [680, 66, 1.15], [1180, 92, 0.92], [1640, 74, 1.08]].forEach(([cx, cy, sc], i) => {
        const c = scene.add.image(cx, cy, 'cloud').setAlpha(0.75).setScale(sc).setDepth(2).setScrollFactor(0.22);
        if (!reducedMotion) {
          scene.tweens.add({
            targets: c,
            x: cx + (i % 2 ? -22 : 22),
            duration: 11000 + i * 1100,
            yoyo: true,
            repeat: -1,
            ease: 'Sine.easeInOut',
          });
        }
      });
    },

    paintTerrain({ scene, layout }: IslandArtContext) {
      const rand = seededRandom(theme.id.length * 913 + 7);
      // Solid earthy/stone platforms + themed grass/sand caps
      bakeWorldLayer(scene, `${pfx}-platforms`, 0, 60, 2000, 620, 3, ctx => {
        for (const p of layout.platforms) {
          const isGround = p.kind === 'ground';
          const isWood = p.kind === 'dock' || p.kind === 'bridge';
          if (isWood) {
            rrect(ctx, p.x, p.y, p.w, p.h, 5);
            ctx.fillStyle = theme.woodMain;
            ctx.fill();
            woodGrain(ctx, p.x, p.y, p.w, p.h, rand, false, theme.woodDark);
            ctx.strokeStyle = theme.woodDark;
            ctx.lineWidth = 2;
            ctx.stroke();
            for (let bx = p.x + 14; bx < p.x + p.w - 10; bx += 42) {
              bolt(ctx, bx, p.y + p.h * 0.5, 2.5);
            }
          } else {
            rrect(ctx, p.x, p.y, p.w, p.h, isGround ? 8 : 6);
            const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
            g.addColorStop(0, theme.earthTop);
            g.addColorStop(1, theme.earthBot);
            ctx.fillStyle = g;
            ctx.fill();
            // Subtle stone courses
            ctx.strokeStyle = 'rgba(0,0,0,0.16)';
            ctx.lineWidth = 1.5;
            for (let sy = p.y + 24; sy < p.y + p.h; sy += 22) {
              ctx.beginPath();
              ctx.moveTo(p.x + 4, sy);
              ctx.lineTo(p.x + p.w - 4, sy);
              ctx.stroke();
            }
            // Lush top cap
            rrect(ctx, p.x - 2, p.y - 2, p.w + 4, 14, 6);
            ctx.fillStyle = theme.grassTop;
            ctx.fill();
            ctx.fillStyle = theme.grassEdge;
            ctx.fillRect(p.x, p.y + 8, p.w, 4);
            // Tiny pebbles/tufts
            for (let tx = p.x + 12; tx < p.x + p.w - 12; tx += 36) {
              ctx.fillStyle = shade(theme.grassTop, rand() > 0.5 ? 0.14 : -0.14);
              ctx.fillRect(tx, p.y + 1, 10, 4);
            }
          }
          if (p.y + p.h > 505) {
            tintSubmerged(ctx, p.x, 505, p.w, p.y + p.h);
            foamLine(ctx, p.x - 6, p.x + p.w + 6, 505, rand);
          }
        }

        // Ladders (sturdy timber rails + rungs)
        for (const l of layout.ladders) {
          const h = l.bottomY - l.topY;
          ctx.fillStyle = theme.woodDark;
          ctx.fillRect(l.x - 12, l.topY, 5, h);
          ctx.fillRect(l.x + 7, l.topY, 5, h);
          for (let ry = l.topY + 14; ry < l.bottomY - 6; ry += 20) {
            ctx.fillStyle = theme.woodMain;
            ctx.fillRect(l.x - 10, ry, 20, 5);
            bolt(ctx, l.x - 9, ry + 2.5, 1.5);
            bolt(ctx, l.x + 9, ry + 2.5, 1.5);
          }
        }

        // Main landmark structure at landmarkPos
        const lx = layout.landmarkPos.x;
        const ly = layout.landmarkPos.y;
        if (theme.silhouette === 'ruins') {
          // Carved stone archway + protractor sundial
          ctx.fillStyle = theme.stoneDark;
          ctx.fillRect(lx - 42, ly - 108, 18, 108);
          ctx.fillRect(lx + 24, ly - 108, 18, 108);
          rrect(ctx, lx - 52, ly - 128, 104, 24, 5);
          ctx.fillStyle = theme.stoneMain;
          ctx.fill();
          ctx.strokeStyle = theme.accent;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.arc(lx, ly - 64, 22, Math.PI, 0);
          ctx.stroke();
        } else if (theme.silhouette === 'dunes') {
          // Desert survey watchtower with striped canopy
          ctx.fillStyle = theme.woodDark;
          ctx.fillRect(lx - 26, ly - 110, 8, 110);
          ctx.fillRect(lx + 18, ly - 110, 8, 110);
          rrect(ctx, lx - 38, ly - 128, 76, 22, 6);
          ctx.fillStyle = theme.accent;
          ctx.fill();
          ctx.fillStyle = '#fff5e4';
          ctx.fillRect(lx - 22, ly - 126, 12, 18);
          ctx.fillRect(lx + 10, ly - 126, 12, 18);
        } else if (theme.silhouette === 'reef') {
          // Reef beacon + coral clusters
          ctx.fillStyle = theme.stoneMain;
          rrect(ctx, lx - 18, ly - 98, 36, 98, 8);
          ctx.fill();
          ctx.fillStyle = theme.accent;
          ctx.fillRect(lx - 18, ly - 76, 36, 18);
          ctx.fillRect(lx - 18, ly - 38, 36, 18);
          ctx.beginPath();
          ctx.arc(lx, ly - 104, 12, 0, Math.PI * 2);
          ctx.fillStyle = theme.accentGlow;
          ctx.fill();
        } else {
          // Glowing crystal monoliths
          ctx.fillStyle = theme.accent;
          ctx.beginPath();
          ctx.moveTo(lx, ly - 134);
          ctx.lineTo(lx + 24, ly - 24);
          ctx.lineTo(lx + 14, ly);
          ctx.lineTo(lx - 14, ly);
          ctx.lineTo(lx - 24, ly - 24);
          ctx.closePath();
          ctx.fill();
          ctx.fillStyle = theme.accentGlow;
          ctx.beginPath();
          ctx.moveTo(lx, ly - 134);
          ctx.lineTo(lx + 8, ly - 30);
          ctx.lineTo(lx - 2, ly);
          ctx.closePath();
          ctx.fill();
        }

        // Bounce pads
        for (const bp of layout.bouncePads) {
          rrect(ctx, bp.x - 24, bp.y - 12, 48, 12, 5);
          ctx.fillStyle = theme.accent;
          ctx.fill();
          ctx.fillStyle = theme.accentGlow;
          ctx.fillRect(bp.x - 18, bp.y - 10, 36, 4);
        }
      });
    },

    paintTrail({ scene, worldW, trailGroundY, stops }: IslandArtContext) {
      const startX = 1840;
      const w = Math.max(400, worldW - startX + 80);
      bakeWorldLayer(scene, `${pfx}-trail`, startX - 40, 260, w, 460, 3, ctx => {
        // Carved stone viaduct deck along the expedition trail
        const g = ctx.createLinearGradient(0, trailGroundY, 0, trailGroundY + 120);
        g.addColorStop(0, theme.stoneMain);
        g.addColorStop(1, theme.stoneDark);
        ctx.fillStyle = g;
        ctx.fillRect(startX, trailGroundY, w, 120);
        ctx.fillStyle = theme.stoneTrim;
        ctx.fillRect(startX, trailGroundY - 3, w, 8);

        // Pillars & arches
        for (let px = startX + 80; px < worldW - 40; px += 190) {
          ctx.fillStyle = theme.stoneDark;
          ctx.fillRect(px - 16, trailGroundY + 16, 32, 220);
        }

        // Stone gate frames at each quest stop
        for (const stop of stops) {
          if (!stop.gateX) continue;
          const gx = stop.gateX;
          ctx.fillStyle = theme.stoneDark;
          ctx.fillRect(gx - 34, trailGroundY - 148, 16, 148);
          ctx.fillRect(gx + 18, trailGroundY - 148, 16, 148);
          rrect(ctx, gx - 42, trailGroundY - 168, 84, 24, 6);
          ctx.fillStyle = theme.stoneMain;
          ctx.fill();
          ctx.fillStyle = theme.accent;
          ctx.fillRect(gx - 18, trailGroundY - 160, 36, 8);
        }
      });
    },

    paintMovingPlatform(scene: Phaser.Scene, container: Phaser.GameObjects.Container, def: ArtMovingPlatform) {
      const key = `${pfx}-mp-${def.w}`;
      if (!scene.textures.exists(key)) {
        bakeCanvas(scene, key, def.w + 8, 28, ctx => {
          rrect(ctx, 4, 4, def.w, 20, 6);
          ctx.fillStyle = theme.stoneMain;
          ctx.fill();
          ctx.strokeStyle = theme.stoneDark;
          ctx.lineWidth = 2;
          ctx.stroke();
          ctx.fillStyle = theme.accent;
          ctx.fillRect(10, 8, def.w - 20, 5);
        });
      }
      container.add(scene.add.image(0, 0, key));
    },

    createGateDoor(scene: Phaser.Scene, gateX: number, groundY: number): Phaser.GameObjects.Image {
      const key = `${pfx}-gate-door`;
      if (!scene.textures.exists(key)) {
        bakeCanvas(scene, key, 44, 142, ctx => {
          rrect(ctx, 2, 2, 40, 138, 4);
          ctx.fillStyle = theme.woodMain;
          ctx.fill();
          woodGrain(ctx, 2, 2, 40, 138, seededRandom(theme.id.length * 37), true, theme.woodDark);
          ctx.strokeStyle = theme.stoneDark;
          ctx.lineWidth = 3;
          ctx.stroke();
          ctx.fillStyle = theme.accent;
          ctx.beginPath();
          ctx.arc(22, 70, 8, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      return scene.add.image(gateX, groundY - 71, key).setDepth(6);
    },
  };
}
