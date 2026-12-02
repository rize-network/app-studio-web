// prettier-ignore
async (page) => {
  const url = new URL(page.url());
  const origin = url.origin;
  const browser = page.context().browser();
  const paths = /\/(?:settings-)?source-(?:off|on)\//.test(url.pathname)
    ? ['source-off', 'source-on', 'settings-source-off', 'settings-source-on']
    : [
        'app-studio',
        'tailwind',
        'tamagui',
        'settings-app-studio',
        'settings-tailwind',
        'settings-tamagui',
        'settings-app-studio-engine',
        'settings-tailwind-engine',
        'styles-off',
        'styles-on',
      ];
  const runs = Object.fromEntries(paths.map((path) => [path, []]));
  for (let index = 0; index < 7; index++) {
    const rotation = index % paths.length;
    for (const path of [
      ...paths.slice(rotation),
      ...paths.slice(0, rotation),
    ]) {
      const context = await browser.newContext();
      try {
        const tab = await context.newPage();
        await tab.goto(origin + '/' + path + '/');
        await tab.getByRole('heading', { level: 1 }).waitFor();
        await tab.waitForFunction(
          () =>
            performance.getEntriesByName('first-contentful-paint').length > 0
        );
        const metrics = await tab.evaluate(() => {
          const resources = performance.getEntriesByType('resource');
          const bytes = (pattern) =>
            resources
              .filter((item) => pattern.test(new URL(item.name).pathname))
              .reduce((sum, item) => sum + item.encodedBodySize, 0);
          return {
            fcpMs: performance.getEntriesByName('first-contentful-paint')[0]
              .startTime,
            jsBytes: bytes(/\.js$/),
            cssBytes: bytes(/\.css$/),
            runtimeRules: [...document.styleSheets]
              .filter((sheet) => sheet.ownerNode?.nodeName === 'STYLE')
              .reduce((total, sheet) => total + sheet.cssRules.length, 0),
          };
        });
        const devtools = await context.newCDPSession(tab);
        await devtools.send('HeapProfiler.collectGarbage');
        metrics.heapKiB = Math.round(
          (await devtools.send('Runtime.getHeapUsage')).usedSize / 1024
        );
        runs[path].push(metrics);
      } finally {
        await context.close();
      }
    }
  }
  const median = (values) => values.sort((a, b) => a - b)[3];
  return Object.fromEntries(
    paths.map((path) => [
      path,
      Object.fromEntries(
        Object.keys(runs[path][0]).map((key) => [
          key,
          median(runs[path].map((run) => run[key])),
        ])
      ),
    ])
  );
}
