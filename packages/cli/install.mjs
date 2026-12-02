import { createRequire } from 'node:module';
import {
  link,
  lstat,
  mkdir,
  mkdtemp,
  readFile,
  realpath,
  rename,
  rm,
  rmdir,
  unlink,
  writeFile,
} from 'node:fs/promises';
import { basename, dirname, join } from 'node:path';
import semver from 'semver';
import { localizeImports } from './imports.mjs';
import {
  confined,
  dependencyParts,
  digest,
  fetchItem,
  itemURL,
  json,
  platforms,
  readJSON,
  resolveItems,
  validatePathTree,
} from './registry.mjs';

const ledgerPath = '.app-studio/registry-lock.json';
const lockPath = '.app-studio/install.lock';

function registryDirectory(address) {
  const namespace = digest(new URL('.', address).href).slice(0, 16);
  return `components/app-studio/${namespace}`;
}

async function engineVersion(root) {
  try {
    const require = createRequire(join(root, 'package.json'));
    let directory = dirname(require.resolve('app-studio'));
    while (directory !== dirname(directory)) {
      const manifest = await readJSON(join(directory, 'package.json')).catch(
        (error) => {
          if (error.code !== 'ENOENT') throw error;
        }
      );
      if (manifest?.name === 'app-studio') return manifest.version;
      directory = dirname(directory);
    }
  } catch (error) {
    if (error.code !== 'MODULE_NOT_FOUND') throw error;
  }
  throw new Error(
    'Install app-studio in this project before adding a component.'
  );
}

async function localFile(root, path) {
  const target = await confined(root, path);
  return readFile(target).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });
}

async function reportPeerVersions(root, dependencies, report) {
  if (!dependencies.length) return;
  const resolver = createRequire(join(root, 'package.json'));
  const requirements = new Map();
  for (const specifier of dependencies) {
    const [, name, range = '*'] = dependencyParts(specifier);
    if (!requirements.has(name)) requirements.set(name, new Set());
    requirements.get(name).add(range);
  }

  for (const [name, ranges] of requirements) {
    const installed = await installedPeerVersion(resolver, name);
    const versions = [...ranges];
    if (
      installed &&
      versions.every((range) => semver.satisfies(installed, range))
    )
      continue;

    const required =
      versions.length === 1
        ? JSON.stringify(versions[0] === '*' ? name : `${name}@${versions[0]}`)
        : `${name} at a version that satisfies all of ${versions
            .map((range) => JSON.stringify(range))
            .join(', ')}`;
    report(
      installed
        ? `Incompatible dependency: ${name}@${installed}. Install ${required} in this project.`
        : `Dependency version not found in this project: ${name}. Install ${required}.`
    );
  }
}

async function installedPeerVersion(resolver, name) {
  try {
    const manifest = await readJSON(resolver.resolve(`${name}/package.json`));
    if (manifest.name === name && semver.valid(manifest.version))
      return manifest.version;
  } catch {
    // Many packages keep package.json private in their exports map.
  }
  for (const directory of resolver.resolve.paths(name) ?? []) {
    try {
      const manifest = await readJSON(join(directory, name, 'package.json'));
      if (manifest.name === name && semver.valid(manifest.version))
        return manifest.version;
    } catch {
      // A diagnostic must not prevent the user from reviewing or copying source.
    }
  }
}

async function plan(url, selected, engine, load = fetchItem) {
  const sources = new Map();
  const dependencies = new Set();
  const items = {};
  const responses = new Map();
  const read = (address) => {
    if (!responses.has(address)) responses.set(address, load(address));
    return responses.get(address);
  };
  for (const platform of selected) {
    const resolved = await resolveItems(url, platform, engine, read);
    for (const [address, item] of resolved) {
      const meta = item.meta.appStudio;
      const directory = registryDirectory(address);
      const imports = new Map(
        Object.entries(meta.registryImports ?? {}).map(([specifier, ref]) => {
          const dependencyURL = itemURL(ref, address);
          const entry = resolved.get(dependencyURL).meta.appStudio.entry;
          return [specifier, `${registryDirectory(dependencyURL)}/${entry}`];
        })
      );
      for (const value of [
        ...(item.dependencies ?? []),
        ...(meta.dependencies?.[platform] ?? []),
      ]) {
        dependencies.add(value);
      }
      const files = {};
      for (const file of item.files) {
        const path = `${directory}/${file.path}`;
        const content = await localizeImports(path, file.content, imports);
        const hash = digest(content);
        const key = path.toLowerCase();
        const existing = sources.get(key);
        if (existing && (existing.hash !== hash || existing.path !== path)) {
          throw new Error(`Conflicting registry files: ${path}`);
        }
        sources.set(key, { path, hash, content });
        files[path] = hash;
      }
      items[address] = {
        version: meta.version,
        entry: `${directory}/${meta.entry}`,
        files,
        registryDependencies: (item.registryDependencies ?? []).map((ref) =>
          itemURL(ref, address)
        ),
      };
    }
  }
  validatePathTree(Array.from(sources.values(), ({ path }) => path));
  return {
    sources,
    dependencies: [...dependencies].sort(),
    items,
    entry: items[url].entry,
  };
}

