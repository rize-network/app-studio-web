import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import dts from 'vite-plugin-dts';
import { resolve } from 'path';
import { existsSync } from 'fs';
import manifest from './package.json';

const entries = Object.fromEntries(
  Object.entries(manifest.exports).flatMap(([name, entry]) =>
    'require' in entry && 'types' in entry.require
      ? [
          [
            name === '.' ? 'web' : name.slice(2),
            resolve(
              __dirname,
              'src',
              entry.require.types
                .replace('./dist/types/', '')
                .replace(/\.d\.ts$/, '')
            ),
          ],
        ]
      : []
  )
);
const roots = ['.tsx', '.ts'];

for (const name in entries) {
  const base = entries[name];
  const extension = roots.find((ext) => existsSync(base + ext));
  if (!extension) throw new Error(`Missing library entry ${base}`);
  entries[name] += extension;
}

export default defineConfig(({ mode }) => {
  const umd = mode === 'umd';
  return {
    plugins: [
      {
        name: 'preserve-library-chunking',
        enforce: 'pre',
        async resolveId(source, importer, options) {
          const resolved = await this.resolve(source, importer, {
            ...options,
            skipSelf: true,
          });
          if (!resolved || resolved.external) return resolved;
          if (resolved.moduleSideEffects === false) {
            return { ...resolved, moduleSideEffects: true };
          }
          return resolved;
        },
      },
      react(),
      ...(!umd
        ? [
            dts({
              // Export React package imports, never paths into this checkout's @types directory.
              compilerOptions: {
                paths: { 'src/*': ['./src/*'] },
                types: ['node', 'vite/client'],
              },
              include: [
                'src/components',
                'src/design-system',
                'src/pages/designSystem.page.tsx',
                'src/types',
                'src/utils',
              ],
              exclude: ['**/examples/**', '**/*.test.*', '**/*.native.*'],
              copyDtsFiles: true,
              entryRoot: 'src',
              outDir: 'dist/types',
            }),
          ]
        : []),
    ],
    build: {
      copyPublicDir: false,
      emptyOutDir: !umd,
      lib: {
        entry: umd ? entries.web : entries,
        name: 'AppStudioWeb',
        fileName: (format, name) =>
          format === 'es'
            ? `${name}.esm.mjs`
            : format === 'cjs'
            ? `${name}.cjs.js`
            : 'web.umd.js',
      },
      rollupOptions: {
        external: [
          'react',
          'react-dom',
          'react/jsx-runtime',
          'app-studio',
          'formik',
          'zustand',
          'lucide-react',
        ],
        output: (umd ? ['umd'] : ['es', 'cjs']).map((format) => ({
          format: format as 'umd' | 'es' | 'cjs',
          name: 'AppStudioWeb',
          exports: 'named',
          chunkFileNames:
            format === 'es'
              ? 'chunks/[name]-[hash].mjs'
              : 'chunks/[name]-[hash].cjs',
          globals: {
            react: 'React',
            'react-dom': 'ReactDOM',
            'react/jsx-runtime': 'jsxRuntime',
            'app-studio': 'appStudio',
            formik: 'Formik',
            zustand: 'zustand',
            'lucide-react': 'lucideReact',
          },
        })),
      },
      sourcemap: true,
      minify: 'esbuild',
    },
    resolve: {
      alias: {
        src: resolve(__dirname, 'src'),
      },
    },
  };
});
