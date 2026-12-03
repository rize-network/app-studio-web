import { spawn } from 'node:child_process';
import { cp, mkdtemp, readFile, realpath, rm, symlink, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInstall } from '../../packages/cli/install.mjs';
import { confined, validateItem } from '../../packages/cli/registry.mjs';

export const pilotDirectory = fileURLToPath(new URL('../native-pilot/', import.meta.url));
const dependencies = fileURLToPath(new URL('./node_modules/', import.meta.url));
const registryBase = new URL('http://127.0.0.1/registry/');

export function command(binary, args, options = {}) {
  return new Promise((done, reject) => {
    const child = spawn(binary, args, { stdio: 'inherit', ...options });
    child.on('error', reject);
    child.on('exit', (code, signal) => {
      if (code === 0) done();
      else reject(new Error(`${binary} ${args.join(' ')} exited with ${code ?? signal}`));
    });
  });
}

export async function registryItem(root, name) {
  const item = JSON.parse(await readFile(await confined(root, `${name}.json`), 'utf8'));
  validateItem(item);
  if (item.name !== name) throw new Error(`Expected registry item ${name}, got ${item.name}`);
  return item;
}

async function installPanel(directory, platform, registryRoot) {
  const entries = {};
  for (const ref of platform === 'android' ? ['settings-panel', 'sign-in', 'theme'] : ['settings-panel', 'theme']) {
    await runInstall({
      directory,
      ref,
      registry: registryBase.href,
      platform,
      async load(address) {
        const url = new URL(address);
        const entry = /^\/registry\/([a-z0-9-]+)\.json$/.exec(url.pathname)?.[1];
        if (url.origin !== registryBase.origin || !entry || url.search || url.hash) {
          throw new Error(`Unexpected registry dependency: ${address}`);
        }
        return registryItem(registryRoot, entry);
      },
    });
    const lock = JSON.parse(await readFile(join(directory, '.app-studio/registry-lock.json'), 'utf8'));
    const entry = lock.items[new URL(`${ref}.json`, registryBase)]?.entry;
    if (!entry) throw new Error(`Registry did not install ${ref}`);
    entries[ref] = JSON.stringify(`./${entry.replace(/\.(tsx?|jsx?)$/, '')}`);
  }
  return entries;
}

export async function createFixture(platform, registryRoot) {
  const directory = await realpath(await mkdtemp(join(tmpdir(), 'app-studio-settings-qa-')));
  const cleanup = () => rm(directory, { recursive: true, force: true });
  try {
    if (platform === 'web') {
      await writeFile(join(directory, 'package.json'), await readFile(new URL('./package.json', import.meta.url)));
      await symlink(dependencies, join(directory, 'node_modules'), 'dir');
      const entries = await installPanel(directory, platform, registryRoot);
      await writeFile(join(directory, 'index.html'), '<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"><title>Registry settings QA</title><link rel="icon" href="data:,"></head><body><div id="root"></div><script type="module" src="/App.tsx"></script></body></html>\n');
      const app = await readFile(new URL('./WebApp.tsx', import.meta.url), 'utf8');
      await writeFile(
        join(directory, 'App.tsx'),
        app.replace('"@app-studio/components/settings-panel"', entries['settings-panel'])
          .replace('"@app-studio/components/theme"', entries.theme)
      );
    } else {
      for (const name of ['package.json', 'app.json', 'Pilot.tsx', 'with-scene-lifecycle.cjs']) {
        await cp(join(pilotDirectory, name), join(directory, name));
      }
      await command('npm', ['install', '--legacy-peer-deps', '--no-audit', '--no-fund', '--ignore-scripts'], { cwd: directory });
      const entries = await installPanel(directory, platform, registryRoot);
      const app = await readFile(join(pilotDirectory, 'App.tsx'), 'utf8');
      await writeFile(
        join(directory, 'App.tsx'),
        app.replace(/(['"])@app-studio\/components\/(settings-panel|sign-in|theme)\1/g, (_match, _quote, ref) => entries[ref])
      );
    }
    return { directory, cleanup };
  } catch (error) {
    await cleanup();
    throw error;
  }
}

export function pathSetting(env, fallback) {
  return resolve(process.env[env] ?? fallback);
}
