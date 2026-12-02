import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import semver from 'semver';
import {
  officialRegistry,
  slug,
  validateItem,
} from '../packages/cli/registry.mjs';

const [directory, mode, ...extra] = process.argv.slice(2);
if (!directory || (mode && mode !== '--published') || extra.length) {
  throw new Error(
    'Usage: npm run check:pilot-release -- <directory> [--published]'
  );
}

const archiveNames = [
  'app-studio',
  '@app-studio/components',
  '@app-studio/cli',
];
const root = resolve(directory);
const release = new Map();
const checksums = await readFile(resolve(root, 'SHA256SUMS'), 'utf8');

function packedFile(archive, path) {
  return execFileSync('tar', ['-xOzf', archive, `package/${path}`], {
    encoding: 'utf8',
  });
}

for (const line of checksums.trim().split('\n')) {
  const entry = /^([a-f0-9]{64}) {2}([\w.-]+\.tgz)$/.exec(line);
  assert(entry, 'Invalid archive checksum entry');
  const [, sha256, filename] = entry;
  const archive = resolve(root, filename);
  const bytes = await readFile(archive);
  assert.equal(
    createHash('sha256').update(bytes).digest('hex'),
    sha256,
    filename
  );
  const { name, version, publishConfig, exports } = JSON.parse(
    packedFile(archive, 'package.json')
  );
  assert(archiveNames.includes(name), `Unexpected package name ${name}`);
  assert(!release.has(name), `Duplicate archive for ${name}`);
  assert(semver.valid(version), `Invalid version for ${name}`);
  const tag =
    publishConfig?.tag ?? (semver.prerelease(version) ? 'next' : 'latest');
  const integrity = `sha512-${createHash('sha512')
    .update(bytes)
    .digest('base64')}`;
  release.set(name, { archive, version, tag, integrity, exports });
}
assert.deepEqual(
  [...release.keys()].sort(),
  [...archiveNames].sort(),
  'Required archives'
);

const components = release.get('@app-studio/components');
const engine = release.get('app-studio');
const registry = new Map();
async function readRegistryFile(name) {
  const file = `${name}.json`;
  const local = JSON.parse(
    await readFile(resolve(root, 'registry', file), 'utf8')
  );
  const packed = JSON.parse(
    packedFile(components.archive, `dist/registry/${file}`)
  );
  assert.deepEqual(local, packed, `${file} differs from the component archive`);
  registry.set(file, local);
  return local;
}

const index = await readRegistryFile('registry');
const pilot = JSON.parse(
  await readFile(new URL('../registry/pilot.json', import.meta.url), 'utf8')
);
assert(Array.isArray(index.items), 'Missing registry index items');
assert.deepEqual(
  index.items.map((item) => item?.name).sort(),
  [...Object.keys(pilot), 'theme'].sort(),
  'The registry must contain every pilot component, block and theme'
);
for (const item of index.items) {
  assert(
    typeof item?.name === 'string' &&
      slug.test(item.name) &&
      item.name !== 'registry',
    'Invalid registry item name'
  );
  assert(
    !registry.has(`${item.name}.json`),
    `Duplicate registry item ${item.name}`
  );
  const source = await readRegistryFile(item.name);
  validateItem(source);
  assert.equal(source.name, item.name);
  const { files, ...metadata } = source;
  assert.deepEqual(
    item,
    { ...metadata, files: files.map(({ content, ...file }) => file) },
    `${item.name} index metadata differs from the item manifest`
  );
  const meta = source.meta.appStudio;
  assert.equal(meta.version, components.version, item.name);
  assert.equal(meta.npmImport, `@app-studio/components/${item.name}`);
  const subpath = components.exports?.[`./${item.name}`];
  assert(subpath?.import?.default, `Missing ESM export for ${meta.npmImport}`);
  assert(
    subpath.require?.default,
    `Missing CommonJS export for ${meta.npmImport}`
  );
  assert(
    subpath['react-native']?.default,
    `Missing native export for ${meta.npmImport}`
  );
  for (const platform of meta.platforms) {
    const range = meta.engineByPlatform?.[platform] ?? meta.engine;
    assert(
      semver.satisfies(engine.version, range, { includePrerelease: true }),
      `${item.name} requires app-studio ${range} on ${platform}. Kit: ${engine.version}`
    );
  }
}
console.log(
  `Verified ${release.size} archives and ${
    registry.size - 1
  } staged registry items.`
);

if (mode === '--published') {
  async function fetchJSON(url) {
    const response = await fetch(url, { signal: AbortSignal.timeout(15_000) });
    assert(response.ok, `${url}: HTTP ${response.status}`);
    try {
      return await response.json();
    } catch (error) {
      throw new Error(`${url} did not return JSON`, { cause: error });
    }
  }

  for (const [name, { version, tag, integrity }] of release) {
    const endpoint = `https://registry.npmjs.org/${encodeURIComponent(name)}`;
    const published = await fetchJSON(`${endpoint}/${version}`);
    assert.equal(
      published.dist?.integrity,
      integrity,
      `${name}@${version} integrity`
    );
    const tags = await fetchJSON(`${endpoint}/${encodeURIComponent(tag)}`);
    assert.equal(tags.version, version, `${name} ${tag} tag`);
  }
  for (const [file, local] of registry) {
    const hosted = await fetchJSON(new URL(file, officialRegistry));
    assert.deepEqual(hosted, local, `${file} differs from the hosted registry`);
  }
  console.log(
    'Verified npm integrity, distribution tags and hosted registry contents.'
  );
}
