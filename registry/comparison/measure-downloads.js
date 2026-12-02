// prettier-ignore
async (page) => {
  const { origin } = new URL(page.url());
  const routes = [
    'settings-app-studio-engine', 'settings-tailwind-engine',
    'settings-app-studio', 'settings-tailwind', 'app-studio', 'tailwind',
  ];
  const downloads = {};
  for (const route of routes) {
    const context = await page.context().browser().newContext();
    try {
      const tab = await context.newPage();
      const headers = new Map();
      tab.on('response', (response) => headers.set(response.url(), response.headers()));
      await tab.goto(`${origin}/${route}/`);
      await tab.getByRole('heading', { level: 1 }).waitFor();
      const snapshot = await tab.evaluate(async () => {
        await new Promise(requestAnimationFrame);
        const files = [
          ...performance.getEntriesByType('navigation').map((entry) => [entry, 'html']),
          ...performance.getEntriesByType('resource').map((entry) => [
            entry, /\.m?js$/.test(new URL(entry.name).pathname) ? 'js'
              : /\.css$/.test(new URL(entry.name).pathname) ? 'css' : 'other',
          ]).filter(([entry]) => /^https?:/.test(entry.name)),
        ];
        const rules = [...document.styleSheets]
          .filter((sheet) => sheet.ownerNode?.nodeName === 'STYLE')
          .flatMap((sheet) => [...sheet.cssRules].map((rule) => rule.cssText));
        return {
          files: files.map(([entry, type]) => ({
            url: entry.name, type, gzipBytes: entry.encodedBodySize,
            decodedBytes: entry.decodedBodySize, transferredBytes: entry.transferSize,
          })),
          runtimeStyleRules: rules.length,
          runtimeStyleBytes: new TextEncoder().encode(rules.join('\n')).length,
        };
      });
      for (const file of snapshot.files) {
        const response = headers.get(file.url);
        if (file.transferredBytes <= 0 || response?.['cache-control'] !== 'no-store') {
          throw new Error(`${route}: expected an uncached response for ${file.url}`);
        }
        if (response['content-encoding'] !== 'gzip' || Number(response['content-length']) !== file.gzipBytes) {
          throw new Error(`${route}: browser and server disagree on the gzip body for ${file.url}`);
        }
        file.path = new URL(file.url).pathname;
        delete file.url;
      }
      downloads[route] = snapshot;
    } finally {
      await context.close();
    }
  }
  return { browser: 'Chrome', encoding: 'gzip', downloads };
}
