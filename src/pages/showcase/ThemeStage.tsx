import React, { useState } from 'react';
import { Moon, Sun } from 'lucide-react';

/**
 * White text stays readable on `value`. In dark mode the library's white turns
 * black, so `dark` is a lighter step of the same hue.
 */
export const accents = [
  { name: 'Blue', value: '#1d4ed8', dark: '#7ea6ff' },
  { name: 'Teal', value: '#0f766e', dark: '#45c4b5' },
  { name: 'Magenta', value: '#a21caf', dark: '#e08aee' },
  { name: 'Rust', value: '#b43403', dark: '#f6986c' },
  { name: 'Ink', value: '#1f2937', dark: '#cbd5e1' },
] as const;

/**
 * Everything inside takes the accent and the mode chosen in the bar. It is the
 * library's own mechanism: `theme-primary` is a CSS variable and the palette
 * flips under `data-theme`, so no component is told about the change.
 */
export function ThemeStage({
  children,
  label,
}: {
  children: React.ReactNode;
  label: React.ReactNode;
}) {
  const [accent, setAccent] = useState(0);
  const [dark, setDark] = useState(false);
  const color = accents[accent][dark ? 'dark' : 'value'];
  return (
    <div className="s-stage-wrap">
      <div className="s-theme-bar">
        <div className="s-theme-label">{label}</div>
        <div className="s-theme-controls">
          <div role="group" aria-label="Accent color" className="s-swatches">
            {accents.map((item, index) => (
              <button
                key={item.name}
                type="button"
                aria-label={item.name}
                aria-pressed={index === accent}
                onClick={() => setAccent(index)}
              >
                <span style={{ background: item.value }} />
              </button>
            ))}
          </div>
          <button
            type="button"
            className="s-mode"
            aria-pressed={dark}
            onClick={() => setDark(!dark)}
          >
            {dark ? <Sun size={16} /> : <Moon size={16} />}
            {dark ? 'Light' : 'Dark'}
          </button>
        </div>
      </div>
      <div
        className="s-stage"
        data-theme={dark ? 'dark' : 'light'}
        style={{ '--theme-primary': color } as React.CSSProperties}
      >
        {children}
      </div>
    </div>
  );
}
