import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import pilot from '../../../registry/pilot.json';
import community from '../../../registry/community.json';
import { TextField } from 'src/components/Form/TextField/TextField';

type Platform = 'web' | 'ios' | 'android';
type ListingBase = {
  name: string;
  title: string;
  category: string;
  author: string;
  license: string;
  platforms: Platform[];
};
type Verification = {
  kind: 'browser' | 'simulator' | 'device';
  environment: string;
  evidence: string;
  screenReader?: 'VoiceOver' | 'TalkBack';
  accessibilityEvidence?: string;
};
type CommunityListing = ListingBase & {
  url: string;
  version: string;
  description: string;
  maintenance: 'active' | 'maintenance' | 'archived';
  dependencies: Partial<Record<Platform, string[]>>;
  verification?: Partial<Record<Platform, Verification>>;
};
type Listing = (ListingBase & { url?: never }) | CommunityListing;
type RegistryIndex = {
  items: {
    name: string;
    dependencies?: string[];
    registryDependencies?: string[];
    meta: { appStudio: { dependencies?: Partial<Record<Platform, string[]>> } };
  }[];
};

const platformNames: Record<Platform, string> = {
  web: 'Web',
  ios: 'iOS',
  android: 'Android',
};
const maintenanceLabels = {
  active: 'Actively maintained',
  maintenance: 'Maintenance only',
  archived: 'Archived',
};
const verificationLabels = {
  browser: 'Browser tested',
  simulator: 'Simulator tested',
  device: 'Physical device tested',
};

const official: Listing[] = Object.entries(pilot).map(([name, item]) => ({
  name,
  title: item.title,
  category: item.category,
  author: 'App Studio',
  license: 'MIT',
  platforms: ['web', 'ios', 'android'],
}));
const communityListings: CommunityListing[] = community;

function registryDependencies(
  index: RegistryIndex,
  name: string,
  platform: Platform
) {
  const seen = new Set<string>();
  const required = new Set<string>();
  function visit(id: string) {
    const item = index.items.find((candidate) => candidate.name === id);
    if (!item || seen.has(id)) return;
    seen.add(id);
    for (const value of [
      ...(item.dependencies ?? []),
      ...(item.meta.appStudio.dependencies?.[platform] ?? []),
    ]) {
      required.add(value);
    }
    for (const dependency of item.registryDependencies ?? []) visit(dependency);
  }
  visit(name);
  return seen.has(name) ? [...required].sort() : undefined;
}

function CommunityEvidence({
  item,
  platform,
}: {
  item: CommunityListing;
  platform: Platform;
}) {
  const check = item.verification?.[platform];
  return (
    <p>
      {platformNames[platform]} ·{' '}
      {check ? (
        <>
          {verificationLabels[check.kind]} · {check.environment} ·{' '}
          <a href={check.evidence}>Test evidence</a>
          {check.kind === 'device' && check.accessibilityEvidence && (
            <>
              {' · '}
              <a href={check.accessibilityEvidence}>
                {check.screenReader} evidence
              </a>
            </>
          )}
        </>
      ) : (
        'Verification pending'
      )}
    </p>
  );
}

export default function RegistryDirectory() {
  const [query, setQuery] = useState('');
  const [platform, setPlatform] = useState<Platform | ''>('');
  const [index, setIndex] = useState<RegistryIndex>();
  const term = query.trim().toLowerCase();
  const matches = (item: Listing) =>
    (!platform || item.platforms.includes(platform)) &&
    [
      item.title,
      item.name,
      item.category,
      item.author,
      item.url ? item.description : '',
    ].some((part) => part.toLowerCase().includes(term));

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
          const installPlatform =
            platform ||
            (item.platforms.includes('web') ? 'web' : item.platforms[0]);
          const required = item.url
            ? item.dependencies[installPlatform]
            : index && registryDependencies(index, item.name, installPlatform);
          const manifestURL = item.url
            ? new URL(item.url).href
            : `/registry/${item.name}.json`;
          const target = item.url
            ? "'" + manifestURL.replace(/'/g, "'\\''") + "'"
            : item.name;
          return (
            <article
              className="docs-component-card"
              key={item.url ?? item.name}
            >
              <span className="docs-card-category">{item.category}</span>
              <h3>{item.title}</h3>
              <p>
                {item.author} · {item.license} · {item.platforms.join(', ')}
              </p>
              {item.url ? (
                <>
                  <p>{item.description}</p>
                  <p>
                    {maintenanceLabels[item.maintenance]} · {item.version}
                  </p>
                  {(platform ? [platform] : item.platforms).map((value) => (
                    <CommunityEvidence
                      key={value}
                      item={item}
                      platform={value}
                    />
                  ))}
                </>
              ) : (
                <p>
                  Maintained by App Studio · Pilot · device verification pending
                </p>
              )}
              <p>
                Dependencies for {platformNames[installPlatform]} ·{' '}
                {required
                  ? ['app-studio', ...required].join(', ')
                  : 'See registry item'}
              </p>
              <p>
                <code>
                  npx @app-studio/cli add {target}
                  {platform || installPlatform !== 'web'
                    ? ' --platform ' + installPlatform
                    : ''}
                </code>
              </p>
              <div>
                {!item.url && (
                  <code>{'@app-studio/components/' + item.name}</code>
                )}
                <a href={manifestURL}>Source manifest</a>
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
            onChange={(event) =>
              setPlatform(event.target.value as Platform | '')
            }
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
        {communityListings.length ? (
          renderListings(communityListings)
        ) : (
          <p>
            Have a registry to share?{' '}
            <Link to="/docs/registry-guide#submit-to-the-directory">
              Submit it to the directory.
            </Link>
          </p>
        )}
      </section>
    </>
  );
}
