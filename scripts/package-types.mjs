import { readFile, writeFile } from 'node:fs/promises';

const { exports } = JSON.parse(await readFile('package.json', 'utf8'));
for (const entry of Object.values(exports)) {
  if (!entry.import?.types) continue;
  const target = entry.require.types
    .replace('./dist/', './')
    .replace(/\.d\.ts$/, '.js');
  await writeFile(entry.import.types, `export * from '${target}';\n`);
}
