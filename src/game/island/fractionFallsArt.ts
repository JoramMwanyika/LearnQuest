import type Phaser from 'phaser';
import type { ArtMovingPlatform, IslandArt, IslandArtContext } from './types';
import {
  bakeCanvas,
  bakeWorldLayer,
  bolt,
  ensureGlowTexture,
  foamLine,
  rrect,
  seededRandom,
  shade,
  tintSubmerged,
  woodGrain,
} from './canvasArt';

/**
 * Fraction Falls — Waterfalls, Cliffs, Watermill & Sluice Gates renderer.
 * Only draws visual layers; layout, hitboxes, collectibles, gates, and scoring
 * remain driven 100% by IslandExploreScene.
 */
export const FRACTION_FALLS_ART: IslandArt = {
  id: 'fraction-falls',

  paintParallax({ scene, worldW, reducedMotion }: IslandArtContext) {
    // 1. Misty canyon sky + emerald-turquoise plunge lagoon (scrollFactor 0)
    const sky = bakeWorldLayer(scene, 'ff-sky', 0, 0, 1440, 720, 0, ctx => {
      const skyG = ctx.createLinearGradient(0, 0, 0, 515);
      skyG.addColorStop(0, '#3e73c7');
      skyG.addColorStop(0.5, '#86cbe8');
      skyG.addColorStop(1, '#e0f7f2');
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, 1440, 515);

      // Soft warm mist glow upper-left
      const sunG = ctx.createRadialGradient(340, 130, 12, 340, 130, 190);
      sunG.addColorStop(0, 'rgba(255,253,230,0.92)');
      sunG.addColorStop(0.32, 'rgba(255,246,202,0.48)');
      sunG.addColorStop(1, 'rgba(255,246,202,0)');
      ctx.fillStyle = sunG;
      ctx.fillRect(140, 0, 400, 330);

      // Deep emerald plunge pool sea gradient
      const seaG = ctx.createLinearGradient(0, 505, 0, 720);
      seaG.addColorStop(0, '#3be0e8');
      seaG.addColorStop(0.2, '#18a8b5');
      seaG.addColorStop(0.62, '#0d6f82');
      seaG.addColorStop(1, '#08485c');
      ctx.fillStyle = seaG;
      ctx.fillRect(0, 505, 1440, 215);

      // Shimmering mist shafts
      ctx.fillStyle = 'rgba(220,255,250,0.12)';
      for (let rx = 90; rx < 1440; rx += 190) {
        ctx.beginPath();
        ctx.moveTo(rx, 505);
        ctx.lineTo(rx + 60, 505);
        ctx.lineTo(rx - 18, 720);
        ctx.lineTo(rx - 68, 720);
        ctx.closePath();
        ctx.fill();
      }
    });
    sky.setScrollFactor(0);
    sky.setDisplaySize(Math.max(1440, scene.scale.width + 40), 720);

    // 2. Towering layered canyon cliffs & distant ribbon waterfalls (scrollFactor 0.14)
    const cliffs = bakeWorldLayer(scene, 'ff-far-cliffs', 0, 120, 1960, 400, 1, ctx => {
      // Far misty blue-slate canyon wall
      ctx.fillStyle = 'rgba(92,130,152,0.42)';
      ctx.beginPath();
      ctx.moveTo(0, 520);
      ctx.lineTo(0, 280);
      ctx.lineTo(220, 240);
      ctx.lineTo(310, 390);
      ctx.lineTo(540, 385);
      ctx.lineTo(660, 210);
      ctx.lineTo(890, 225);
      ctx.lineTo(980, 360);
      ctx.lineTo(1280, 365);
      ctx.lineTo(1390, 190);
      ctx.lineTo(1660, 215);
      ctx.lineTo(1760, 380);
      ctx.lineTo(1960, 340);
      ctx.lineTo(1960, 520);
      ctx.closePath();
      ctx.fill();

      // Distant ribbon waterfalls on far cliff
      ctx.fillStyle = 'rgba(205,252,255,0.42)';
      ctx.fillRect(720, 220, 16, 260);
      ctx.fillRect(760, 224, 10, 256);
      ctx.fillRect(1485, 200, 18, 280);

      // Closer lush mossy ridge
      ctx.fillStyle = 'rgba(62,138,110,0.58)';
      ctx.beginPath();
      ctx.moveTo(0, 520);
      ctx.quadraticCurveTo(180, 370, 420, 445);
      ctx.quadraticCurveTo(720, 330, 1040, 440);
      ctx.quadraticCurveTo(1360, 335, 1700, 448);
      ctx.lineTo(1960, 520);
      ctx.closePath();
      ctx.fill();
    });
    cliffs.setScrollFactor(0.14);

    // 3. Soft canyon clouds (scrollFactor 0.22)
    [[240, 84, 1.0], [720, 68, 1.18], [1200, 96, 0.94], [1640, 74, 1.1]].forEach(([cx, cy, sc], i) => {
      const c = scene.add.image(cx, cy, 'cloud').setAlpha(0.76).setScale(sc).setDepth(2).setScrollFactor(0.22);
      if (!reducedMotion) {
        scene.tweens.add({
          targets: c,
          x: cx + (i % 2 ? -24 : 24),
          duration: 11000 + i * 1100,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    });

    // 4. Waterline foam shimmer
    const rand = seededRandom(202);
    const foam = bakeWorldLayer(scene, 'ff-water-foam', 0, 502, worldW, 28, 2, ctx => {
      foamLine(ctx, 40, worldW - 40, 508, rand);
    });
    if (!reducedMotion) {
      scene.tweens.add({
        targets: foam,
        alpha: 0.68,
        duration: 1650,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // 5. Gentle floating canyon mist fireflies
    if (!reducedMotion) {
      for (let i = 0; i < 12; i += 1) {
        const ff = scene.add.circle(260 + i * 130, 210 + ((i * 71) % 210), 2.8, 0xd8fff7, 0.7).setDepth(2.5);
        scene.tweens.add({
          targets: ff,
          y: ff.y - 24,
          alpha: 0.16,
          duration: 1800 + (i % 4) * 320,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    }
  },

  paintTerrain({ scene, layout, reducedMotion }: IslandArtContext) {
    const rand = seededRandom(3030);
    const glowKey = ensureGlowTexture(scene);

    // 1. Twin Cascading Waterfalls (behind platforms & grotto)
    bakeWorldLayer(scene, 'ff-waterfalls', 740, 190, 380, 340, 2.2, ctx => {
      [
        { x: 785, y: 205, w: 56, h: 315 },
        { x: 1022, y: 230, w: 48, h: 290 },
      ].forEach(wf => {
        // Dark rocky chute behind waterfall
        ctx.fillStyle = '#425254';
        ctx.fillRect(wf.x - 10, wf.y - 6, wf.w + 20, wf.h + 10);
        // Main turquoise cascade
        const wg = ctx.createLinearGradient(wf.x, wf.y, wf.x + wf.w, wf.y);
        wg.addColorStop(0, '#22b8cf');
        wg.addColorStop(0.5, '#66f0ff');
        wg.addColorStop(1, '#1da4bd');
        ctx.fillStyle = wg;
        ctx.fillRect(wf.x, wf.y, wf.w, wf.h);
        // Crisp white foam streaks
        ctx.fillStyle = 'rgba(255,255,255,0.68)';
        for (let sx = wf.x + 8; sx < wf.x + wf.w - 6; sx += 14) {
          rrect(ctx, sx, wf.y + 8, 5, wf.h - 16, 3);
          ctx.fill();
        }
        // Misty plunge cushion at base
        ctx.fillStyle = 'rgba(235,255,255,0.85)';
        ctx.beginPath();
        ctx.ellipse(wf.x + wf.w / 2, 506, wf.w * 0.9, 14, 0, 0, Math.PI * 2);
        ctx.fill();
      });
    });

    // Soft animated waterfall mist clouds
    [812, 1046].forEach((mx, i) => {
      const m = scene.add.image(mx, 496, glowKey).setTint(0xe8ffff).setAlpha(0.5).setScale(0.95).setDepth(2.6);
      if (!reducedMotion) {
        scene.tweens.add({
          targets: m,
          scaleX: 1.28,
          scaleY: 1.15,
          alpha: 0.25,
          duration: 1400 + i * 280,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    });

    // 2. Mossy Rock Cliffs, Stone Stepping Slabs, Ledges, Dock & Watermill House
    bakeWorldLayer(scene, 'ff-platforms', 0, 90, 1840, 590, 3, ctx => {
      layout.platforms.forEach(p => {
        if (p.kind === 'dock') {
          ctx.fillStyle = '#472a15';
          for (let px = p.x + 28; px < p.x + p.w - 18; px += 80) {
            ctx.fillRect(px, p.y + 18, 16, 140);
          }
          const dg = ctx.createLinearGradient(0, p.y, 0, p.y + 24);
          dg.addColorStop(0, '#c2884b');
          dg.addColorStop(1, '#613818');
          ctx.fillStyle = dg;
          rrect(ctx, p.x, p.y, p.w, 24, 5);
          ctx.fill();
          ctx.strokeStyle = '#3d220e';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          ctx.fillStyle = '#fce3a9';
          ctx.fillRect(p.x + 4, p.y + 1, p.w - 8, 3);
        } else if (p.kind === 'stone') {
          const sg = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
          sg.addColorStop(0, '#96a1a6');
          sg.addColorStop(0.55, '#647075');
          sg.addColorStop(1, '#414a4e');
          ctx.fillStyle = sg;
          rrect(ctx, p.x, p.y + 8, p.w, p.h - 8, 12);
          ctx.fill();
          ctx.strokeStyle = '#2d3538';
          ctx.lineWidth = 2.4;
          ctx.stroke();
          // Mossy stone cap
          ctx.fillStyle = '#46ad5e';
          rrect(ctx, p.x - 4, p.y - 2, p.w + 8, 18, 8);
          ctx.fill();
          ctx.fillStyle = '#8ef090';
          ctx.fillRect(p.x + 4, p.y, p.w - 8, 4);
        } else if (p.kind === 'ledge') {
          ctx.fillStyle = '#5e564a';
          rrect(ctx, p.x + 6, p.y + 10, p.w - 12, 24, 10);
          ctx.fill();
          ctx.fillStyle = '#3da356';
          rrect(ctx, p.x, p.y - 2, p.w, 20, 9);
          ctx.fill();
          ctx.fillStyle = '#8be888';
          ctx.fillRect(p.x + 6, p.y, p.w - 12, 4);
          // Hanging canyon vines
          ctx.strokeStyle = '#2a7d3d';
          ctx.lineWidth = 3;
          [0.2, 0.5, 0.8].forEach(f => {
            const vx = p.x + p.w * f;
            ctx.beginPath();
            ctx.moveTo(vx, p.y + 16);
            ctx.quadraticCurveTo(vx + 6, p.y + 38, vx - 2, p.y + 54);
            ctx.stroke();
          });
        } else {
          // Layered canyon cliff blocks
          const cg = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
          cg.addColorStop(0, '#78624d');
          cg.addColorStop(0.6, '#574637');
          cg.addColorStop(1, '#3b2f26');
          ctx.fillStyle = cg;
          rrect(ctx, p.x, p.y + 14, p.w, p.h - 14, 16);
          ctx.fill();
          // Vertical rock strata fissures
          ctx.strokeStyle = 'rgba(34,26,20,0.34)';
          ctx.lineWidth = 2;
          for (let sx = p.x + 36; sx < p.x + p.w - 24; sx += 58) {
            ctx.beginPath();
            ctx.moveTo(sx, p.y + 28);
            ctx.lineTo(sx + (rand() - 0.5) * 14, p.y + p.h - 24);
            ctx.stroke();
          }
          // Lush moss-grass overhang
          ctx.fillStyle = '#318f4b';
          rrect(ctx, p.x - 8, p.y - 4, p.w + 16, 32, 14);
          ctx.fill();
          ctx.fillStyle = '#58c967';
          rrect(ctx, p.x - 4, p.y - 4, p.w + 8, 16, 10);
          ctx.fill();
          ctx.fillStyle = '#a2f295';
          ctx.fillRect(p.x + 6, p.y - 2, p.w - 12, 4);
        }
      });

      // Vine-wrapped cedar ladders
      layout.ladders.forEach(lad => {
        ctx.strokeStyle = '#472a12';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(lad.x - 16, lad.topY - 4);
        ctx.lineTo(lad.x - 16, lad.bottomY);
        ctx.moveTo(lad.x + 16, lad.topY - 4);
        ctx.lineTo(lad.x + 16, lad.bottomY);
        ctx.stroke();
        ctx.strokeStyle = '#c48a47';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(lad.x - 16, lad.topY - 4);
        ctx.lineTo(lad.x - 16, lad.bottomY);
        ctx.moveTo(lad.x + 16, lad.topY - 4);
        ctx.lineTo(lad.x + 16, lad.bottomY);
        ctx.stroke();
        for (let ry = lad.topY + 14; ry < lad.bottomY - 6; ry += 19) {
          ctx.fillStyle = '#472a12';
          rrect(ctx, lad.x - 19, ry - 4, 38, 8, 3);
          ctx.fill();
          ctx.fillStyle = '#e8ba78';
          rrect(ctx, lad.x - 17, ry - 2.5, 34, 4.5, 2);
          ctx.fill();
        }
        // Subtle green vine curl
        ctx.strokeStyle = '#3da356';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.moveTo(lad.x - 18, lad.topY + 18);
        ctx.quadraticCurveTo(lad.x, lad.topY + 46, lad.x + 18, lad.topY + 68);
        ctx.stroke();
      });

      // Pink lotus lily bounce pads
      layout.bouncePads.forEach(bp => {
        ctx.fillStyle = '#2d9e49';
        ctx.strokeStyle = '#185928';
        ctx.lineWidth = 2.2;
        ctx.beginPath();
        ctx.ellipse(bp.x, bp.y - 7, 26, 9, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ff7eb6';
        ctx.beginPath();
        ctx.moveTo(bp.x - 14, bp.y - 9);
        ctx.lineTo(bp.x, bp.y - 28);
        ctx.lineTo(bp.x + 14, bp.y - 9);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#ffe6f0';
        ctx.beginPath();
        ctx.arc(bp.x, bp.y - 16, 4.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Trees (baobabs & palms)
      layout.trees.forEach(tr => {
        if (tr.kind === 'baobab') {
          ctx.fillStyle = '#7c5030';
          rrect(ctx, tr.x - 16, tr.y - 108, 32, 108, 8);
          ctx.fill();
          ctx.fillStyle = '#2d8f47';
          ctx.beginPath();
          ctx.ellipse(tr.x, tr.y - 122, 62, 28, 0, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#5ed16b';
          ctx.beginPath();
          ctx.ellipse(tr.x - 12, tr.y - 130, 44, 16, 0, 0, Math.PI * 2);
          ctx.fill();
        } else {
          ctx.strokeStyle = '#73441f';
          ctx.lineWidth = 13;
          ctx.lineCap = 'round';
          ctx.beginPath();
          ctx.moveTo(tr.x, tr.y);
          ctx.quadraticCurveTo(tr.x - 10, tr.y - 58, tr.x + 6, tr.y - 110);
          ctx.stroke();
          ctx.fillStyle = '#33a34e';
          ctx.beginPath();
          ctx.ellipse(tr.x - 20, tr.y - 108, 28, 10, -0.2, 0, Math.PI * 2);
          ctx.ellipse(tr.x + 28, tr.y - 106, 28, 10, 0.22, 0, Math.PI * 2);
          ctx.fill();
        }
      });

      // Iconic Cliffside Watermill House at landmarkPos (1525, 376)
      const { x: lx, y: ly } = layout.landmarkPos;
      // Mossy stone foundation
      ctx.fillStyle = '#6c7375';
      rrect(ctx, lx - 82, ly - 52, 164, 52, 8);
      ctx.fill();
      ctx.strokeStyle = '#363c3e';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Cedar timber upper story
      ctx.fillStyle = '#8b572a';
      rrect(ctx, lx - 74, ly - 150, 148, 100, 6);
      ctx.fill();
      woodGrain(ctx, lx - 70, ly - 146, 140, 92, rand, false, 'rgba(42,20,8,0.18)', 6);
      ctx.strokeStyle = '#472810';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Shingled pitched roof
      ctx.fillStyle = '#2d5c46';
      ctx.beginPath();
      ctx.moveTo(lx - 90, ly - 146);
      ctx.lineTo(lx, ly - 212);
      ctx.lineTo(lx + 90, ly - 146);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Arched glowing mill window
      ctx.fillStyle = '#fff0a6';
      ctx.beginPath();
      ctx.roundRect(lx - 20, ly - 122, 40, 44, [20, 20, 4, 4]);
      ctx.fill();
      ctx.strokeStyle = '#472810';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Fraction plaque above door
      ctx.fillStyle = '#fff3d4';
      rrect(ctx, lx - 34, ly - 178, 68, 22, 5);
      ctx.fill();
      ctx.strokeStyle = '#5c3211';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#2b1a0e';
      ctx.font = 'bold 14px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('½   ¾', lx, ly - 167);
      // Mill door
      ctx.fillStyle = '#4d2b12';
      ctx.beginPath();
      ctx.roundRect(lx - 16, ly - 48, 32, 48, [16, 16, 0, 0]);
      ctx.fill();

      tintSubmerged(ctx, 0, 510, 1840, 680);
    });

    // Animated rotating wooden waterwheel attached to the mill
    const wheelX = layout.landmarkPos.x - 86;
    const wheelY = layout.landmarkPos.y - 44;
    const wheelKey = 'ff-waterwheel';
    bakeCanvas(scene, wheelKey, 96, 96, ctx => {
      ctx.translate(48, 48);
      ctx.strokeStyle = '#5c3312';
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.arc(0, 0, 36, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#a86932';
      ctx.lineWidth = 4;
      for (let i = 0; i < 8; i += 1) {
        const a = (i * Math.PI) / 4;
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(Math.cos(a) * 44, Math.sin(a) * 44);
        ctx.stroke();
      }
      ctx.fillStyle = '#472810';
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.fill();
    });
    const wheel = scene.add.image(wheelX, wheelY, wheelKey).setDepth(3.3);
    if (!reducedMotion) {
      scene.tweens.add({ targets: wheel, angle: 360, duration: 5200, repeat: -1 });
    }
  },

  paintTrail({ scene, trailGroundY, stops, reducedMotion }: IslandArtContext) {
    const gy = trailGroundY;
    const glowKey = ensureGlowTexture(scene);
    const rand = seededRandom(505);

    // Mossy canyon stone bridge over rushing rapids (x 1840..3360)
    bakeWorldLayer(scene, 'ff-trail-bridge', 1825, gy - 210, 1555, 420, 4, ctx => {
      const stoneG = ctx.createLinearGradient(0, gy, 0, gy + 195);
      stoneG.addColorStop(0, '#8d9c94');
      stoneG.addColorStop(0.55, '#5d6b66');
      stoneG.addColorStop(1, '#37423e');
      ctx.fillStyle = stoneG;
      ctx.fillRect(1840, gy, 1520, 195);

      // Rushing turquoise spillway arches under bridge
      for (let ax = 1940; ax < 3300; ax += 180) {
        ctx.fillStyle = '#18a8b5';
        ctx.beginPath();
        ctx.roundRect(ax, gy + 44, 110, 150, [55, 55, 0, 0]);
        ctx.fill();
        ctx.strokeStyle = '#46524e';
        ctx.lineWidth = 8;
        ctx.stroke();
        // Flowing foam line inside arch
        ctx.fillStyle = 'rgba(220,255,255,0.48)';
        ctx.fillRect(ax + 44, gy + 46, 20, 145);
      }

      // Mossy plank deck
      ctx.fillStyle = '#3da356';
      ctx.fillRect(1838, gy - 10, 1524, 18);
      ctx.fillStyle = '#92f094';
      ctx.fillRect(1838, gy - 10, 1524, 5);
      // Timber stepping boardwalk
      for (let px = 1860; px < 3340; px += 46) {
        ctx.fillStyle = shade('#b88754', (rand() - 0.5) * 0.12);
        rrect(ctx, px, gy - 6, 36, 12, 3);
        ctx.fill();
      }

      // Mossy stone archway gates
      stops.forEach(stop => {
        if (!stop.gateX) return;
        const gx = stop.gateX;
        [-25, 11].forEach(off => {
          ctx.fillStyle = '#6f7d78';
          ctx.fillRect(gx + off, gy - 166, 14, 160);
          ctx.strokeStyle = '#36403c';
          ctx.lineWidth = 2;
          ctx.strokeRect(gx + off, gy - 166, 14, 160);
        });
        // Arch lintel with mossy cap
        ctx.fillStyle = '#7f8e88';
        rrect(ctx, gx - 31, gy - 180, 62, 22, 6);
        ctx.fill();
        ctx.strokeStyle = '#36403c';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        ctx.fillStyle = '#4cb85e';
        rrect(ctx, gx - 29, gy - 182, 58, 7, 4);
        ctx.fill();
      });

      // Soft fern clusters along bridge
      [1900, 2275, 2635, 3005].forEach(fx => {
        ctx.fillStyle = '#2d8f47';
        ctx.beginPath();
        ctx.ellipse(fx, gy - 14, 16, 8, -0.3, 0, Math.PI * 2);
        ctx.ellipse(fx + 14, gy - 13, 16, 8, 0.3, 0, Math.PI * 2);
        ctx.fill();
      });

      tintSubmerged(ctx, 1840, 510, 1520, gy + 195);
    });

    // Soft glowing turquoise sluice lanterns
    [1960, 2320, 2690, 3050].forEach((px, i) => {
      scene.add.rectangle(px, gy - 46, 5, 76, 0x3b4542).setDepth(4.2);
      scene.add.circle(px, gy - 88, 8, 0x8ef9ff).setStrokeStyle(2, 0x264653).setDepth(4.6);
      const g = scene.add.image(px, gy - 88, glowKey).setTint(0x66f0ff).setAlpha(0.4).setScale(0.65).setDepth(4.4);
      if (!reducedMotion) {
        scene.tweens.add({
          targets: g,
          alpha: 0.2,
          duration: 1450 + i * 240,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    });
  },

  paintMovingPlatform(scene: Phaser.Scene, container: Phaser.GameObjects.Container, def: ArtMovingPlatform) {
    const key = `ff-mp-${def.w}-${def.kind}`;
    bakeCanvas(scene, key, def.w + 8, 26, ctx => {
      const g = ctx.createLinearGradient(0, 2, 0, 22);
      g.addColorStop(0, '#d9aa70');
      g.addColorStop(1, '#7a4920');
      ctx.fillStyle = g;
      rrect(ctx, 4, 3, def.w, 18, 6);
      ctx.fill();
      ctx.strokeStyle = '#3f220c';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      // Rope lashings for raft/lift look
      ctx.fillStyle = '#e8cf97';
      ctx.fillRect(14, 2, 5, 20);
      ctx.fillRect(def.w - 11, 2, 5, 20);
      bolt(ctx, def.w / 2 + 4, 12, 2);
    });
    container.add(scene.add.image(-4, -3, key).setOrigin(0, 0));
  },

  createGateDoor(scene: Phaser.Scene, gateX: number, groundY: number): Phaser.GameObjects.Image {
    const key = 'ff-gate-sluice';
    bakeCanvas(scene, key, 28, 152, ctx => {
      // Heavy wet cedar wooden sluice gate with moss trim
      ctx.fillStyle = '#734a28';
      rrect(ctx, 2, 2, 24, 148, 4);
      ctx.fill();
      ctx.strokeStyle = '#2d3a36';
      ctx.lineWidth = 3;
      ctx.stroke();
      for (let y = 16; y < 146; y += 26) {
        ctx.fillStyle = '#4a6159';
        ctx.fillRect(3, y, 22, 6);
        bolt(ctx, 7, y + 3, 1.7);
        bolt(ctx, 21, y + 3, 1.7);
      }
      ctx.fillStyle = '#4cb85e';
      ctx.fillRect(3, 4, 22, 8);
    });
    return scene.add.image(gateX, groundY - 80, key).setDepth(7);
  },
};
