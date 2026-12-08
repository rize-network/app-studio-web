import { createHash } from 'node:crypto';
import { lstat, readFile } from 'node:fs/promises';
import { resolve, sep } from 'node:path';
import semver from 'semver';

export const itemSchema = 'https://ui.shadcn.com/schema/registry-item.json';
export const officialRegistry = 'https://app-studio-6167b.web.app/registry/';
export const platforms = ['web', 'ios', 'android'];
export const digest = (content) =>
  createHash('sha256').update(content).digest('hex');
export const slug = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const json = (value) => JSON.stringify(value, null, 2) + '\n';
export const readJSON = async (path) =>
  JSON.parse(await readFile(path, 'utf8'));
const exists = async (path) =>
  lstat(path).catch((error) => {
    if (error.code !== 'ENOENT') throw error;
  });

export function sourcePath(path) {
  const valid =
    typeof path === 'string' &&
    path.length <= 240 &&
    path
      .split('/')
      .every(
        (part) =>
          /^[a-z0-9_-][a-z0-9_.-]*$/i.test(part) &&
          !part.endsWith('.') &&
          !/^(?:node_modules|package\.json|(?:con|prn|aux|nul|com[0-9]|lpt[0-9])(?:\.|$))/i.test(
            part
          )
      ) &&
    /\.(tsx?|jsx?|css|json|md|txt)$/i.test(path);
  if (!valid) throw new Error(`Invalid registry file path: ${path}`);
  return path;
}

export function validatePathTree(paths) {
  const entries = new Map();
  for (const path of paths) {
    const parts = path.split('/');
    let current = '';
    for (const [index, part] of parts.entries()) {
      current = index === 0 ? part : `${current}/${part}`;
      const isFile = index === parts.length - 1;
      const key = current.toLowerCase();
      const previous = entries.get(key);
      if (previous) {
        if (previous.path !== current || previous.isFile !== isFile) {
          throw new Error(
            `Path collision: ${path} conflicts with ${previous.source}`
          );
        }
      } else {
        entries.set(key, { path: current, isFile, source: path });
      }
    }
  }
}

// The path is always relative to a directory chosen by the consumer.
export async function confined(root, path) {
  const target = resolve(root, path);
  if (!target.startsWith(root + sep))
    throw new Error(`Path escapes project: ${path}`);
  let current = root;
  const parts = path.split('/');
  for (let index = 0; index < parts.length; index++) {
    current = resolve(current, parts[index]);
    const stat = await exists(current);
    if (
      stat &&
      (stat.isSymbolicLink() ||
        (index === parts.length - 1 ? !stat.isFile() : !stat.isDirectory()))
    ) {
      throw new Error(`Unsafe path: ${path}`);
    }
  }
  return target;
}

const list = (value) =>
  Array.isArray(value) && value.every((entry) => typeof entry === 'string');
const npmDependency =
  /^(@[a-z0-9._-]+\/[a-z0-9._-]+|[a-z0-9][a-z0-9._-]*)(?:@([^@]+))?$/;
