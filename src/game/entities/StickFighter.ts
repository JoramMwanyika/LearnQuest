import Phaser from 'phaser';
import type { WeaponDef } from '../../types';
import type { ZombieArchetype } from '../scenes/BrawlerTypes';

export type StickPose = 'idle' | 'run' | 'jump' | 'punch1' | 'punch2' | 'punch3' | 'kick' | 'airkick' | 'weapon' | 'hurt';

export function drawStickHero(
  g: Phaser.GameObjects.Graphics,
  pose: StickPose,
  walkPhase: number,
  weapon: WeaponDef,
  facing: 1 | -1,
  rageActive: boolean
): void {
  g.clear();
  const f = facing;
  const wCol = Phaser.Display.Color.HexStringToColor(weapon.colorHex).color;
  const accCol = Phaser.Display.Color.HexStringToColor(weapon.accentHex).color;

  if (rageActive) {
    g.fillStyle(0xfacc15, 0.22).fillCircle(0, -36, 46);
  }

  // Shadow on floor handled by container/ground or subtle foot anchor
  const stride = pose === 'run' ? Math.sin(walkPhase * 12) * 16 : 0;
  const bob = pose === 'run' ? Math.abs(Math.cos(walkPhase * 12)) * -4 : pose === 'idle' ? Math.sin(walkPhase * 3) * 2 : 0;

  // Body tilt
  const lean = pose === 'run' ? 6 * f : pose === 'punch1' || pose === 'punch2' || pose === 'weapon' ? 10 * f : pose === 'hurt' ? -8 * f : 0;
  const hipY = -28 + bob;
  const shY = -54 + bob;
  const headY = -69 + bob;

  // Legs
  g.lineStyle(7, 0x0f172a, 1);
  if (pose === 'kick' || pose === 'airkick') {
    // Support leg
    g.lineBetween(0, hipY, -10 * f, -4);
    // Extended high kick leg with energy streak
    g.lineBetween(0, hipY, 34 * f, hipY - 12);
    g.lineStyle(5, 0xfef08a, 0.9).lineBetween(14 * f, hipY - 5, 44 * f, hipY - 16);
  } else if (pose === 'jump') {
    g.lineBetween(0, hipY, -12 * f, hipY + 14);
    g.lineBetween(0, hipY, 13 * f, hipY + 10);
  } else {
    g.lineBetween(0, hipY, -stride - 5 * f, -2);
    g.lineBetween(0, hipY, stride + 7 * f, -2);
  }

  // Torso (red explorer jacket feel from Alex!)
  g.lineStyle(9, 0xdc2626, 1);
  g.lineBetween(0, hipY, lean, shY);

  // Head + Glowing Eyes + Headband tails
  g.fillStyle(0x0f172a, 1).fillCircle(lean, headY, 13);
  g.fillStyle(0xfef08a, 1).fillCircle(lean + 6 * f, headY - 1, 3);
  // Flowing red/gold headband
  g.lineStyle(4, 0xfacc15, 1);
  g.lineBetween(lean - 10 * f, headY - 6, lean + 10 * f, headY - 6);
  g.lineBetween(lean - 10 * f, headY - 6, lean - 24 * f, headY - 10 + Math.sin(walkPhase * 9) * 4);
  g.lineBetween(lean - 10 * f, headY - 4, lean - 21 * f, headY - 2 + Math.cos(walkPhase * 8) * 3);

  // Arms + Attack Punch / Weapon Swing
  g.lineStyle(6, 0x0f172a, 1);
  if (pose === 'punch1' || pose === 'punch2') {
    const ext = pose === 'punch2' ? 38 : 31;
    g.lineBetween(lean, shY + 2, lean + ext * f, shY + (pose === 'punch2' ? 0 : 4));
    g.fillStyle(0xfef08a, 0.92).fillCircle(lean + (ext + 4) * f, shY + 2, 7);
    g.lineBetween(lean, shY + 4, lean - 12 * f, shY + 15);
  } else if (pose === 'punch3') {
    // Rising uppercut!
    g.lineBetween(lean, shY + 2, lean + 22 * f, shY - 24);
    g.fillStyle(0xfacc15, 0.95).fillCircle(lean + 24 * f, shY - 28, 9);
  } else if (pose === 'weapon') {
    g.lineBetween(lean, shY + 2, lean + 26 * f, shY + 2);
    // Weapon Strike Blade
    g.lineStyle(6, wCol, 1).lineBetween(lean + 22 * f, shY + 4, lean + 60 * f, shY - 22);
    g.lineStyle(3, accCol, 0.95).lineBetween(lean + 26 * f, shY + 2, lean + 64 * f, shY - 24);
  } else {
    g.lineBetween(lean, shY + 4, lean - 14 * f, shY + 18);
    g.lineBetween(lean, shY + 4, lean + 18 * f, shY + 12);
    // Held weapon ready on side
    g.lineStyle(4, wCol, 1).lineBetween(lean + 16 * f, shY + 12, lean + 34 * f, shY - 12);
  }
}

