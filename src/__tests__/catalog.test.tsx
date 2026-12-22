import { existsSync, readFileSync } from 'node:fs';
import { expect, test } from 'vitest';
import * as native from 'src/components/index.shared';
import {
  filterShowcase,
  showcaseCategories,
  showcaseEntries,
} from 'src/pages/showcase/catalog';
import { demoModules } from 'src/pages/showcase/demos';
import { highlights } from 'src/pages/landing.page';
import { findGuide } from 'src/pages/docs/docs.config';
import referenceNames from 'src/pages/docs/component-reference-names.json';
import {
  benchmark,
  shadcnRows,
  tailwindRows,
} from 'src/pages/compare/compare.data';
import results from '../../registry/comparison/results.json';

/** Exported by the engine, or under the name of their parts. */
const ENGINE_OR_GROUP = new Set([
  'Center',
  'File',
  'Formik',
  'Horizontal',
  'Message',
  'Text',
  'Vertical',
]);

const names = showcaseEntries.map((entry) => entry.name);
const cells = (entries: typeof showcaseEntries) =>
  entries.reduce((sum, entry) => sum + (entry.wide ? 2 : 1), 0);

test('every entry has one name, one demo and a page that documents it', async () => {
  expect(new Set(names).size).toBe(names.length);
  for (const { id } of showcaseCategories) {
    const { demos } = await demoModules[id]();
    expect(Object.keys(demos).sort(), id).toEqual(
      showcaseEntries
        .filter((entry) => entry.category === id)
        .map((entry) => entry.name)
        .sort()
    );
  }
  for (const entry of showcaseEntries) {
    const [page] = entry.href.replace('/docs/', '').split('#');
    expect(
      Boolean(findGuide(page)) || referenceNames.includes(page),
      entry.href
    ).toBe(true);
  }
}, 30000);

test('the grids have no hole on a wide screen', () => {
  for (const { id } of showcaseCategories) {
    expect(
      cells(showcaseEntries.filter((entry) => entry.category === id)) % 3,
      id
    ).toBe(0);
    const picked = highlights[id].map(
      (name) => showcaseEntries.find((entry) => entry.name === name)!
    );
    expect(
      picked.every((entry) => entry.category === id),
      id
    ).toBe(true);
    expect(cells(picked) % 3, `${id} on the landing page`).toBe(0);
  }
});

test('an entry says it runs on React Native when the package exports it there', () => {
  const { exports } = JSON.parse(readFileSync('package.json', 'utf8'));
  for (const entry of showcaseEntries) {
    if (entry.category === 'Motion' || !(entry.name in native)) continue;
    expect(entry.native ?? false, entry.name).toBe(true);
  }
  // Some have an entry point of their own, for their optional dependency.
  for (const entry of showcaseEntries.filter(
    (item) => item.native && item.category !== 'Motion'
  )) {
    const own = Object.keys(exports).some(
      (path) =>
        path.toLowerCase() === `./native/${entry.name.toLowerCase()}` ||
        path.toLowerCase() === `./${entry.name.toLowerCase()}`
    );
    expect(
      entry.name in native ||
        own ||
        existsSync(`src/components/${entry.name}/${entry.name}.native.tsx`) ||
        ENGINE_OR_GROUP.has(entry.name),
      entry.name
    ).toBe(true);
  }
});

test('search looks at names, summaries and other libraries\u2019 names', () => {
  const found = (query: string, category?: string) =>
    filterShowcase(query, category).map((entry) => entry.name);
  expect(found('dialog')).toContain('Modal');
  expect(found('COLOR')).toEqual(expect.arrayContaining(['ColorPicker']));
  expect(found('')).toHaveLength(names.length);
  expect(found('button', 'Navigation')).toEqual([]);
  expect(found('no such thing')).toEqual([]);
});

test('the sizes on the comparison pages are the ones that were measured', () => {
  const { measurements, versions } = results as unknown as {
    versions: Record<string, string>;
    measurements: Record<
      string,
      { jsGzip: number; cssGzip: number; packages: string[] }
    >;
  };
  const measured = (name: string) => ({
    bytes: measurements[name].jsGzip + measurements[name].cssGzip,
    packages: measurements[name].packages.length,
  });
  expect(benchmark.signIn.appStudio).toEqual(measured('app-studio'));
  expect(benchmark.signIn.shadcn).toEqual(measured('tailwind'));
  expect(benchmark.settings.appStudio).toEqual(measured('settings-app-studio'));
  expect(benchmark.settings.shadcn).toEqual(measured('settings-tailwind'));
  expect(benchmark.engine.appStudio).toBe(
    measured('settings-app-studio-engine').bytes
  );
  expect(benchmark.engine.tailwind).toBe(
    measured('settings-tailwind-engine').bytes
  );
  for (const name of ['app-studio', '@app-studio/components', 'react'])
    expect(benchmark.versions.toLowerCase()).toContain(versions[name]);
});

test('the comparison names what the other tool does better, and its sources', () => {
  for (const rows of [shadcnRows(names.length), tailwindRows]) {
    expect(rows.some((row) => row.lead === 'other')).toBe(true);
    for (const row of rows)
      if (row.source) expect(new URL(row.source).protocol).toBe('https:');
  }
});
