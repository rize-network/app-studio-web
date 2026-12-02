import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const [baseline, candidate] = process.argv.slice(2);
assert(
  baseline && candidate,
  'Pass the baseline and candidate compiler files.'
);

const compilers = await Promise.all(
  [baseline, candidate].map(async (file) => {
    const compiler = await import(pathToFileURL(resolve(file)));
    return compiler.extractStaticStyles;
  })
);
const installed = await readdir('components', { recursive: true });
const files = [
  ...installed
    .filter(
      (path) => /\.[jt]sx$/.test(path) && !/\.(native|ios|android)\./.test(path)
    )
    .map((path) => resolve('components', path)),
  ...['app-studio.tsx', 'settings-app-studio.tsx', 'compiler-ssr.tsx'].map(
    (path) => resolve(path)
  ),
].sort();
const modules = await Promise.all(
  files.map(async (file) => ({ file, code: await readFile(file, 'utf8') }))
);

let extracted = 0;
for (const { file, code } of modules) {
  const previous = compilers[0](code, file);
  assert.deepEqual(compilers[1](code, file), previous, file);
  if (previous) extracted++;
}
assert(extracted > 0, 'The benchmark must exercise successful extraction.');

const warmup = 12;
const rounds = 60;
const timings = { baseline: [], candidate: [] };
const labels = Object.keys(timings);
for (let round = 0; round < warmup + rounds; round++) {
  for (const index of round % 2 ? [1, 0] : [0, 1]) {
    const compile = compilers[index];
    const start = performance.now();
    for (const { file, code } of modules) compile(code, file);
    if (round >= warmup) timings[labels[index]].push(performance.now() - start);
  }
}

const mediansMs = Object.fromEntries(
  Object.entries(timings).map(([name, samples]) => {
    const sorted = [...samples].sort((a, b) => a - b);
    return [name, (sorted[rounds / 2 - 1] + sorted[rounds / 2]) / 2];
  })
);
console.log(
  JSON.stringify(
    {
      node: process.version,
      moduleCount: modules.length,
      extractedModules: extracted,
      identicalOutput: true,
      warmup,
      rounds,
      mediansMs,
      samplesMs: timings,
    },
    null,
    2
  )
);
