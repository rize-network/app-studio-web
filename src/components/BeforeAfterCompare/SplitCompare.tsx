import React, { useEffect, useState } from 'react';
import type { CompareView } from './RevisionBar';

const TYPING =
  'input:not([type="range"]),textarea,select,button,a[href],[contenteditable="true"]';

/** While Space is held, the original. A field, or a button that Space presses, keeps its own use of it. */
export function useHoldBefore(enabled = true): boolean {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!enabled || typeof window === 'undefined') return;
    const down = (event: KeyboardEvent) => {
      if (event.code !== 'Space' || event.metaKey || event.ctrlKey) return;
      if (event.target instanceof Element && event.target.closest(TYPING))
        return;
      event.preventDefault();
      setHeld(true);
    };
    const up = (event: KeyboardEvent) => {
      if (event.code === 'Space') setHeld(false);
    };
    const leave = () => setHeld(false);
    window.addEventListener('keydown', down);
    window.addEventListener('keyup', up);
    window.addEventListener('blur', leave);
    return () => {
      setHeld(false);
      window.removeEventListener('keydown', down);
      window.removeEventListener('keyup', up);
      window.removeEventListener('blur', leave);
    };
  }, [enabled]);
  return held;
}

export interface SplitCompareProps {
  /** Two versions of the same thing, at the same size: pictures, drawings, live renders. */
  before: React.ReactNode;
  after: React.ReactNode;
  view: CompareView;
  /** Where the line is, from 0 (all after) to 100 (all before). */
  split?: number;
  onSplitChange?: (split: number) => void;
  labels?: { before: string; after: string; slider: string };
  style?: React.CSSProperties;
}

const TAG: React.CSSProperties = {
  position: 'absolute',
  bottom: 12,
  padding: '4px 10px',
  borderRadius: 8,
  background: 'rgba(0,0,0,.72)',
  color: '#fff',
  fontSize: 13,
  fontWeight: 600,
  pointerEvents: 'none',
};

/** One over the other, with a line to move. Both keep their place, so the eye sees only what changed. */
export const SplitCompare: React.FC<SplitCompareProps> = ({
  before,
  after,
  view,
  split: given,
  onSplitChange,
  labels = {
    before: 'Avant',
    after: 'Après',
    slider: 'Position de la séparation',
  },
  style,
}) => {
  const [own, setOwn] = useState(50);
  const held = useHoldBefore(view !== 'before');
  const split = given ?? own;
  const cut = held || view === 'before' ? 100 : view === 'after' ? 0 : split;
  const line = cut > 0 && cut < 100;
  return (
    <div
      data-split-compare={held ? 'before' : view}
      style={{ position: 'relative', overflow: 'hidden', ...style }}
    >
      <div aria-hidden={cut === 0}>{before}</div>
      <div
        aria-hidden={cut === 100}
        style={{
          position: 'absolute',
          inset: 0,
          clipPath: `inset(0 0 0 ${cut}%)`,
        }}
      >
        {after}
      </div>
      {cut > 0 ? (
        <span style={{ ...TAG, left: 12 }}>{labels.before}</span>
      ) : null}
      {cut < 100 ? (
        <span style={{ ...TAG, right: 12 }}>{labels.after}</span>
      ) : null}
      {view === 'split' ? (
        <>
          {line ? (
            <div
              aria-hidden="true"
              style={{
                position: 'absolute',
                top: 0,
                bottom: 0,
                left: `${cut}%`,
                width: 2,
                marginLeft: -1,
                background: '#fff',
                boxShadow: '0 0 0 1px rgba(0,0,0,.45)',
                pointerEvents: 'none',
              }}
            >
              <span
                style={{
                  position: 'absolute',
                  top: 14,
                  left: '50%',
                  transform: 'translateX(-50%)',
                  width: 36,
                  height: 36,
                  borderRadius: 18,
                  display: 'grid',
                  placeItems: 'center',
                  background: '#fff',
                  color: '#161616',
                  boxShadow: '0 2px 10px rgba(0,0,0,.4)',
                  fontSize: 15,
                  fontWeight: 700,
                }}
              >
                ↔
              </span>
            </div>
          ) : null}
          <input
            type="range"
            min={0}
            max={100}
            value={split}
            aria-label={labels.slider}
            onChange={(event) => {
              const next = Number(event.target.value);
              setOwn(next);
              onSplitChange?.(next);
            }}
            style={{
              position: 'absolute',
              inset: 0,
              width: '100%',
              height: '100%',
              margin: 0,
              opacity: 0,
              cursor: 'ew-resize',
              touchAction: 'pan-y',
            }}
          />
        </>
      ) : null}
    </div>
  );
};