export function dependencyParts(value) {
  const match = typeof value === 'string' ? value.match(npmDependency) : null;
  return match && !/\/\.{1,2}$/.test(match[1]) ? match : null;
}
const moduleSpecifier =
  /^(?:@[a-z0-9._-]*\/|#)?[a-z0-9][a-z0-9._-]*(?:\/[a-z0-9][a-z0-9._-]*)*$/i;

const scenarioId = /^[a-z0-9][a-z0-9./_:-]*$/;

function validateQa(item) {
  const meta = item.meta.appStudio;
  const qa = meta.qa;
  const invalid = new Error(`Invalid QA scenarios in ${item.name}`);
  if (
    !qa ||
    qa.schemaVersion !== 1 ||
    Object.keys(qa).length !== 2 ||
    !Array.isArray(qa.scenarios) ||
    qa.scenarios.length === 0
  ) {
    throw invalid;
  }
  const ids = new Set();
  const paths = new Set();
  for (const scenario of qa.scenarios) {
    if (
      !scenario ||
      Object.keys(scenario).length !== 3 ||
      typeof scenario.id !== 'string' ||
      !scenarioId.test(scenario.id) ||
      typeof scenario.path !== 'string' ||
      !scenario.path.startsWith('qa/') ||
      !scenario.path.endsWith('.scenario.json') ||
      !list(scenario.platforms) ||
      scenario.platforms.length === 0 ||
      new Set(scenario.platforms).size !== scenario.platforms.length ||
      scenario.platforms.some((platform) => !meta.platforms.includes(platform))
    ) {
      throw invalid;
    }
    const path = sourcePath(scenario.path).toLowerCase();
    if (ids.has(scenario.id) || paths.has(path)) throw invalid;
    ids.add(scenario.id);
    paths.add(path);
  }
}

export function validateItem(item, { content = true } = {}) {
  const meta = item?.meta?.appStudio;
  if (
    !item ||
    typeof item.name !== 'string' ||
    !slug.test(item.name) ||
    ![
      'registry:ui',
      'registry:block',
      'registry:component',
      'registry:lib',
    ].includes(item.type) ||
    !item.title ||
    typeof item.title !== 'string' ||
    !item.author ||
    typeof item.author !== 'string' ||
    !meta ||
    typeof meta.license !== 'string' ||
    !meta.license ||
    typeof meta.version !== 'string' ||
    !semver.valid(meta.version) ||
    typeof meta.engine !== 'string' ||
    !semver.validRange(meta.engine) ||
    !list(meta.platforms) ||
    !meta.platforms.length ||
    meta.platforms.some((platform) => !platforms.includes(platform)) ||
    !list(item.registryDependencies ?? []) ||
    !list(item.dependencies ?? []) ||
    !Array.isArray(item.files) ||
    !item.files.length ||
    item.files.length > 250
  ) {
    throw new Error(`Invalid registry item: ${item?.name ?? '(unnamed)'}`);
  }
  if (
    item.css ||
    item.tailwind ||
    item.cssVars ||
    item.envVars ||
    item.font ||
    item.devDependencies?.length
  ) {
    throw new Error(`Unsupported project configuration in ${item.name}`);
  }
  for (const dependency of [
    ...(item.dependencies ?? []),
    ...Object.values(meta.dependencies ?? {}).flat(),
  ]) {
    const match = dependencyParts(dependency);
    if (!match || (match[2] && !semver.validRange(match[2]))) {
      throw new Error(`Invalid npm dependency in ${item.name}: ${dependency}`);
    }
  }
  for (const [platform, deps] of Object.entries(meta.dependencies ?? {})) {
    if (!meta.platforms.includes(platform) || !list(deps)) {
      throw new Error(`Invalid platform dependencies in ${item.name}`);
    }
  }
  if ('engineByPlatform' in meta) {
    const engines = meta.engineByPlatform;
    if (
      !engines ||
      typeof engines !== 'object' ||
      Array.isArray(engines) ||
      Object.entries(engines).some(
        ([platform, range]) =>
          !meta.platforms.includes(platform) ||
          typeof range !== 'string' ||
          !semver.validRange(range)
      )
    ) {
      throw new Error(`Invalid platform engine compatibility in ${item.name}`);
    }
  }
  if ('registryImports' in meta) {
    const imports = meta.registryImports;
    if (
      !imports ||
      typeof imports !== 'object' ||
      Array.isArray(imports) ||
      Object.entries(imports).some(
        ([specifier, ref]) =>
          !moduleSpecifier.test(specifier) ||
          !(item.registryDependencies ?? []).includes(ref)
      )
    ) {
      throw new Error(`Invalid registry imports in ${item.name}`);
    }
  }
  if ('qa' in meta) validateQa(item);
  const paths = new Set();
  for (const file of item.files) {
    const path = sourcePath(file?.path).toLowerCase();
    if (
      paths.has(path) ||
      file.target != null ||
      (file.type != null && file.type !== item.type) ||
      (content && typeof file.content !== 'string')
    ) {
      throw new Error(
        `Invalid or duplicate file in ${item.name}: ${file.path}`
      );
    }
    paths.add(path);
  }
  validatePathTree(item.files.map(({ path }) => path));
  if (
    !paths.has(sourcePath(meta.entry).toLowerCase()) ||
    !item.files.some((file) => file.path === meta.entry)
  ) {
    throw new Error(`Missing entry in ${item.name}: ${meta.entry}`);
  }
  return item;
}

export function itemURL(ref, registry = officialRegistry) {
  const url = new URL(slug.test(ref) ? ref + '.json' : ref, registry);
  if (
    !(
      url.protocol === 'https:' ||
      (url.protocol === 'http:' &&
        ['localhost', '127.0.0.1', '[::1]'].includes(url.hostname))
    ) ||
    url.username ||
    url.password ||
    url.hash ||
    !url.pathname.endsWith('.json')
  ) {
    throw new Error(`Invalid registry URL: ${ref}`);
  }
  return url.href;
}

export async function fetchItem(url) {
  const response = await fetch(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok || !response.body)
    throw new Error(`Cannot read ${url} (HTTP ${response.status})`);
  const chunks = [];
  let size = 0;
  for await (const chunk of response.body) {
    size += chunk.length;
    if (size > 4 * 1024 * 1024)
      throw new Error(`Registry item exceeds 4 MiB: ${url}`);
    chunks.push(chunk);
  }
  return JSON.parse(Buffer.concat(chunks).toString('utf8'));
}

export async function resolveItems(url, platform, engine, load = fetchItem) {
  const items = new Map();
  const visiting = new Set();
  async function visit(address) {
    if (items.has(address)) return;
    if (visiting.has(address))
      throw new Error(`Circular registry dependency: ${address}`);
    if (items.size + visiting.size >= 64)
      throw new Error('Too many registry dependencies');
    visiting.add(address);
    const item = validateItem(await load(address));
    const meta = item.meta.appStudio;
    if (!meta.platforms.includes(platform))
      throw new Error(`${item.name} does not support ${platform}`);
    const engineRange = meta.engineByPlatform?.[platform] ?? meta.engine;
    if (!semver.satisfies(engine, engineRange, { includePrerelease: true })) {
      throw new Error(
        `${item.name} requires app-studio ${engineRange} on ${platform}. Installed: ${engine}`
      );
    }
    for (const ref of item.registryDependencies ?? []) {
      await visit(itemURL(ref, address));
    }
    items.set(address, item);
    visiting.delete(address);
  }
  await visit(url);
  return items;
}
