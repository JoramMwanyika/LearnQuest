import { useRef, useState, type PointerEvent } from 'react';
import type { ControlInputState } from '../game/PhaserCanvas';

interface Props {
  onChange: (input: ControlInputState) => void;
  onJump?: () => void;
  mode: 'sailing' | 'island';
}

const MAX_RADIUS = 34;
const DEAD_ZONE = 11;
const JUMP_THRESHOLD = -24;

export default function TouchJoystick({ onChange, onJump, mode }: Props) {
  const baseRef = useRef<HTMLDivElement | null>(null);
  const pointerIdRef = useRef<number | null>(null);
  const lastInputRef = useRef<ControlInputState>({ left: false, right: false, up: false, down: false });
  const jumpArmedRef = useRef(true);
  const [knob, setKnob] = useState({ x: 0, y: 0 });
  const [active, setActive] = useState(false);

  function emit(next: ControlInputState) {
    const prev = lastInputRef.current;
    if (
      prev.left === next.left &&
      prev.right === next.right &&
      prev.up === next.up &&
      prev.down === next.down
    ) {
      return;
    }
    lastInputRef.current = next;
    onChange(next);
  }

  function updateFromClient(clientX: number, clientY: number) {
    const el = baseRef.current;
    if (!el) return;
    const rect = el.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;

    let dx = clientX - cx;
    let dy = clientY - cy;
    const dist = Math.hypot(dx, dy);

    if (dist > MAX_RADIUS) {
      const scale = MAX_RADIUS / dist;
      dx *= scale;
      dy *= scale;
    }

    setKnob({ x: dx, y: dy });

    const left = dx < -DEAD_ZONE;
    const right = dx > DEAD_ZONE;
    const up = dy < -DEAD_ZONE;
    const down = dy > DEAD_ZONE;

    emit({ left, right, up, down });

    if (mode === 'island' && onJump) {
      if (dy <= JUMP_THRESHOLD && jumpArmedRef.current) {
        jumpArmedRef.current = false;
        onJump();
      } else if (dy > -DEAD_ZONE) {
        jumpArmedRef.current = true;
      }
    }
  }

  function reset() {
    pointerIdRef.current = null;
    jumpArmedRef.current = true;
    setActive(false);
    setKnob({ x: 0, y: 0 });
    emit({ left: false, right: false, up: false, down: false });
  }

  function handlePointerDown(e: PointerEvent<HTMLDivElement>) {
    if (pointerIdRef.current !== null) return;
    e.preventDefault();
    pointerIdRef.current = e.pointerId;
    e.currentTarget.setPointerCapture?.(e.pointerId);
    setActive(true);
    updateFromClient(e.clientX, e.clientY);
  }

  function handlePointerMove(e: PointerEvent<HTMLDivElement>) {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    updateFromClient(e.clientX, e.clientY);
  }

  function handlePointerEnd(e: PointerEvent<HTMLDivElement>) {
    if (pointerIdRef.current !== e.pointerId) return;
    e.preventDefault();
    reset();
  }

  return (
    <div
      ref={baseRef}
      className={`touch-joystick ${active ? 'is-active' : ''}`}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerEnd}
      onPointerCancel={handlePointerEnd}
      onContextMenu={e => e.preventDefault()}
      role="application"
      aria-label={mode === 'sailing' ? 'Sail direction joystick' : 'Move direction joystick'}
    >
      <span className="joy-arrow joy-up" aria-hidden="true">▲</span>
      <span className="joy-arrow joy-down" aria-hidden="true">▼</span>
      <span className="joy-arrow joy-left" aria-hidden="true">◀</span>
      <span className="joy-arrow joy-right" aria-hidden="true">▶</span>
      <div
        className="touch-joystick-knob"
        style={{
          transform: `translate(${knob.x}px, ${knob.y}px)`,
        }}
      />
    </div>
  );
}
