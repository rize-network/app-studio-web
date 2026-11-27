import { execFileSync } from 'node:child_process';
import { copyFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';

const reports = [
  'BENCHMARKS.md',
  'RELEASE.md',
  'comparison/README.md',
  'native-pilot/README.md',
  'native-pilot/android-animation-memory-results.json',
  'native-pilot/iphone-memory-results.json',
];
const webFixtures = [
  'app-studio.tsx',
  'build.mjs',
  'cn.ts',
  'compiler-ssr.tsx',
  'gallery.tsx',
  'index.html',
  'main.tsx',
  'measure.js',
  'mounts.tsx',
  'package.json',
  'settings-app-studio.tsx',
  'settings-tailwind.tsx',
  'settings-tamagui.tsx',
  'styles.tsx',
  'tailwind.css',
  'tailwind.tsx',
  'tamagui.tsx',
  'useSignIn.ts',
  'verify-accessibility.js',
  'verify-layout.js',
  'verify-settings.js',
  'verify.js',
];
const nativeFixtures = [
  'App.components.tsx',
  'App.tamagui.tsx',
  'App.tsx',
  'Pilot.tsx',
  'app.json',
  'benchmark-android.py',
  'ios-tests/Tests/PilotUITests.swift',
  'ios-tests/project.yml',
  'package.json',
  'verify-android.py',
  'with-scene-lifecycle.cjs',
];

export function writeBenchmarkArtifacts(root, output) {
  const benchmarks = join(output, 'benchmarks');
  for (const file of reports) {
    const destination = join(benchmarks, file);
    mkdirSync(dirname(destination), { recursive: true });
    copyFileSync(join(root, 'registry', file), destination);
  }

  const fixtures = [
    ...reports,
    ...webFixtures.map((file) => `comparison/${file}`),
    ...nativeFixtures.map((file) => `native-pilot/${file}`),
  ];
  execFileSync(
    'tar',
    [
      '-czf',
      join(benchmarks, 'fixtures.tar.gz'),
      '-C',
      root,
      'LICENSE',
      ...fixtures.map((file) => `registry/${file}`),
    ],
    { env: { ...process.env, COPYFILE_DISABLE: '1' } }
  );
}
