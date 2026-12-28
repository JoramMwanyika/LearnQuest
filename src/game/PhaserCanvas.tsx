import { useEffect, useRef } from 'react';
import Phaser from 'phaser';
import { BootScene, IslandExploreScene, MissionScene, WorldMapScene, type MissionSceneData, type WorldMapData } from './scenes';

export interface ControlInputState {
  left: boolean;
  right: boolean;
  up: boolean;
  down: boolean;
}

export interface ActionSignal {
  id: number;
  type: 'jump' | 'interact' | 'dock' | 'board' | 'kito';
}

export interface FlyToSignal {
  id: number;
  islandId: string;
  autoAlight?: boolean;
}

interface Props {
  mode: 'map' | 'mission';
  world?: WorldMapData;
  mission?: MissionSceneData;
  className?: string;
  assistToken?: number;
  controlInput?: ControlInputState;
  actionSignal?: ActionSignal;
  flyToSignal?: FlyToSignal;
}

export default function PhaserCanvas({
  mode,
  world,
  mission,
  className = '',
  assistToken = 0,
  controlInput,
  actionSignal,
  flyToSignal,
}: Props) {
  const hostRef = useRef<HTMLDivElement>(null);
  const gameRef = useRef<Phaser.Game | null>(null);
  const worldRef = useRef(world);
  const missionRef = useRef(mission);
  worldRef.current = world;
  missionRef.current = mission;

  useEffect(() => {
    if (!hostRef.current) return;
    const game = new Phaser.Game({
      type: Phaser.AUTO,
      parent: hostRef.current,
      backgroundColor: '#0e87c0',
      transparent: false,
      render: { antialias: true, pixelArt: false, roundPixels: true },
      scale: { mode: Phaser.Scale.RESIZE, width: 1100, height: mode === 'map' ? 650 : 190, autoCenter: Phaser.Scale.CENTER_BOTH },
      input: { activePointers: 3 },
      scene: [BootScene, WorldMapScene, IslandExploreScene, MissionScene],
      banner: false,
    });
    gameRef.current = game;
    // Test-only hook: exposes the Phaser game to Playwright screenshot scripts when they opt in.
    if (typeof window !== 'undefined' && (window as unknown as { __LQ_E2E__?: boolean }).__LQ_E2E__) {
      (window as unknown as { __lqGame?: Phaser.Game }).__lqGame = game;
    }
    game.events.once('learnquest:assets-ready', () => {
      if (mode === 'map' && worldRef.current) game.scene.start('WorldMapScene', worldRef.current);
      if (mode === 'mission' && missionRef.current) game.scene.start('MissionScene', missionRef.current);
    });
    return () => {
      game.destroy(true);
      gameRef.current = null;
    };
  }, [mode]);

  useEffect(() => {
    const game = gameRef.current;
    if (!game || mode !== 'map' || !world) return;
    game.events.emit('world:update', world);
  }, [mode, world]);

  useEffect(() => {
    const game = gameRef.current;
    if (!game || mode !== 'map' || !controlInput) return;
    game.events.emit('ctrl:input', controlInput);
  }, [mode, controlInput]);

  useEffect(() => {
    const game = gameRef.current;
    if (!game || mode !== 'map' || !actionSignal || actionSignal.id === 0) return;
    game.events.emit('ctrl:action', actionSignal.type);
  }, [mode, actionSignal]);

  useEffect(() => {
    const game = gameRef.current;
    if (!game || mode !== 'map' || !flyToSignal || flyToSignal.id === 0) return;
    game.events.emit('world:flyTo', { islandId: flyToSignal.islandId, autoAlight: flyToSignal.autoAlight });
  }, [mode, flyToSignal]);

  useEffect(() => {
    const game = gameRef.current;
    if (!game || mode !== 'mission' || !mission) return;
    if (game.scene.isActive('MissionScene')) game.scene.start('MissionScene', mission);
  }, [mode, mission?.title, mission?.emoji, mission?.subject]);

  useEffect(() => {
    const game = gameRef.current;
    if (game && mode === 'mission' && assistToken > 0) game.events.emit('kito:assist');
  }, [assistToken, mode]);

  return <div ref={hostRef} className={`phaser-host ${className}`} aria-label={mode === 'map' ? 'Interactive LearnQuest world' : 'Animated mission scene'} />;
}
