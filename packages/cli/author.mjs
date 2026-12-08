import {
  mkdir,
  readdir,
  readFile,
  writeFile,
  copyFile,
} from 'node:fs/promises';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  confined,
  itemSchema,
  json,
  readJSON,
  slug,
  validateItem,
  validatePathTree,
} from './registry.mjs';

export async function loadQaScenarios(root, items) {
  const scenarios = new Map();
  for (const item of items) {
    validateItem(item);
    for (const { id, path } of item.meta.appStudio.qa?.scenarios ?? []) {
      if (!scenarios.has(path)) {
        const content = await readFile(
          await confined(resolve(root), path),
          'utf8'
        );
        scenarios.set(path, { content, scenario: JSON.parse(content) });
      }
      const { scenario } = scenarios.get(path);
      if (
        scenario?.schemaVersion !== 3 ||
        scenario.kind !== 'scenario' ||
        scenario.id !== id
      ) {
        throw new Error(
          `Invalid Scenario v3 ${path} for ${item.name}: expected ${id}`
        );
      }
    }
  }
  return new Map([...scenarios].map(([path, { content }]) => [path, content]));
}

export async function loadManifest(file) {
  const manifest = await readJSON(file);
  if (
    !slug.test(manifest.name ?? '') ||
    !Array.isArray(manifest.items) ||
    !manifest.items.length
  ) {
    throw new Error('A registry needs a name and a non-empty items list');
  }
  const root = dirname(resolve(file));
  const names = new Set();
  for (const item of manifest.items) {
    validateItem(item, { content: false });
    if (names.has(item.name))
      throw new Error(`Duplicate registry item: ${item.name}`);
    names.add(item.name);
  }
  validatePathTree(
    manifest.items.flatMap((item) => item.files.map(({ path }) => path))
  );
  const items = [];
  for (const item of manifest.items) {
    items.push({
      ...item,
      $schema: itemSchema,
      files: await Promise.all(
        item.files.map(async ({ path, type }) => ({
          path,
          type: type ?? item.type,
          content: await readFile(await confined(root, path), 'utf8'),
        }))
      ),
    });
  }

  const done = new Set();
  const visiting = new Set();
  function visit(item) {
    if (done.has(item.name)) return;
    if (visiting.has(item.name))
      throw new Error(`Circular registry dependency: ${item.name}`);
    visiting.add(item.name);
    for (const name of item.registryDependencies ?? []) {
      if (!slug.test(name)) continue; // External item URLs are checked at installation.
      const dependency = items.find((entry) => entry.name === name);
      if (!dependency) throw new Error(`Missing registry dependency: ${name}`);
      if (
        item.meta.appStudio.platforms.some(
          (value) => !dependency.meta.appStudio.platforms.includes(value)
        )
      ) {
        throw new Error(`Platform mismatch: ${item.name} depends on ${name}`);
      }
      visit(dependency);
    }
    visiting.delete(item.name);
    done.add(item.name);
  }
  for (const item of items) visit(item);
  const qaScenarios = await loadQaScenarios(root, items);
  return { ...manifest, items, qaScenarios };
}

export async function writeRegistry(
  directory,
  { qaScenarios = new Map(), ...manifest }
) {
  if (manifest.items.some((item) => item.name === 'registry')) {
    throw new Error('The name registry is reserved for the index');
  }
  const root = resolve(directory);
  const scenarioPaths = new Set();
  for (const item of manifest.items) {
    validateItem(item);
    for (const { path } of item.meta.appStudio.qa?.scenarios ?? []) {
      scenarioPaths.add(path);
    }
  }
  const sidecars = await Promise.all(
    [...scenarioPaths].map(async (path) => {
      const content = qaScenarios.get(path);
      if (content === undefined)
        throw new Error(`Missing QA scenario: ${path}`);
      return { target: await confined(root, path), content };
    })
  );
  await mkdir(root, { recursive: true });
  const index = {
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    ...manifest,
    items: manifest.items.map(({ files, ...item }) => ({
      ...item,
      files: files.map(({ content, ...file }) => file),
    })),
  };
  for (const { target, content } of sidecars) {
    await mkdir(dirname(target), { recursive: true });
    await writeFile(target, content);
  }
  for (const item of manifest.items) {
    await writeFile(await confined(root, `${item.name}.json`), json(item));
  }
  await writeFile(await confined(root, 'registry.json'), json(index));
}

export async function createRegistry(directory) {
  const template = fileURLToPath(new URL('./template/', import.meta.url));
  await mkdir(directory);
  for (const name of await readdir(template)) {
    await copyFile(resolve(template, name), resolve(directory, name));
  }
}
