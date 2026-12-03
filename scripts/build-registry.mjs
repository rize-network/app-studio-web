import { readFileSync, statSync } from 'node:fs';
import { dirname, posix } from 'node:path';
import semver from 'semver';
import ts from 'typescript';
import { loadQaScenarios, writeRegistry } from '../packages/cli/author.mjs';
import { validateCommunityDirectory } from './community-registry.mjs';
import {
  itemSchema,
  officialRegistry,
  readJSON,
} from '../packages/cli/registry.mjs';

const pilot = await readJSON('registry/pilot.json');
validateCommunityDirectory(await readJSON('registry/community.json'));
const pkg = await readJSON('package.json');
const version = process.argv[3] ?? pkg.version;
const engine = '>=0.9.5';
const engineCompatibility = semver.gte(version, '0.12.1-0')
  ? { engine, engineByPlatform: { ios: '>=0.10.0', android: '>=0.10.0' } }
  : { engine };
const items = Object.entries(pilot).map(([id, item]) => [
  id,
  { ...item, entry: `src/${item.entry}.ts` },
]);
items.push([
  'theme',
  {
    title: 'Theme',
    category: 'Foundations',
    type: 'registry:lib',
    entry: 'src/design-system/theme.tsx',
  },
]);
const entries = new Map(items.map(([id, item]) => [item.entry, id]));
const source = new Map();
const platforms = ['web', 'ios', 'android'];

function existing(path) {
  return statSync(path, { throwIfNoEntry: false })?.isFile();
}

function resolveImport(base, platform) {
  const suffix = platform === 'web' ? [] : [`.${platform}`, '.native'];
  return [
    base,
    ...[base, `${base}/index`].flatMap((stem) =>
      [...suffix, ''].flatMap((extension) =>
        ['.tsx', '.ts', '.d.ts', '.js', '.json'].map(
          (kind) => stem + extension + kind
        )
      )
    ),
  ].find(existing);
}

function readSource(file) {
  if (!source.has(file)) source.set(file, readFileSync(file, 'utf8'));
  return source.get(file);
}

function buildItem([id, item]) {
  const { entry } = item;
  const contents = new Map();
  const registryDependencies = new Set();
  const dependencies = {};

  for (const platform of platforms) {
    const visited = new Set();
    const npm = new Set();
    function walk(file) {
      if (visited.has(file)) return;
      visited.add(file);
      const original = readSource(file);
      let output = original;
      const imports = /\.[jt]sx?$/.test(file)
        ? ts.preProcessFile(original, true, true).importedFiles
        : [];
      for (const { fileName, pos, end } of imports.sort(
        (a, b) => b.pos - a.pos
      )) {
        if (fileName.startsWith('.') || fileName.startsWith('src/')) {
          const base = fileName.startsWith('src/')
            ? fileName
            : posix.normalize(posix.join(dirname(file), fileName));
          const resolved = resolveImport(base, platform);
          if (!resolved?.startsWith('src/')) {
            throw new Error(
              `Unresolved ${platform} import ${fileName} in ${file}`
            );
          }
          if (fileName.startsWith('src/')) {
            const relative = posix.relative(dirname(file), base);
            const specifier = relative.startsWith('.')
              ? relative
              : './' + relative;
            output =
              output.slice(0, pos + 1) + specifier + output.slice(end + 1);
          }
          const dependency = entries.get(resolved);
          if (dependency && dependency !== id)
            registryDependencies.add(dependency);
          else walk(resolved);
        } else {
          const name = fileName
            .split('/')
            .slice(0, fileName.startsWith('@') ? 2 : 1)
            .join('/');
          const range = pkg.peerDependencies[name] ?? pkg.devDependencies[name];
          if (!range)
            throw new Error(`Undeclared dependency ${name} in ${file}`);
          if (
            !['react', 'react-dom', 'react-native', 'app-studio'].includes(name)
          ) {
            npm.add(
              `${name}@${range === '*' ? pkg.devDependencies[name] : range}`
            );
          }
        }
      }
      contents.set(file, output);
    }
    walk(entry);
    dependencies[platform] = [...npm].sort();
  }

  contents.set('LICENSE.txt', readSource('LICENSE'));
  return {
    $schema: itemSchema,
    name: id,
    type: item.type,
    title: item.title,
    author: 'App Studio',
    categories: [item.category],
    registryDependencies: [...registryDependencies].sort(),
    meta: {
      appStudio: {
        entry,
        ...engineCompatibility,
        version,
        license: 'MIT',
        platforms,
        dependencies,
        npmImport: `@app-studio/components/${id}`,
        ...(item.qa === undefined ? {} : { qa: item.qa }),
      },
    },
    files: [...contents]
      .sort(([a], [b]) => a.localeCompare(b))
      .map(([path, content]) => ({
        path,
        content,
        type: item.type,
      })),
  };
}

const builtItems = items.map(buildItem);
await writeRegistry(process.argv[2] ?? 'dist/registry', {
  name: 'app-studio',
  homepage: officialRegistry,
  items: builtItems,
  qaScenarios: await loadQaScenarios('registry', builtItems),
});