export function drawStickZombie(
  g: Phaser.GameObjects.Graphics,
  archetype: ZombieArchetype,
  walkPhase: number,
  facing: 1 | -1,
  isWindingUp: boolean,
  isHurt: boolean,
  accentColor: number
): void {
  g.clear();
  const f = facing;
  const scale = archetype === 'boss' ? 1.65 : archetype === 'brute' ? 1.28 : 1.0;
  const bodyColor = isHurt
    ? 0xffffff
    : archetype === 'boss'
      ? 0x3b0764
      : archetype === 'brute'
        ? 0x4c1d95
        : archetype === 'leaper'
          ? 0x0f766e
          : archetype === 'spitter'
            ? 0x9a3412
            : 0x166534;
  const eyeColor = archetype === 'boss' ? 0xfef08a : 0xef4444;

  const stride = Math.sin(walkPhase * 9) * 13 * scale;
  const shamble = Math.sin(walkPhase * 5) * 4 * scale;

  const hipY = -28 * scale;
  const shY = -52 * scale + shamble;
  const headY = -67 * scale + shamble;

  // Legs
  g.lineStyle(7 * scale, bodyColor, 1);
  g.lineBetween(0, hipY, -stride, -2);
  g.lineBetween(0, hipY, stride, -2);

  // Torso
  g.lineStyle(9 * scale, bodyColor, 1);
  g.lineBetween(0, hipY, 7 * f * scale, shY);

  // Head
  g.fillStyle(bodyColor, 1).fillCircle(8 * f * scale, headY, 13 * scale);
  g.lineStyle(2, isHurt ? 0xffffff : accentColor, 0.8).strokeCircle(8 * f * scale, headY, 13 * scale);
  // Zombie Eyes
  g.fillStyle(eyeColor, 1).fillCircle((13 * f) * scale, headY - 2 * scale, 3.2 * scale);

  // Boss Crown / Brute Horns
  if (archetype === 'boss') {
    g.fillStyle(0xfacc15, 1);
    g.fillTriangle(2 * scale, headY - 12 * scale, 8 * scale, headY - 26 * scale, 14 * scale, headY - 12 * scale);
    g.fillTriangle(-6 * scale, headY - 11 * scale, -1 * scale, headY - 22 * scale, 4 * scale, headY - 11 * scale);
  } else if (archetype === 'brute') {
    g.fillStyle(0xe2e8f0, 1);
    g.fillTriangle(4 * scale, headY - 11 * scale, 11 * scale, headY - 21 * scale, 15 * scale, headY - 10 * scale);
  }

  // Outstretched Zombie Arms (raised high if winding up attack!)
  g.lineStyle(5.5 * scale, bodyColor, 1);
  const armReachY = isWindingUp ? shY - 22 * scale : shY + 3 * scale;
  const armReachX = isWindingUp ? 22 * f * scale : 28 * f * scale;
  g.lineBetween(7 * f * scale, shY + 2 * scale, armReachX, armReachY);
  g.lineBetween(7 * f * scale, shY + 6 * scale, armReachX - 4 * f * scale, armReachY + 6 * scale);
}
