import assert from 'node:assert/strict';
import { mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { loadManifest, writeRegistry } from '../packages/cli/author.mjs';
import { resolveItems, validateItem } from '../packages/cli/registry.mjs';

const declaration = {
  id: 'settings/notifications:best',
  path: 'qa/settings-notifications.scenario.json',
  platforms: ['web', 'android'],
};
const scenario = {
  schemaVersion: 3,
  kind: 'scenario',
  id: declaration.id,
};

function item(scenarios = [declaration]) {
  return {
    name: 'settings-panel',
    title: 'Settings panel',
    author: 'App Studio',
    type: 'registry:block',
    files: [
      {
        path: 'Settings.tsx',
        content: 'export const Settings = () => null;\n',
      },
    ],
    meta: {
      appStudio: {
        platforms: ['web', 'android'],
        entry: 'Settings.tsx',
        engine: '>=0.10.0',
        version: '1.0.0',
        license: 'MIT',
        qa: { schemaVersion: 1, scenarios },
      },
    },
  };
}

async function fixture(t) {
  const directory = await mkdtemp(
    join(tmpdir(), 'app-studio-qa-registry-test-')
  );
  t.after(() => rm(directory, { recursive: true, force: true }));
  const metadata = join(directory, 'registry.json');
  const casePath = join(directory, declaration.path);
  const entry = item();
  await mkdir(join(directory, 'qa'));
  await writeFile(join(directory, 'Settings.tsx'), entry.files[0].content);
  await writeFile(
    metadata,
    JSON.stringify({ name: 'example', items: [entry] })
  );
  return { directory, metadata, casePath };
}

test('validates optional QA metadata and keeps fixture paths inside the registry', () => {
  assert.doesNotThrow(() => validateItem(item()));
  const legacy = item();
  delete legacy.meta.appStudio.qa;
  assert.doesNotThrow(() => validateItem(legacy));

  for (const path of [
    '/qa/settings.scenario.json',
    'https://example.com/qa/settings.scenario.json',
    'qa/../settings.scenario.json',
    'qa/%2e%2e/settings.scenario.json',
    'qa/settings.json',
    'qa/settings.scenario.json?token=other',
  ]) {
    assert.throws(
      () => validateItem(item([{ ...declaration, path }])),
      /Invalid QA scenarios|Invalid registry file path/,
      path
    );
  }
  for (const scenarios of [
    [],
    [{ ...declaration, id: 'Unstable id' }],
    [{ ...declaration, command: 'test' }],
    [{ ...declaration, platforms: ['ios'] }],
    [{ ...declaration, platforms: [] }],
    [{ ...declaration, platforms: ['web', 'web'] }],
    [declaration, { ...declaration, path: 'qa/other.scenario.json' }],
    [declaration, { ...declaration, id: 'settings/another:best' }],
  ]) {
    assert.throws(() => validateItem(item(scenarios)), /Invalid QA scenarios/);
  }
  const unsupported = item();
  unsupported.meta.appStudio.qa.schemaVersion = 2;
  assert.throws(() => validateItem(unsupported), /Invalid QA scenarios/);
});

test('author builds emit an unchanged sidecar discoverable from both registry documents', async (t) => {
  const { directory, metadata, casePath } = await fixture(t);
  const expected = JSON.stringify(scenario, null, 2) + '\n';
  await writeFile(casePath, expected);
  const manifest = await loadManifest(metadata);
  const out = join(directory, 'dist/registry');
  await writeRegistry(out, manifest);

  const read = async (file) =>
    JSON.parse(await readFile(join(out, file), 'utf8'));
  const builtItem = await read('settings-panel.json');
  const index = await read('registry.json');
  assert.deepEqual(
    index.items[0].meta.appStudio.qa,
    builtItem.meta.appStudio.qa
  );
  assert.deepEqual(builtItem.meta.appStudio.qa.scenarios, [declaration]);
  assert.equal(await readFile(join(out, declaration.path), 'utf8'), expected);
  assert.deepEqual(
    builtItem.files.map(({ path }) => path),
    ['Settings.tsx']
  );
  assert.ok(!('qaScenarios' in index));

  const registryUrl = 'https://example.com/registry/settings-panel.json';
  const requests = [];
  await resolveItems(registryUrl, 'android', '0.10.0', async (url) => {
    requests.push(url);
    return builtItem;
  });
  assert.deepEqual(requests, [registryUrl]);
});

test('author rejects missing, mismatched and non-Scenario-v3 sidecars', async (t) => {
  const { metadata, casePath } = await fixture(t);
  await assert.rejects(loadManifest(metadata), { code: 'ENOENT' });
  for (const invalid of [
    { ...scenario, schemaVersion: 2 },
    { ...scenario, kind: 'subscenario' },
    { ...scenario, id: 'settings/other:best' },
  ]) {
    await writeFile(casePath, JSON.stringify(invalid));
    await assert.rejects(loadManifest(metadata), /Invalid Scenario v3/);
  }
});
