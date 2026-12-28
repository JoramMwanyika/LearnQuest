import type Phaser from 'phaser';
import type { SubjectId } from '../types';

/**
 * Optional painted PNG overrides for World Map islands, keyed by island ID.
 *
 * How to compare a painted Number Dock island:
 *   1. Generate or save a 512x384 transparent PNG to:
 *        src/assets/worldmap/number-dock.png
 *   2. Uncomment the import and map entry below:
 *        import numberDockArt from '../assets/worldmap/number-dock.png';
 *        'number-dock': numberDockArt,
 *   3. WorldMapScene automatically loads and renders the PNG in place of the
 *      procedural island while keeping the dock, stars, lock state, and route intact.
 */
export const WORLD_MAP_ISLAND_ART_OVERRIDES: Partial<Record<string, string>> = {
  // 'number-dock': numberDockArt,
};

export interface IslandCoord {
  x: number;
  y: number;
}

/**
 * Clockwise archipelago coordinates inside the 1920x1200 World Map.
 * Arranged around a calm central lagoon with ZERO crossing sailing routes
 * and safe margins clear of the title banner (top), minimap (top-right),
 * and action dock (bottom).
 */
export const WORLD_MAP_COORDS: IslandCoord[] = [
  { x: 350, y: 695 },   // 1. Number Dock (start)
  { x: 715, y: 515 },   // 2. Fraction Falls
  { x: 1055, y: 485 },  // 3. Shape Shore (clear of top HUD & minimap)
  { x: 1410, y: 625 },  // 4. Data Dunes
  { x: 1140, y: 815 },  // 5. Ratio Reef
  { x: 690, y: 855 },   // 6. Algebra Atoll
];

export function getWorldMapIslandCoords(count: number): IslandCoord[] {
  return WORLD_MAP_COORDS.slice(0, Math.max(1, count));
}

/**
 * Draws a stylised, upper-left-lit procedural island with submerged shoal,
 * animated shore foam ring, sandy beach, rocky cliff edge, lush terraced grass,
 * wooden pier, coastal palms, and a landmark matched to the island's name.
 */
