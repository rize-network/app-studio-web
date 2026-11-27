import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import pilot from '../../../registry/pilot.json';
import community from '../../../registry/community.json';
import { TextField } from 'src/components/Form/TextField/TextField';

type Platform = 'web' | 'ios' | 'android';
type Listing = {
  name: string;
  title: string;
  category: string;
  author: string;
  license: string;
  maintenance: string;
  verification: string;
  platforms: Platform[];
  dependencies?: string[];
  url?: string;
};
type RegistryIndex = {
  items: {
    name: string;
    registryDependencies?: string[];
    meta: { appStudio: { dependencies: Record<Platform, string[]> } };
  }[];
};

const official: Listing[] = Object.entries(pilot).map(([name, item]) => ({
  name,
  title: item.title,
  category: item.category,
  author: 'App Studio',
  license: 'MIT',
  maintenance: 'Maintained by App Studio',
  verification: 'Pilot · device verification pending',
  platforms: ['web', 'ios', 'android'],
}));

function registryDependencies(
  index: RegistryIndex,
  name: string,
  platform: string
) {
  const seen = new Set<string>();
  const required = new Set<string>();
  function visit(id: string) {
    const item = index.items.find((candidate) => candidate.name === id);
    if (!item || seen.has(id)) return;
    seen.add(id);
    const dependencies = item.meta.appStudio.dependencies;
    for (const value of platform
      ? dependencies[platform as Platform]
      : Object.values(dependencies).flat()) {
      required.add(value);
    }
    for (const dependency of item.registryDependencies ?? []) visit(dependency);
  }
  visit(name);
  return [...required].sort();
}

export default function RegistryDirectory() {
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState('');
  const [index, setIndex] = useState<RegistryIndex>();
  const term = query.trim().toLowerCase();
  const matches = (item: Listing) =>
    (!platform || item.platforms.includes(platform as Platform)) &&
    [item.title, item.name, item.category, item.author].some((part) =>
      part.toLowerCase().includes(term)
    );

  useEffect(() => {
    const abort = new AbortController();
    fetch('/registry/registry.json', { signal: abort.signal })
      .then((response) => (response.ok ? response.json() : undefined))
      .then(setIndex)
      .catch(() => {});
    return () => abort.abort();
  }, []);

  function renderListings(items: Listing[]) {
    const visible = items.filter(matches);
    if (!visible.length)
      return <p className="docs-empty">No matching components.</p>;
    return (
      <div className="docs-component-grid">
        {visible.map((item) => {
          const required =
            item.dependencies ??
            (!item.url && index
              ? registryDependencies(index, item.name, platform)
              : undefined);
          const target = item.url ?? item.name;
          return (
            <article className="docs-component-card" key={target}>
              <span className="docs-card-category">{item.category}</span>
              <h3>{item.title}</h3>
              <p>
                {item.author} · {item.license} · {item.platforms.join(', ')}
              </p>
              <p>
                {item.maintenance} · {item.verification}
              </p>
              <p>
                Dependencies ·{' '}
                {required
                  ? ['app-studio', ...required].join(', ')
                  : 'See registry item'}
              </p>
              <p>
                <code>
                  npx @app-studio/cli add {target}
                  {platform ? ' --platform ' + platform : ''}
                </code>
              </p>
              <div>
                {!item.url && (
                  <code>{'@app-studio/components/' + item.name}</code>
                )}
                <a href={item.url ?? `/registry/${item.name}.json`}>
                  Source manifest
                </a>
              </div>
            </article>
          );
        })}
      </div>
    );
  }

  return (
    <>
      <header className="docs-page-heading">
        <h1>Component registry</h1>
        <p>
          Install a component with npm or copy its source into your project.
        </p>
        <Link to="/docs/registry-guide">
          Install components or publish a registry
        </Link>
      </header>
      <div className="docs-catalog-controls">
        <TextField
          aria-label="Search registry"
          placeholder="Search by component, use or author"
          value={query}
          onChange={setQuery}
        />
        <label>
          Platform{' '}
          <select
            value={platform}
            onChange={(event) => setPlatform(event.target.value)}
          >
            <option value="">All</option>
            <option value="web">Web</option>
            <option value="ios">iOS</option>
            <option value="android">Android</option>
          </select>
        </label>
      </div>
      <section aria-label="Official components">
        <h2>Official components</h2>
        {renderListings(official)}
      </section>
      <section aria-label="Community components">
        <h2>Community components</h2>
        {community.length ? (
          renderListings(community)
        ) : (
          <p>
            Have a registry to share?{' '}
            <Link to="/docs/registry-guide">Submit it to the directory.</Link>
          </p>
        )}
      </section>
    </>
  );
}
