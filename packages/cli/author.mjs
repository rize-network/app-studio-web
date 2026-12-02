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
  return { ...manifest, items };
}

export async function writeRegistry(directory, manifest) {
  if (manifest.items.some((item) => item.name === 'registry')) {
    throw new Error('The name registry is reserved for the index');
  }
  await mkdir(directory, { recursive: true });
  const index = {
    $schema: 'https://ui.shadcn.com/schema/registry.json',
    ...manifest,
    items: manifest.items.map(({ files, ...item }) => ({
      ...item,
      files: files.map(({ content, ...file }) => file),
    })),
  };
  for (const item of manifest.items) {
    validateItem(item);
    await writeFile(
      await confined(resolve(directory), `${item.name}.json`),
      json(item)
    );
  }
  await writeFile(
    await confined(resolve(directory), 'registry.json'),
    json(index)
  );
}

export async function createRegistry(directory) {
  const template = fileURLToPath(new URL('./template/', import.meta.url));
  await mkdir(directory);
  for (const name of await readdir(template)) {
    await copyFile(resolve(template, name), resolve(directory, name));
  }
}