export function drawStylisedIsland(params: {
  scene: Phaser.Scene;
  container: Phaser.GameObjects.Container;
  islandId: string;
  subject: SubjectId;
  index: number;
  reducedMotion: boolean;
  muted: boolean;
}): void {
  const { scene, container, islandId, subject, index, reducedMotion, muted } = params;

  // 1. Submerged turquoise shoal & drop shadow (upper-left light -> lower-right shadow)
  const shoal = scene.add.graphics();
  shoal.fillStyle(0x06294a, 0.3);
  shoal.fillEllipse(14, 24, 250, 126);
  shoal.fillStyle(0x22bdd4, muted ? 0.24 : 0.38);
  shoal.fillEllipse(0, 12, 266, 134);
  shoal.fillStyle(0x63e8ec, muted ? 0.16 : 0.32);
  shoal.fillEllipse(-4, 8, 232, 112);
  container.add(shoal);

  // 2. Animated shore foam ring
  const foam = scene.add.graphics();
  foam.lineStyle(4, 0xebfcff, muted ? 0.32 : 0.58);
  foam.strokeEllipse(0, 8, 214, 98);
  foam.lineStyle(2, 0xffffff, muted ? 0.18 : 0.42);
  foam.strokeEllipse(-2, 6, 226, 106);
  container.add(foam);
  if (!reducedMotion && !muted) {
    scene.tweens.add({
      targets: foam,
      scaleX: 1.045,
      scaleY: 1.055,
      alpha: 0.55,
      duration: 2100 + (index % 3) * 350,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });
  }

  // 3. Sculpted island landmass (cliff edge + sandy beach + grassy terrace)
  const land = scene.add.graphics();

  // Rocky cliff shadow base
  land.fillStyle(0x52524c, 1);
  land.fillEllipse(3, 18, 206, 86);
  land.fillStyle(0x78766e, 1);
  land.fillEllipse(-1, 12, 202, 82);

  // Warm sandy beach apron (lit upper-left)
  land.fillStyle(0xd9ad66, 1);
  land.fillEllipse(2, 4, 196, 80);
  land.fillStyle(0xf5dc9e, 1);
  land.fillEllipse(-6, -2, 184, 70);

  // Slight organic contour bumps for natural silhouette
  land.fillStyle(0xe8c780, 1);
  land.fillCircle(-66, 8, 28);
  land.fillCircle(68, 4, 26);

  // Terraced grassy plateau
  land.fillStyle(0x287d40, 1);
  land.fillEllipse(2, -10, 156, 62);
  land.fillStyle(0x41ad54, 1);
  land.fillEllipse(-4, -15, 146, 56);
  land.fillStyle(0x63d168, 0.72);
  land.fillEllipse(-18, -22, 92, 32);

  // Subtle shoreline rock accents
  const rocks = [
    [-78, 18, 10],
    [76, 14, 11],
    [60, 26, 7],
    [-46, 28, 6],
  ];
  rocks.forEach(([rx, ry, rr]) => {
    land.fillStyle(0x5f5f5a, 1).fillEllipse(rx + 2, ry + 2, rr * 2, rr * 1.3);
    land.fillStyle(0x9a9991, 1).fillEllipse(rx - 1, ry - 1, rr * 1.5, rr);
  });

  // Wooden pier extending left toward dockX (-104, +38)
  land.fillStyle(0x472811, 1).fillRoundedRect(-118, 18, 56, 18, 4);
  land.fillStyle(0x8e5628, 1).fillRoundedRect(-118, 12, 56, 15, 4);
  land.fillStyle(0xb97b42, 1);
  for (let px = -114; px <= -68; px += 9) {
    land.fillRect(px, 14, 7, 11);
  }
  // Pier mooring bollards
  [-113, -88, -68].forEach(bx => {
    land.fillStyle(0x3a1f0b, 1).fillRect(bx, 6, 5, 18);
    land.fillStyle(0xc28a52, 1).fillCircle(bx + 2.5, 7, 3.2);
  });

  container.add(land);

  // 4. Coastal palms & bushes (subtle sway)
  const drawPalm = (px: number, py: number, s = 1) => {
    const palm = scene.add.graphics();
    palm.fillStyle(0x0b2a17, 0.25).fillEllipse(px + 8 * s, py + 2 * s, 18 * s, 7 * s);
    palm.lineStyle(5 * s, 0x825128, 1);
    palm.beginPath();
    palm.moveTo(px, py);
    palm.lineTo(px + 4 * s, py - 24 * s);
    palm.strokePath();
    const tx = px + 4 * s;
    const ty = py - 25 * s;
    palm.fillStyle(0x288d42, 1);
    palm.fillEllipse(tx - 11 * s, ty + 2 * s, 20 * s, 7 * s);
    palm.fillEllipse(tx + 12 * s, ty + 3 * s, 20 * s, 7 * s);
    palm.fillStyle(0x52c95d, 1);
    palm.fillEllipse(tx - 6 * s, ty - 6 * s, 16 * s, 6 * s);
    palm.fillEllipse(tx + 7 * s, ty - 5 * s, 16 * s, 6 * s);
    container.add(palm);
  };

  if (index % 2 === 0) {
    drawPalm(-54, -18, 0.92);
    drawPalm(52, -16, 0.85);
  } else {
    drawPalm(-48, -14, 0.85);
    drawPalm(48, -20, 0.95);
  }

  // 5. Unique landmark matching the island's name (or subject fallback)
  const lm = scene.add.graphics();
  if (islandId === 'number-dock') {
    // Harbour striped lighthouse + cargo crates + bright beacon
    lm.fillStyle(0x08284a, 0.28).fillEllipse(10, -14, 58, 18);
    // Wooden cargo crates near pier
    lm.fillStyle(0x9a5d24, 1).fillRoundedRect(-38, -26, 20, 18, 3);
    lm.lineStyle(2, 0x5c3310, 1).strokeRoundedRect(-38, -26, 20, 18, 3);
    lm.fillStyle(0xc98b44, 1).fillRoundedRect(-24, -18, 14, 13, 2);
    // Lighthouse tower
    lm.fillStyle(0xfdf7e7, 1).fillRoundedRect(-10, -84, 24, 62, 4);
    lm.fillStyle(0xd93829, 1).fillRect(-10, -70, 24, 12);
    lm.fillStyle(0xd93829, 1).fillRect(-10, -46, 24, 12);
    lm.fillStyle(0x284359, 1).fillRoundedRect(-14, -89, 32, 7, 3);
    lm.fillStyle(0xffe97d, 1).fillCircle(2, -96, 8);
    lm.fillStyle(0xd93829, 1).fillTriangle(-12, -102, 2, -118, 16, -102);
    // Subtle pulsing lantern glow
    const glow = scene.add.circle(2, -96, 18, 0xffe97d, 0.36);
    container.add([lm, glow]);
    if (!reducedMotion && !muted) {
      scene.tweens.add({ targets: glow, scale: 1.45, alpha: 0.12, duration: 1500, yoyo: true, repeat: -1 });
    }
    return;
  }

  if (islandId === 'fraction-falls') {
    // Stepped mossy cliff with twin cascading waterfall into turquoise plunge pool
    lm.fillStyle(0x5d615c, 1).fillRoundedRect(-30, -80, 60, 62, 10);
    lm.fillStyle(0x7c807a, 1).fillRoundedRect(-28, -78, 42, 54, 9);
    // Green mossy top cap
    lm.fillStyle(0x3ca851, 1).fillEllipse(0, -78, 66, 20);
    lm.fillStyle(0x6bd46e, 1).fillEllipse(-6, -82, 48, 13);
    // Twin waterfalls
    lm.fillStyle(0x4be0f5, 0.95).fillRect(-14, -74, 10, 62);
    lm.fillRect(4, -74, 9, 62);
    lm.fillStyle(0xd6fcff, 0.85).fillRect(-12, -74, 3, 56);
    lm.fillRect(6, -74, 3, 56);
    // Misty plunge pool
    lm.fillStyle(0x32d5e8, 0.88).fillEllipse(0, -10, 56, 16);
    lm.fillStyle(0xebfcff, 0.85).fillEllipse(-8, -12, 18, 7);
    lm.fillEllipse(8, -10, 16, 6);
    const mist = scene.add.ellipse(0, -12, 44, 14, 0xffffff, 0.45);
    container.add([lm, mist]);
    if (!reducedMotion && !muted) {
      scene.tweens.add({ targets: mist, scaleX: 1.25, alpha: 0.18, duration: 1250, yoyo: true, repeat: -1 });
    }
    return;
  }

  if (islandId === 'shape-shore') {
    // Coastal stone geometry arch + golden prism monument
    lm.fillStyle(0x9a9992, 1).fillRoundedRect(-28, -68, 14, 48, 4);
    lm.fillRoundedRect(14, -68, 14, 48, 4);
    lm.fillRoundedRect(-30, -76, 60, 14, 5);
    lm.fillStyle(0xc9c6bc, 1).fillRoundedRect(-28, -76, 46, 8, 4);
    // Colourful prism beacon
    lm.fillStyle(0x2ecc71, 1).fillTriangle(-14, -22, 0, -56, 14, -22);
    lm.fillStyle(0x7be495, 0.9).fillTriangle(-14, -22, 0, -56, 0, -22);
    container.add(lm);
    return;
  }

  if (islandId === 'data-dunes') {
    // Warm golden dunes + weather tower + bar-chart stone pillars
    lm.fillStyle(0xe8bd6b, 1).fillEllipse(-12, -26, 64, 30);
    lm.fillStyle(0xf7d88f, 1).fillEllipse(14, -22, 54, 26);
    // Bar-chart stone obelisks
    lm.fillStyle(0x3a8ee6, 1).fillRoundedRect(-24, -44, 10, 22, 2);
    lm.fillStyle(0xf5a623, 1).fillRoundedRect(-10, -56, 10, 34, 2);
    lm.fillStyle(0x2ecc71, 1).fillRoundedRect(4, -68, 10, 46, 2);
    lm.fillStyle(0x88f5ff, 0.9).fillRect(19, -76, 3, 52);
    lm.fillStyle(0xe74c3c, 1).fillTriangle(22, -76, 36, -70, 22, -64);
    container.add(lm);
    return;
  }

  if (islandId === 'ratio-reef') {
    // Coral lagoon ring + timber balance bridge
    lm.fillStyle(0x26c7d9, 0.85).fillEllipse(0, -18, 66, 28);
    lm.fillStyle(0xff7d7a, 1).fillCircle(-24, -22, 7);
    lm.fillCircle(24, -18, 6);
    lm.fillStyle(0x8e5628, 1).fillRoundedRect(-22, -52, 44, 6, 3);
    lm.fillStyle(0x5c3310, 1).fillRect(-3, -52, 6, 34);
    lm.fillStyle(0xffd24c, 1).fillCircle(-18, -42, 6);
    lm.fillCircle(18, -42, 6);
    container.add(lm);
    return;
  }

  if (islandId === 'algebra-atoll') {
    // Central turquoise ring lagoon + glowing crystal compass obelisk
    lm.fillStyle(0x1fc5de, 0.9).fillEllipse(0, -18, 72, 30);
    lm.fillStyle(0x7beeff, 0.7).fillEllipse(-6, -20, 42, 16);
    lm.fillStyle(0x6c42d9, 1).fillTriangle(-12, -20, 0, -78, 12, -20);
    lm.fillStyle(0xa882ff, 1).fillTriangle(-12, -20, 0, -78, 0, -20);
    lm.fillStyle(0xffe97d, 1).fillCircle(0, -82, 7);
    container.add(lm);
    return;
  }

  // Fallback landmark for other subjects
  const subjectColors: Record<string, number> = {
    science: 0x1f82db,
    english: 0xc98a2b,
    kiswahili: 0x3ca64b,
    social: 0x1f87d6,
    agriculture: 0x74d158,
    pretech: 0xd99b26,
    creative: 0xf26b8a,
    health: 0xe63946,
  };
  const roofColor = subject === 'maths' ? 0xd96b12 : subjectColors[subject] ?? 0x1f87d6;
  lm.fillStyle(0xf8f0dc, 1).fillRoundedRect(-20, -56, 40, 34, 5);
  lm.fillStyle(roofColor, 1).fillTriangle(-24, -56, 0, -84, 24, -56);
  container.add(lm);
}
