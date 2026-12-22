import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Search } from 'lucide-react';
import { TextField } from 'src/components/Form/TextField/TextField';
import {
  filterShowcase,
  showcaseCategories,
  showcaseEntries,
  type ShowcaseCategory,
} from './catalog';
import { ShowcaseCard } from './ShowcaseCard';
import { ThemeStage } from './ThemeStage';
import './showcase.css';

const isCategory = (value: string | null): value is ShowcaseCategory =>
  showcaseCategories.some((item) => item.id === value);

/** Every component of the library, running, with a search and one filter. */
export function Gallery({ compact = false }: { compact?: boolean }) {
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<ShowcaseCategory | 'All'>('All');

  // Read after the first render: the page is prerendered without its query.
  useEffect(() => {
    const wanted = new URLSearchParams(window.location.search).get('category');
    if (isCategory(wanted)) setCategory(wanted);
  }, []);
  const choose = (next: ShowcaseCategory | 'All') => {
    setCategory(next);
    const url = new URL(window.location.href);
    if (next === 'All') url.searchParams.delete('category');
    else url.searchParams.set('category', next);
    window.history.replaceState(window.history.state, '', url);
  };
  // On a phone the categories scroll sideways: keep the chosen one in sight.
  const chips = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const row = chips.current;
    const chosen = row?.querySelector<HTMLElement>('[aria-pressed="true"]');
    if (row && chosen)
      row.scrollLeft =
        chosen.offsetLeft - (row.clientWidth - chosen.offsetWidth) / 2;
  }, [category]);

  const entries = useMemo(
    () => filterShowcase(query, category),
    [query, category]
  );
  const sections = showcaseCategories
    .map((item) => ({
      ...item,
      entries: entries.filter((entry) => entry.category === item.id),
    }))
    .filter((item) => item.entries.length > 0);
  const reset = () => {
    setQuery('');
    choose('All');
  };

  return (
    <div className={`s-gallery ${compact ? 's-gallery-compact' : ''}`}>
      <div className="s-filters">
        <div className="s-search">
          <TextField
            aria-label="Filter components"
            placeholder="Find a component"
            value={query}
            onChange={setQuery}
            isClearable
            left={<Search size={17} />}
          />
        </div>
        <div
          className="s-chips"
          role="group"
          aria-label="Component category"
          ref={chips}
        >
          {(['All', ...showcaseCategories.map((item) => item.id)] as const).map(
            (item) => (
              <button
                type="button"
                key={item}
                aria-pressed={category === item}
                onClick={() => choose(item)}
              >
                {item}
              </button>
            )
          )}
        </div>
      </div>
      <ThemeStage
        label={
          <span role="status" aria-label="Component results">
            {entries.length === showcaseEntries.length
              ? `${entries.length} components, all live`
              : `${entries.length} component${entries.length === 1 ? '' : 's'}`}
          </span>
        }
      >
        {sections.map((section) => (
          <section
            key={section.id}
            className="s-section"
            aria-labelledby={`category-${section.id.replace(/\W+/g, '-')}`}
          >
            <header className="s-section-head">
              <h2 id={`category-${section.id.replace(/\W+/g, '-')}`}>
                {section.id}
              </h2>
              <p>{section.summary}</p>
            </header>
            <div className="s-grid">
              {section.entries.map((entry) => (
                <ShowcaseCard entry={entry} key={entry.name} />
              ))}
            </div>
          </section>
        ))}
        {sections.length === 0 && (
          <div className="s-empty">
            <h2>No matching components</h2>
            <p>Nothing is called “{query}” here. Try a shorter word.</p>
            <button type="button" onClick={reset}>
              Reset filters
            </button>
          </div>
        )}
      </ThemeStage>
    </div>
  );
}
