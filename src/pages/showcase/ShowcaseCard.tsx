import React from 'react';
import { ArrowRight, Smartphone } from 'lucide-react';
import type { ShowcaseEntry } from './catalog';
import { LiveDemo } from './LiveDemo';

export function ShowcaseCard({ entry }: { entry: ShowcaseEntry }) {
  return (
    <article className={`s-card ${entry.wide ? 's-card-wide' : ''}`}>
      <LiveDemo entry={entry} />
      <footer className="s-card-foot">
        <div>
          <h3>
            <a href={entry.href}>{entry.name}</a>
            {entry.isNew && <span className="s-new">New</span>}
          </h3>
          <p>{entry.summary}</p>
        </div>
        <span className="s-card-meta">
          {entry.native && (
            <span className="s-native" title="Also runs on React Native">
              <Smartphone size={14} aria-hidden="true" />
              <span className="s-sr">Also runs on React Native</span>
            </span>
          )}
          <a
            className="s-card-open"
            href={entry.href}
            aria-label={`${entry.name} documentation`}
          >
            <ArrowRight size={17} aria-hidden="true" />
          </a>
        </span>
      </footer>
    </article>
  );
}
