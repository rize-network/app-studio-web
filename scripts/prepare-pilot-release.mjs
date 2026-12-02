import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cp, mkdir, mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { basename, join, resolve } from 'node:path';
import semver from 'semver';

const version = process.argv[2];
if (!version || !semver.valid(version)) {
  throw new Error('Pass a version, for example 0.12.3 or 0.12.3-rc.1.');
}
const engineArchive = process.env.APP_STUDIO_ENGINE_ARCHIVE;
if (
  !engineArchive ||
  !/^app-studio-[\w.-]+\.tgz$/.test(basename(engineArchive))
) {
  throw new Error(
    'Set APP_STUDIO_ENGINE_ARCHIVE to a packed app-studio engine (.tgz).'
  );
}
const engineBytes = await readFile(engineArchive);
const tag = semver.prerelease(version) ? 'next' : 'latest';

const root = resolve('.');
const output = resolve('cache', 'pilot-release');
await mkdir(output, { recursive: true });
const directory = await mkdtemp(join(output, version + '-'));
const staging = join(directory, 'components');
await mkdir(staging);

async function readJSON(file) {
  return JSON.parse(await readFile(file, 'utf8'));
}

function pack(source) {
  const raw = execFileSync(
    'npm',
    [
      'pack',
      source,
      '--ignore-scripts',
      '--cache',
      join(output, 'npm-cache'),
      '--json',
      '--pack-destination',
      directory,
    ],
    { encoding: 'utf8' }
  );
  const result = JSON.parse(raw);
  return (Array.isArray(result) ? result[0] : Object.values(result)[0])
    .filename;
}

const manifest = await readJSON('package.json');
for (const entry of Object.values(manifest.exports)) {
  const target = entry.import?.default ?? entry.default;
  if (target) await readFile(target);
  if (entry['react-native']?.default)
    await readFile(entry['react-native'].default);
}
for (const name of [
  ...manifest.files.filter((name) => name !== 'dist'),
  'dist',
  'LICENSE',
  'README.md',
]) {
  await cp(name, join(staging, name), { recursive: true });
}
await writeFile(
  join(staging, 'package.json'),
  JSON.stringify(
    {
      ...manifest,
      version,
      publishConfig: { ...manifest.publishConfig, tag },
    },
    null,
    2
  ) + '\n'
);

execFileSync(
  process.execPath,
  ['scripts/build-registry.mjs', join(staging, 'dist/registry'), version],
  {
    cwd: root,
    stdio: 'inherit',
  }
);
await cp(join(staging, 'dist/registry'), join(directory, 'registry'), {
  recursive: true,
});

const engineName = basename(engineArchive);
await writeFile(join(directory, engineName), engineBytes, { flag: 'wx' });
const archives = [engineName, pack(staging), pack(resolve('packages/cli'))];
const hashes = [];
for (const name of archives) {
  const content = await readFile(join(directory, name));
  hashes.push(createHash('sha256').update(content).digest('hex') + '  ' + name);
}
await writeFile(join(directory, 'SHA256SUMS'), hashes.join('\n') + '\n');
execFileSync(process.execPath, ['scripts/check-pilot-release.mjs', directory], {
  cwd: root,
  stdio: 'inherit',
});
await rm(staging, { recursive: true });
console.log(directory);
for (const name of archives) console.log(name);
