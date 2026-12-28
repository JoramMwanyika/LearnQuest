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
 * Number Dock — Harbour & Warehouse theme renderer.
 * Only draws visual layers; layout, hitboxes, collectibles, gates, and scoring
 * remain driven 100% by IslandExploreScene.
 */
export const NUMBER_DOCK_ART: IslandArt = {
  id: 'number-dock',

  paintParallax({ scene, worldW, reducedMotion }: IslandArtContext) {
    // 1. Sky + sunlit glow + multi-stop coastal sea (scrollFactor 0)
    const sky = bakeWorldLayer(scene, 'nd-sky', 0, 0, 1440, 720, 0, ctx => {
      const skyG = ctx.createLinearGradient(0, 0, 0, 515);
      skyG.addColorStop(0, '#1f7fd4');
      skyG.addColorStop(0.52, '#62c3f5');
      skyG.addColorStop(1, '#d6f7ff');
      ctx.fillStyle = skyG;
      ctx.fillRect(0, 0, 1440, 515);

      // Soft golden morning sun glow (upper-left light source)
      const sunG = ctx.createRadialGradient(290, 128, 12, 290, 128, 175);
      sunG.addColorStop(0, 'rgba(255,252,222,0.95)');
      sunG.addColorStop(0.24, 'rgba(255,237,156,0.62)');
      sunG.addColorStop(0.6, 'rgba(255,244,196,0.16)');
      sunG.addColorStop(1, 'rgba(255,244,196,0)');
      ctx.fillStyle = sunG;
      ctx.fillRect(100, 0, 380, 320);

      // Ocean depth gradient
      const seaG = ctx.createLinearGradient(0, 505, 0, 720);
      seaG.addColorStop(0, '#31d4e3');
      seaG.addColorStop(0.18, '#17a7cc');
      seaG.addColorStop(0.6, '#0b6ea6');
      seaG.addColorStop(1, '#074978');
      ctx.fillStyle = seaG;
      ctx.fillRect(0, 505, 1440, 215);

      // Diagonal underwater sunlight rays
      ctx.fillStyle = 'rgba(205,252,255,0.11)';
      for (let rx = 80; rx < 1440; rx += 180) {
        ctx.beginPath();
        ctx.moveTo(rx, 505);
        ctx.lineTo(rx + 64, 505);
        ctx.lineTo(rx - 10, 720);
        ctx.lineTo(rx - 62, 720);
        ctx.closePath();
        ctx.fill();
      }
    });
    sky.setScrollFactor(0);
    // Stretch smoothly on ultra-wide viewports
    sky.setDisplaySize(Math.max(1440, scene.scale.width + 40), 720);

    // 2. Distant misty coastal hills & silhouette lighthouse (scrollFactor 0.14)
    const hills = bakeWorldLayer(scene, 'nd-far-hills', 0, 250, 1900, 270, 1, ctx => {
      // Furthest blue-slate ridge
      ctx.fillStyle = 'rgba(84,158,196,0.46)';
      ctx.beginPath();
      ctx.moveTo(0, 520);
      ctx.quadraticCurveTo(220, 355, 480, 445);
      ctx.quadraticCurveTo(780, 320, 1080, 435);
      ctx.quadraticCurveTo(1400, 315, 1700, 445);
      ctx.lineTo(1900, 520);
      ctx.closePath();
      ctx.fill();

      // Closer warm green-teal headland
      ctx.fillStyle = 'rgba(64,148,128,0.62)';
      ctx.beginPath();
      ctx.moveTo(0, 520);
      ctx.quadraticCurveTo(160, 430, 360, 470);
      ctx.quadraticCurveTo(640, 385, 920, 468);
      ctx.quadraticCurveTo(1260, 390, 1580, 465);
      ctx.lineTo(1900, 520);
      ctx.closePath();
      ctx.fill();

      // Tiny distant headland lighthouse silhouette
      ctx.fillStyle = 'rgba(248,246,236,0.72)';
      ctx.fillRect(634, 386, 12, 34);
      ctx.fillStyle = 'rgba(209,68,54,0.75)';
      ctx.beginPath();
      ctx.moveTo(631, 386);
      ctx.lineTo(640, 372);
      ctx.lineTo(649, 386);
      ctx.closePath();
      ctx.fill();
    });
    hills.setScrollFactor(0.14);

    // 3. Soft drifting coastal clouds (scrollFactor 0.22)
    [[210, 88, 1.05], [640, 70, 1.15], [1120, 102, 0.96], [1560, 80, 1.08]].forEach(([cx, cy, sc], i) => {
      const c = scene.add.image(cx, cy, 'cloud').setAlpha(0.78).setScale(sc).setDepth(2).setScrollFactor(0.22);
      if (!reducedMotion) {
        scene.tweens.add({
          targets: c,
          x: cx + (i % 2 ? -28 : 28),
          duration: 10500 + i * 1100,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    });

    // 4. Shimmering wave band along the waterline (world-space)
    const rand = seededRandom(101);
    const waterBand = bakeWorldLayer(scene, 'nd-water-foam', 0, 502, worldW, 28, 2, ctx => {
      foamLine(ctx, 40, worldW - 40, 508, rand);
      ctx.fillStyle = 'rgba(255,255,255,0.16)';
      for (let x = 80; x < worldW - 80; x += 150) {
        rrect(ctx, x, 514 + (x % 3) * 3, 46, 3, 2);
        ctx.fill();
      }
    });
    if (!reducedMotion) {
      scene.tweens.add({
        targets: waterBand,
        alpha: 0.72,
        duration: 1800,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }

    // 5. Animated gentle fish below waterline
    [340, 680, 1080, 1480].forEach((fx, i) => {
      const fish = scene.add.text(fx, 578 + (i % 2) * 34, i % 2 === 0 ? '🐠' : '🐟', { fontSize: '20px' })
        .setDepth(2)
        .setAlpha(0.72);
      if (!reducedMotion) {
        scene.tweens.add({
          targets: fish,
          x: fx + 85,
          duration: 4600 + i * 500,
          yoyo: true,
          repeat: -1,
          onYoyo: () => fish.setFlipX(true),
          onRepeat: () => fish.setFlipX(false),
        });
      }
    });
  },

  paintTerrain({ scene, layout, reducedMotion }: IslandArtContext) {
    const rand = seededRandom(2026);
    const glowKey = ensureGlowTexture(scene);

    // 1. Detailed Harbour Warehouse (replaces the flat brown box wall at x 785..1845)
    bakeWorldLayer(scene, 'nd-warehouse', 770, 56, 1090, 624, 2, ctx => {
      const wx = 785;
      const wy = 112;
      const ww = 1055;
      const wh = 568;

      // Exterior drop shadow
      ctx.fillStyle = 'rgba(7,34,62,0.28)';
      rrect(ctx, wx + 12, wy + 12, ww, wh, 14);
      ctx.fill();

      // Gabled harbour roof overhang
      ctx.fillStyle = '#3b2c26';
      ctx.beginPath();
      ctx.moveTo(wx - 16, wy + 12);
      ctx.lineTo(wx + ww / 2, wy - 44);
      ctx.lineTo(wx + ww + 16, wy + 12);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#5c4236';
      ctx.beginPath();
      ctx.moveTo(wx - 8, wy + 8);
      ctx.lineTo(wx + ww / 2, wy - 36);
      ctx.lineTo(wx + ww + 8, wy + 8);
      ctx.closePath();
      ctx.fill();
      // Shingle rows
      ctx.strokeStyle = 'rgba(28,18,14,0.45)';
      ctx.lineWidth = 1.5;
      for (let ry = wy - 22; ry <= wy + 4; ry += 10) {
        const half = ((ry - (wy - 36)) / 44) * (ww / 2);
        ctx.beginPath();
        ctx.moveTo(wx + ww / 2 - half, ry);
        ctx.lineTo(wx + ww / 2 + half, ry);
        ctx.stroke();
      }

      // Main cedar plank wall
      rrect(ctx, wx, wy, ww, wh, 8);
      ctx.fillStyle = '#734a2b';
      ctx.fill();

      const plankH = 28;
      for (let py = wy + 4; py < wy + wh - 6; py += plankH) {
        const tone = (rand() - 0.5) * 0.14;
        ctx.fillStyle = shade('#7a5030', tone);
        ctx.fillRect(wx + 4, py, ww - 8, plankH - 2);
        // Subtle sunlit top edge per plank
        ctx.fillStyle = 'rgba(255,222,175,0.08)';
        ctx.fillRect(wx + 4, py, ww - 8, 2);
        // Dark seam shadow
        ctx.fillStyle = 'rgba(32,16,6,0.42)';
        ctx.fillRect(wx + 4, py + plankH - 2, ww - 8, 2);
        woodGrain(ctx, wx + 6, py, ww - 12, plankH - 2, rand, false, 'rgba(42,20,8,0.14)', 2);
      }

      // Heavy vertical structural timber beams + diagonal cross braces
      const beamXs = [wx, wx + 255, wx + 520, wx + 785, wx + ww - 26];
      beamXs.forEach(bx => {
        const bw = 26;
        const bg = ctx.createLinearGradient(bx, 0, bx + bw, 0);
        bg.addColorStop(0, '#5e391e');
        bg.addColorStop(0.35, '#85532c');
        bg.addColorStop(1, '#3d220f');
        ctx.fillStyle = bg;
        ctx.fillRect(bx, wy, bw, wh);
        woodGrain(ctx, bx, wy, bw, wh, rand, true, 'rgba(28,12,4,0.2)', 3);
        // Iron corner bracket bolts
        [wy + 18, wy + 250, wy + 360, wy + 455].forEach(by => {
          ctx.fillStyle = '#333b42';
          ctx.fillRect(bx + 2, by - 5, bw - 4, 10);
          bolt(ctx, bx + 7, by, 2.2);
          bolt(ctx, bx + bw - 7, by, 2.2);
        });
      });

      // Horizontal tie beam across mezzanine level
      ctx.fillStyle = '#4e2e16';
      ctx.fillRect(wx, 258, ww, 14);
      ctx.fillRect(wx, 356, ww, 14);
      ctx.fillRect(wx, 456, ww, 16);

      // Arched paned harbour windows with warm glowing interior
      [940, 1215, 1560].forEach(winX => {
        // Outer dark timber frame
        ctx.fillStyle = '#3d2210';
        ctx.beginPath();
        ctx.roundRect(winX - 38, 142, 76, 94, [38, 38, 8, 8]);
        ctx.fill();
        // Warm sky-blue / sunlit reflection glass
        const glassG = ctx.createLinearGradient(winX, 150, winX, 226);
        glassG.addColorStop(0, '#b5f3ff');
        glassG.addColorStop(0.6, '#62c4e6');
        glassG.addColorStop(1, '#ffe6a8');
        ctx.fillStyle = glassG;
        ctx.beginPath();
        ctx.roundRect(winX - 28, 152, 56, 74, [28, 28, 5, 5]);
        ctx.fill();
        // Mullions
        ctx.strokeStyle = '#3d2210';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(winX, 152);
        ctx.lineTo(winX, 226);
        ctx.moveTo(winX - 28, 192);
        ctx.lineTo(winX + 28, 192);
        ctx.stroke();
        // Wooden sill
        ctx.fillStyle = '#8b572d';
        rrect(ctx, winX - 44, 226, 88, 12, 4);
        ctx.fill();
      });

      // Decorative coiled dock ropes & hanging anchor on warehouse wall
      ctx.strokeStyle = '#d4a66a';
      ctx.lineWidth = 5;
      [1080, 1425].forEach(rx => {
        ctx.beginPath();
        ctx.arc(rx, 416, 22, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(rx, 416, 13, 0, Math.PI * 2);
        ctx.stroke();
      });

      // Background oak barrels seated behind playable lower deck (clearly background)
      [840, 886, 1695, 1742].forEach(bx => {
        ctx.fillStyle = '#5e3819';
        rrect(ctx, bx - 18, 418, 36, 44, 10);
        ctx.fill();
        ctx.fillStyle = '#2d3338';
        ctx.fillRect(bx - 18, 428, 36, 4);
        ctx.fillRect(bx - 18, 448, 36, 4);
      });

      // Submerged lower warehouse stone seawall tint
      tintSubmerged(ctx, wx, 510, ww, 680);
    });

    // Hanging brass warehouse lanterns with soft golden pulsing halos
    [875, 1140, 1410, 1695].forEach((lx, i) => {
      const glow = scene.add.image(lx, 312, glowKey).setTint(0xffdf75).setAlpha(0.42).setScale(0.75).setDepth(2.5);
      scene.add.rectangle(lx, 290, 3, 20, 0x2b2d2f).setDepth(2.5);
      scene.add.circle(lx, 306, 7, 0xffe985).setStrokeStyle(2, 0x5c3416).setDepth(2.6);
      if (!reducedMotion) {
        scene.tweens.add({
          targets: glow,
          alpha: 0.24,
          scale: 0.88,
          duration: 1600 + i * 240,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    });

    // 2. Solid, clearly readable playable platforms & ladders (exact layout hitboxes!)
    bakeWorldLayer(scene, 'nd-platforms', 0, 40, 1870, 640, 3, ctx => {
      const pRand = seededRandom(77);

      // Platforms
      layout.platforms.forEach(p => {
        if (p.kind === 'dock') {
          // Dark submerged pilings
          ctx.fillStyle = '#472812';
          for (let px = p.x + 28; px < p.x + p.w - 20; px += 82) {
            ctx.fillRect(px, p.y + 18, 18, 140);
            ctx.fillStyle = '#6c3f1d';
            ctx.fillRect(px + 2, p.y + 18, 6, 140);
            ctx.fillStyle = '#472812';
            // Mooring cap above dock
            rrect(ctx, px - 2, p.y - 12, 22, 14, 4);
            ctx.fill();
          }
          // Heavy timber dock surface
          const dg = ctx.createLinearGradient(0, p.y, 0, p.y + 24);
          dg.addColorStop(0, '#c88c4b');
          dg.addColorStop(0.5, '#9d6029');
          dg.addColorStop(1, '#5e3514');
          ctx.fillStyle = dg;
          rrect(ctx, p.x, p.y, p.w, 24, 5);
          ctx.fill();
          ctx.strokeStyle = '#3f220c';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          // Plank joints
          for (let jx = p.x + 18; jx < p.x + p.w - 8; jx += 22) {
            ctx.fillStyle = 'rgba(42,20,8,0.45)';
            ctx.fillRect(jx, p.y + 2, 2, 20);
            bolt(ctx, jx - 6, p.y + 8, 1.6);
          }
          // Crisp sunlit top edge for instant landing readability
          ctx.fillStyle = '#ffe5a3';
          ctx.fillRect(p.x + 4, p.y + 1, p.w - 8, 3);
        } else if (p.kind === 'crate') {
          const ch = p.h + 44;
          const cg = ctx.createLinearGradient(p.x, p.y, p.x + p.w, p.y + ch);
          cg.addColorStop(0, '#d89a50');
          cg.addColorStop(1, '#945822');
          ctx.fillStyle = cg;
          rrect(ctx, p.x, p.y, p.w, ch, 6);
          ctx.fill();
          woodGrain(ctx, p.x + 4, p.y + 4, p.w - 8, ch - 8, pRand, false, 'rgba(54,28,8,0.18)', 5);
          // Bevelled wooden frame & diagonal cross-brace
          ctx.strokeStyle = '#5c3211';
          ctx.lineWidth = 6;
          rrect(ctx, p.x + 4, p.y + 4, p.w - 8, ch - 8, 4);
          ctx.stroke();
          ctx.beginPath();
          ctx.moveTo(p.x + 8, p.y + 8);
          ctx.lineTo(p.x + p.w - 8, p.y + ch - 8);
          ctx.moveTo(p.x + p.w - 8, p.y + 8);
          ctx.lineTo(p.x + 8, p.y + ch - 8);
          ctx.stroke();
          // Corner nails
          bolt(ctx, p.x + 12, p.y + 12, 2.2);
          bolt(ctx, p.x + p.w - 12, p.y + 12, 2.2);
          bolt(ctx, p.x + 12, p.y + ch - 12, 2.2);
          bolt(ctx, p.x + p.w - 12, p.y + ch - 12, 2.2);
          // Top landing cap highlight
          ctx.fillStyle = '#f5d293';
          rrect(ctx, p.x - 3, p.y - 3, p.w + 6, 12, 4);
          ctx.fill();
          ctx.strokeStyle = '#5c3211';
          ctx.lineWidth = 2;
          ctx.stroke();
        } else {
          // Warehouse plank decks
          const pg = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
          pg.addColorStop(0, '#f2d39b');
          pg.addColorStop(0.28, '#d4a362');
          pg.addColorStop(1, '#855324');
          ctx.fillStyle = pg;
          rrect(ctx, p.x, p.y, p.w, p.h, 5);
          ctx.fill();
          ctx.strokeStyle = '#472810';
          ctx.lineWidth = 2.5;
          ctx.stroke();
          // Underside drop shadow
          ctx.fillStyle = 'rgba(28,12,4,0.34)';
          ctx.fillRect(p.x + 4, p.y + p.h, p.w - 8, 6);
          // Plank bolts
          for (let bx = p.x + 24; bx < p.x + p.w - 16; bx += 64) {
            bolt(ctx, bx, p.y + p.h / 2, 2.1);
          }
          // Bright sunlit top lip
          ctx.fillStyle = '#fff0c4';
          ctx.fillRect(p.x + 3, p.y + 1, p.w - 6, 3);
        }
      });

      // Climbable thick rope/timber ladders with iron anchor brackets
      layout.ladders.forEach(lad => {
        const railCol = '#d4a260';
        ctx.strokeStyle = '#4d2b12';
        ctx.lineWidth = 9;
        ctx.beginPath();
        ctx.moveTo(lad.x - 16, lad.topY - 4);
        ctx.lineTo(lad.x - 16, lad.bottomY);
        ctx.moveTo(lad.x + 16, lad.topY - 4);
        ctx.lineTo(lad.x + 16, lad.bottomY);
        ctx.stroke();

        ctx.strokeStyle = railCol;
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(lad.x - 16, lad.topY - 4);
        ctx.lineTo(lad.x - 16, lad.bottomY);
        ctx.moveTo(lad.x + 16, lad.topY - 4);
        ctx.lineTo(lad.x + 16, lad.bottomY);
        ctx.stroke();

        for (let ry = lad.topY + 14; ry < lad.bottomY - 6; ry += 19) {
          ctx.fillStyle = '#4d2b12';
          rrect(ctx, lad.x - 19, ry - 4, 38, 8, 3);
          ctx.fill();
          ctx.fillStyle = '#ecc281';
          rrect(ctx, lad.x - 17, ry - 2.5, 34, 4.5, 2);
          ctx.fill();
        }
        // Top iron hook brackets
        bolt(ctx, lad.x - 16, lad.topY + 2, 3.2);
        bolt(ctx, lad.x + 16, lad.topY + 2, 3.2);
      });

      // Bounce pads (stylised harbour cushion / mushroom)
      layout.bouncePads.forEach(bp => {
        ctx.fillStyle = '#fff2d6';
        ctx.strokeStyle = '#5c3211';
        ctx.lineWidth = 2.5;
        rrect(ctx, bp.x - 10, bp.y - 16, 20, 16, 4);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#e63946';
        ctx.beginPath();
        ctx.ellipse(bp.x, bp.y - 18, 24, 11, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = '#fff9e6';
        ctx.beginPath();
        ctx.arc(bp.x - 10, bp.y - 20, 4, 0, Math.PI * 2);
        ctx.arc(bp.x + 9, bp.y - 19, 3.5, 0, Math.PI * 2);
        ctx.fill();
      });

      // Coastal palm on left dock
      layout.trees.forEach(tr => {
        ctx.strokeStyle = '#73441f';
        ctx.lineWidth = 14;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(tr.x, tr.y);
        ctx.quadraticCurveTo(tr.x - 12, tr.y - 62, tr.x + 6, tr.y - 118);
        ctx.stroke();
        const tx = tr.x + 6;
        const ty = tr.y - 118;
        ctx.fillStyle = '#2c9c47';
        ctx.beginPath();
        ctx.ellipse(tx - 26, ty + 4, 30, 10, -0.22, 0, Math.PI * 2);
        ctx.ellipse(tx + 28, ty + 6, 30, 10, 0.25, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#5ad466';
        ctx.beginPath();
        ctx.ellipse(tx - 10, ty - 8, 26, 9, -0.1, 0, Math.PI * 2);
        ctx.ellipse(tx + 12, ty - 6, 26, 9, 0.14, 0, Math.PI * 2);
        ctx.fill();
      });

      // Iconic Striped Number Dock Lighthouse landmark on upper loft
      const { x: lx, y: ly } = layout.landmarkPos;
      // Stone plinth
      ctx.fillStyle = '#6f7478';
      rrect(ctx, lx - 50, ly - 24, 100, 24, 6);
      ctx.fill();
      ctx.strokeStyle = '#333a40';
      ctx.lineWidth = 2.5;
      ctx.stroke();
      // Tapered lighthouse tower
      ctx.fillStyle = '#fdf7e7';
      ctx.beginPath();
      ctx.moveTo(lx - 34, ly - 24);
      ctx.lineTo(lx - 22, ly - 150);
      ctx.lineTo(lx + 22, ly - 150);
      ctx.lineTo(lx + 34, ly - 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Red stripes
      ctx.fillStyle = '#d93829';
      ctx.fillRect(lx - 30, ly - 64, 60, 22);
      ctx.fillRect(lx - 26, ly - 114, 52, 22);
      // Lantern gallery & dome
      ctx.fillStyle = '#2d3f50';
      rrect(ctx, lx - 30, ly - 158, 60, 10, 3);
      ctx.fill();
      ctx.fillStyle = '#ffe97d';
      ctx.beginPath();
      ctx.arc(lx, ly - 170, 14, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#d93829';
      ctx.beginPath();
      ctx.moveTo(lx - 20, ly - 180);
      ctx.lineTo(lx, ly - 206);
      ctx.lineTo(lx + 20, ly - 180);
      ctx.closePath();
      ctx.fill();
      // Friendly wooden door + crisp number plaque
      ctx.fillStyle = '#5c3416';
      ctx.beginPath();
      ctx.roundRect(lx - 13, ly - 52, 26, 28, [13, 13, 0, 0]);
      ctx.fill();
      ctx.fillStyle = '#fff3d4';
      rrect(ctx, lx - 24, ly - 102, 48, 22, 4);
      ctx.fill();
      ctx.strokeStyle = '#6c3408';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#3c1e07';
      ctx.font = 'bold 14px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('1 2 3', lx, ly - 91);

      // Tint lower portion of dock pilings below waterline
      tintSubmerged(ctx, 0, 510, 1870, 680);
    });

    // Animated warm lighthouse beacon glow
    const lhGlow = scene.add.image(layout.landmarkPos.x, layout.landmarkPos.y - 170, glowKey)
      .setTint(0xffe97d)
      .setAlpha(0.5)
      .setScale(1.1)
      .setDepth(3.2);
    if (!reducedMotion) {
      scene.tweens.add({
        targets: lhGlow,
        alpha: 0.22,
        scale: 1.45,
        duration: 1450,
        yoyo: true,
        repeat: -1,
        ease: 'Sine.easeInOut',
      });
    }
  },

  paintTrail({ scene, trailGroundY, stops, reducedMotion }: IslandArtContext) {
    const gy = trailGroundY;
    const glowKey = ensureGlowTexture(scene);
    const rand = seededRandom(404);

    // Coastal stone viaduct & timber harbour causeway (replaces flat purple block!)
    bakeWorldLayer(scene, 'nd-trail-bridge', 1825, gy - 210, 1555, 420, 4, ctx => {
      // Stone sea-wall body
      const stoneG = ctx.createLinearGradient(0, gy, 0, gy + 185);
      stoneG.addColorStop(0, '#c2b9a5');
      stoneG.addColorStop(0.55, '#928876');
      stoneG.addColorStop(1, '#5a5449');
      ctx.fillStyle = stoneG;
      ctx.fillRect(1840, gy, 1520, 195);

      // Carved stone arches underneath the causeway
      for (let ax = 1940; ax < 3300; ax += 180) {
        ctx.fillStyle = '#0e6fa1';
        ctx.beginPath();
        ctx.roundRect(ax, gy + 44, 110, 150, [55, 55, 0, 0]);
        ctx.fill();
        ctx.strokeStyle = '#6c6457';
        ctx.lineWidth = 8;
        ctx.stroke();
      }

      // Running sandstone ashlar courses along upper parapet
      ctx.strokeStyle = 'rgba(65,58,48,0.38)';
      ctx.lineWidth = 1.6;
      for (let sy = gy + 16; sy < gy + 44; sy += 14) {
        ctx.beginPath();
        ctx.moveTo(1840, sy);
        ctx.lineTo(3360, sy);
        ctx.stroke();
      }

      // Solid timber boardwalk top deck
      ctx.fillStyle = '#b97b3e';
      ctx.fillRect(1838, gy - 8, 1524, 16);
      ctx.fillStyle = '#f2d39b';
      ctx.fillRect(1838, gy - 8, 1524, 4);
      ctx.strokeStyle = '#4a2910';
      ctx.lineWidth = 2;
      ctx.strokeRect(1838, gy - 8, 1524, 16);
      for (let px = 1860; px < 3350; px += 30) {
        ctx.fillStyle = 'rgba(42,20,8,0.45)';
        ctx.fillRect(px, gy - 6, 2, 12);
      }

      // Harbour lantern posts along the bridge (background decorations)
      [1960, 2320, 2690, 3050].forEach(px => {
        ctx.fillStyle = '#2d3740';
        ctx.fillRect(px - 3, gy - 88, 6, 80);
        ctx.fillStyle = '#ffd966';
        ctx.beginPath();
        ctx.arc(px, gy - 92, 9, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#2d3740';
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // Carved stone gate arches framing each checkpoint gate
      stops.forEach(stop => {
        if (!stop.gateX) return;
        const gx = stop.gateX;
        // Shadow behind arch
        ctx.fillStyle = 'rgba(20,28,38,0.22)';
        rrect(ctx, gx - 24, gy - 172, 48, 166, 8);
        ctx.fill();
        // Left & right carved stone pillars
        [-24, 10].forEach(off => {
          const pg = ctx.createLinearGradient(gx + off, 0, gx + off + 14, 0);
          pg.addColorStop(0, '#dad3c4');
          pg.addColorStop(1, '#8c8475');
          ctx.fillStyle = pg;
          ctx.fillRect(gx + off, gy - 166, 14, 160);
          ctx.strokeStyle = '#4e483e';
          ctx.lineWidth = 2;
          ctx.strokeRect(gx + off, gy - 166, 14, 160);
        });
        // Arch keystone lintel
        ctx.fillStyle = '#c8c0af';
        rrect(ctx, gx - 30, gy - 180, 60, 22, 6);
        ctx.fill();
        ctx.strokeStyle = '#4e483e';
        ctx.lineWidth = 2.4;
        ctx.stroke();
        // Golden compass crest on top of arch
        ctx.fillStyle = '#f5b82e';
        ctx.beginPath();
        ctx.arc(gx, gy - 184, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#6c3906';
        ctx.lineWidth = 2;
        ctx.stroke();
      });

      // Subtle coastal wooden bollard & crate props beside stops
      [1895, 2250, 2615, 2985].forEach(cx => {
        ctx.fillStyle = '#9e5d24';
        rrect(ctx, cx, gy - 32, 26, 24, 4);
        ctx.fill();
        ctx.strokeStyle = '#4d290d';
        ctx.lineWidth = 2;
        ctx.stroke();
        woodGrain(ctx, cx + 2, gy - 30, 22, 20, rand, false, 'rgba(42,20,8,0.16)', 2);
      });

      tintSubmerged(ctx, 1840, 510, 1520, gy + 195);
    });

    // Soft pulsing glow on bridge lantern posts
    [1960, 2320, 2690, 3050].forEach((px, i) => {
      const g = scene.add.image(px, gy - 92, glowKey).setTint(0xffdf75).setAlpha(0.38).setScale(0.65).setDepth(4.5);
      if (!reducedMotion) {
        scene.tweens.add({
          targets: g,
          alpha: 0.2,
          duration: 1500 + i * 220,
          yoyo: true,
          repeat: -1,
          ease: 'Sine.easeInOut',
        });
      }
    });
  },

  paintMovingPlatform(scene: Phaser.Scene, container: Phaser.GameObjects.Container, def: ArtMovingPlatform) {
    const key = `nd-mp-${def.w}-${def.kind}`;
    bakeCanvas(scene, key, def.w + 8, 26, ctx => {
      const g = ctx.createLinearGradient(0, 2, 0, 22);
      g.addColorStop(0, '#f2cc8f');
      g.addColorStop(0.4, '#c47e3c');
      g.addColorStop(1, '#6e3f16');
      ctx.fillStyle = g;
      rrect(ctx, 4, 3, def.w, 18, 6);
      ctx.fill();
      ctx.strokeStyle = '#3f220c';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      bolt(ctx, 14, 12, 2.2);
      bolt(ctx, def.w - 6, 12, 2.2);
    });
    container.add(scene.add.image(-4, -3, key).setOrigin(0, 0));
  },

  createGateDoor(scene: Phaser.Scene, gateX: number, groundY: number): Phaser.GameObjects.Image {
    const key = 'nd-gate-portcullis';
    bakeCanvas(scene, key, 28, 152, ctx => {
      // Heavy iron-bound timber portcullis door
      ctx.fillStyle = '#5c381c';
      rrect(ctx, 2, 2, 24, 148, 4);
      ctx.fill();
      ctx.strokeStyle = '#2d3740';
      ctx.lineWidth = 3;
      ctx.stroke();
      // Iron crossbars
      for (let y = 18; y < 146; y += 26) {
        ctx.fillStyle = '#475569';
        ctx.fillRect(3, y, 22, 6);
        bolt(ctx, 7, y + 3, 1.7);
        bolt(ctx, 21, y + 3, 1.7);
      }
    });
    return scene.add.image(gateX, groundY - 80, key).setDepth(7);
  },
};
