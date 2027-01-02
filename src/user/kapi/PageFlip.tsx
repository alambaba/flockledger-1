import React, { useEffect, useRef, useState } from 'react';

/** 1 turns to the next page, -1 back to the previous one. */
export type Turn = 1 | -1;

const MS = 380;

/*
 * A right-to-left copy: the spine is on the right. Swiping left-to-right lifts
 * the page to show the next one; right-to-left brings the previous page back.
 */
export const PageFlip = React.forwardRef<
  { turn: (dir: Turn) => void },
  {
    children: React.ReactNode;
    /** The page a turn would reveal, or null at either end of the book. */
    peek: (dir: Turn) => React.ReactNode;
    onTurned: (dir: Turn) => void;
  }
>(({ children, peek, onTurned }, ref) => {
  const box = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number; id: number } | null>(null);
  const timer = useRef<number | undefined>(undefined);
  const [flip, setFlip] = useState<{ dir: Turn; progress: number; settling: boolean } | null>(null);
  const busy = useRef(false);

  useEffect(() => () => window.clearTimeout(timer.current), []);

  const settle = (dir: Turn, complete: boolean) => {
    busy.current = true;
    setFlip({ dir, progress: complete ? 1 : 0, settling: true });
    timer.current = window.setTimeout(() => {
      busy.current = false;
      setFlip(null);
      if (complete) onTurned(dir);
    }, MS);
  };

  React.useImperativeHandle(ref, () => ({
    turn: (dir: Turn) => {
      if (busy.current || !peek(dir)) return;
      if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return onTurned(dir);
      busy.current = true;
      setFlip({ dir, progress: 0, settling: false });
      // Let the flat page paint once so that the turn animates from it.
      timer.current = window.setTimeout(() => settle(dir, true), 30);
    },
  }));

  const down = (e: React.PointerEvent) => {
    // Typing and buttons on the writing line are never a page turn.
    if (busy.current || (e.target as HTMLElement).closest('form, input, button')) return;
    start.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
  };

  const move = (e: React.PointerEvent) => {
    const from = start.current;
    if (!from || from.id !== e.pointerId || busy.current) return;
    const dx = e.clientX - from.x;
    if (!flip && (Math.abs(dx) < 12 || Math.abs(dx) < Math.abs(e.clientY - from.y))) return;
    const dir: Turn = flip?.dir ?? (dx > 0 ? 1 : -1);
    if (!flip) {
      if (!peek(dir)) return;
      box.current?.setPointerCapture(e.pointerId);
    }
    const width = box.current?.offsetWidth || 1;
    const progress = Math.min(1, Math.max(0, (dx * dir) / (width * 0.8)));
    setFlip({ dir, progress, settling: false });
  };

  const up = () => {
    start.current = null;
    if (flip && !busy.current) settle(flip.dir, flip.progress > 0.25);
  };

  const transition = flip?.settling ? `transform ${MS}ms ease-in-out, filter ${MS}ms` : 'none';
  // `turned` is 0 for a page lying flat and 1 for one lifted right out of view.
  const leaf = (turned: number): React.CSSProperties => ({
    transformOrigin: 'right center',
    transform: `perspective(1400px) rotateY(${turned * 92}deg)`,
    transition,
    filter: `brightness(${1 - turned * 0.35})`,
    boxShadow: turned > 0 && turned < 1 ? '-14px 0 24px rgba(0,0,0,0.35)' : undefined,
  });

  return (
    <div
      ref={box}
      className="relative"
      style={{ touchAction: 'pan-y', overflowX: flip ? 'clip' : undefined, userSelect: flip ? 'none' : undefined }}
      onPointerDown={down}
      onPointerMove={move}
      onPointerUp={up}
      onPointerCancel={up}
    >
      {flip?.dir === 1 && (
        <div className="absolute inset-0 overflow-hidden" aria-hidden="true" inert>
          {peek(1)}
        </div>
      )}
      <div className="relative" style={flip?.dir === 1 ? leaf(flip.progress) : undefined}>
        {children}
      </div>
      {flip?.dir === -1 && (
        <div className="absolute inset-0" aria-hidden="true" inert style={leaf(1 - flip.progress)}>
          {peek(-1)}
        </div>
      )}
    </div>
  );
});