async function state(root) {
  const stored = await localFile(root, ledgerPath);
  if (!stored) return { version: 1, items: {} };
  const value = JSON.parse(stored.toString('utf8'));
  if (value.version !== 1 || !value.items || typeof value.items !== 'object') {
    throw new Error('Unsupported App Studio registry lock file');
  }
  return value;
}

function installedFiles(items, addresses) {
  const files = new Set();
  const visited = new Set();
  const pending = [...addresses];
  while (pending.length) {
    const address = pending.pop();
    if (visited.has(address) || !items[address]) continue;
    visited.add(address);
    const item = items[address];
    for (const path of Object.keys(item.files ?? {})) files.add(path);
    pending.push(...(item.registryDependencies ?? []));
  }
  return files;
}

async function changes(root, plan, previous, installing) {
  const tracked = new Set(
    Object.values(previous.items).flatMap((item) =>
      Object.keys(item.files ?? {})
    )
  );
  const result = [];
  for (const { path, hash, content } of plan.sources.values()) {
    const current = await localFile(root, path);
    if (!current) {
      result.push({ path, status: 'new', content });
    } else if (digest(current) !== hash || (installing && !tracked.has(path))) {
      result.push({
        path,
        status: 'changed',
        content,
        local: current.toString('utf8'),
      });
    }
  }
  return result;
}

export async function runInstall({
  directory,
  ref,
  registry,
  platform = 'web',
  mode = 'add',
  dryRun = false,
  load,
  engine,
  report = console.log,
}) {
  const root = await realpath(directory);
  await readJSON(join(root, 'package.json'));
  const selected = platform === 'universal' ? platforms : [platform];
  if (selected.some((value) => !platforms.includes(value)))
    throw new Error(`Unknown platform: ${platform}`);
  const url = itemURL(ref, registry);
  const proposal = await plan(
    url,
    selected,
    engine ?? (await engineVersion(root)),
    load
  );

  async function review() {
    const previous = await state(root);
    const diff = await changes(root, proposal, previous, mode === 'add');
    if (mode === 'diff') {
      const installed = previous.items[url];
      if (!installed) throw new Error(`This item is not tracked: ${url}`);
      report(`${installed.version} → ${proposal.items[url].version}`);
      for (const path of installedFiles(
        previous.items,
        Object.keys(proposal.items)
      )) {
        if (!proposal.sources.has(path.toLowerCase()))
          diff.push({ path, status: 'removed upstream' });
      }
      for (const { path, status, local, content } of diff) {
        report(`${status}: ${path}`);
        if (status === 'changed')
          report(
            `--- local\n${printable(local)}\n+++ registry\n${printable(
              content
            )}`
          );
      }
      if (!diff.length) report('No file changes.');
      return;
    }

    const conflicts = diff.filter(({ status }) => status === 'changed');
    if (conflicts.length)
      throw new Error(
        'Existing files would be overwritten:\n' +
          conflicts.map(({ path }) => path).join('\n')
      );
    report(`Entry: ${proposal.entry}`);
    report(
      `Dependencies to check: ${
        proposal.dependencies.join(', ') ||
        'none beyond the platform and app-studio'
      }`
    );
    await reportPeerVersions(root, proposal.dependencies, report);
    for (const { path } of diff) report(`Add ${path}`);
    if (dryRun) return;

    const nextState = json({
      version: 1,
      items: { ...previous.items, ...proposal.items },
    });
    const staging = await mkdtemp(join(root, '.app-studio', 'stage-'));
    const written = [];
    const directories = [];
    try {
      await writeFile(join(staging, 'ledger'), nextState);
      for (const [index, { path, content }] of diff.entries()) {
        const target = await confined(root, path);
        const created = await mkdir(dirname(target), { recursive: true });
        if (created) {
          for (
            let at = dirname(target);
            at !== dirname(created);
            at = dirname(at)
          )
            directories.push(at);
        }
        const staged = join(staging, String(index));
        await writeFile(staged, content);
        // link never replaces a file created after the preflight check.
        await link(staged, await confined(root, path));
        written.push(target);
      }
      await rename(join(staging, 'ledger'), await confined(root, ledgerPath));
    } catch (error) {
      for (const path of written.reverse()) await unlink(path);
      for (const folder of directories)
        await rmdir(folder).catch((failure) => {
          if (!['ENOENT', 'ENOTEMPTY'].includes(failure.code)) throw failure;
        });
      throw error;
    } finally {
      await rm(staging, { recursive: true, force: true });
    }
  }

  if (mode === 'diff' || dryRun) return review();
  const lock = await confined(root, lockPath);
  const parent = dirname(lock);
  await mkdir(parent, { recursive: true });
  const stat = await lstat(parent);
  if (stat.isSymbolicLink())
    throw new Error(`Unsafe path: ${basename(parent)}`);
  await mkdir(lock).catch((error) => {
    if (error.code === 'EEXIST')
      throw new Error('An App Studio installation is already running.');
    throw error;
  });
  try {
    await review();
  } finally {
    await rmdir(lock);
  }
}

function printable(content) {
  // Registry file content may contain terminal control sequences.
  return content.replace(/[\u0000-\u0009\u000b-\u001f\u007f-\u009f]/g, (char) =>
    JSON.stringify(char).slice(1, -1)
  );
}
