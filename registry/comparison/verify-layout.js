async (page) => {
  const browser = page.context().browser();
  const origin = new URL(page.url()).origin;
  const results = [];

  async function layout(tab, theme) {
    // The engine commits its palette after the application updates its mode.
    await tab.locator(`html[data-theme="${theme}"]`).waitFor({ state: 'attached' });
    return tab.locator('main').evaluate(async (root, expectedTheme) => {
      if (!root.classList.contains(expectedTheme))
        throw new Error('Theme did not update');
      // A color transition may still be active after the new class is applied.
      await Promise.allSettled(
        root
          .getAnimations({ subtree: true })
          .map((animation) => animation.finished)
      );
      const properties = [
        'display',
        'flexDirection',
        'alignItems',
        'justifyContent',
        'gap',
        'padding',
        'margin',
        'minWidth',
        'maxWidth',
        'minHeight',
        'maxHeight',
        'borderRadius',
        'opacity',
        'color',
        'backgroundColor',
      ];
      return [root, ...root.querySelectorAll('*')]
        .filter((node) => node instanceof HTMLElement)
        .map((node) => {
          const computed = getComputedStyle(node);
          const { x, y, width, height } = node.getBoundingClientRect();
          return [
            node.tagName,
            x,
            y,
            width,
            height,
            ...properties.map((name) => computed[name]),
          ];
        });
    }, theme);
  }

  for (const width of [390, 1024]) {
    const context = await browser.newContext({
      viewport: { width, height: 800 },
      reducedMotion: 'reduce',
    });
    try {
      const tab = await context.newPage();
      for (const settings of [false, true]) {
        const snapshots = [];
        for (const compiler of ['off', 'on']) {
          await tab.goto(
            origin +
              '/' +
              (settings ? 'settings-' : '') +
              'source-' +
              compiler +
              '/'
          );
          await tab.getByRole('heading', { level: 1 }).waitFor();
          const light = await layout(tab, 'light');
          if (settings) {
            await tab
              .getByRole('combobox', { name: 'Appearance' })
              .press('Enter');
            await tab
              .getByRole('option', { name: 'Dark', exact: true })
              .click();
          } else {
            await tab.getByRole('checkbox', { name: 'Dark theme' }).check();
          }
          await tab.locator('main.dark').waitFor();
          snapshots.push({ light, dark: await layout(tab, 'dark') });
        }
        for (const theme of ['light', 'dark']) {
          const [expected, actual] = snapshots.map((render) => render[theme]);
          const position = expected.findIndex(
            (node, index) =>
              JSON.stringify(node) !== JSON.stringify(actual[index])
          );
          if (position !== -1 || expected.length !== actual.length) {
            throw new Error(
              `Compiled layout differs for ${
                settings ? 'settings' : 'sign-in'
              } at ${width}px in ${theme}. Expected ${JSON.stringify(
                expected[position]
              )}, got ${JSON.stringify(actual[position])}.`
            );
          }
        }
        results.push({
          screen: settings ? 'settings' : 'sign-in',
          width,
          themes: ['light', 'dark'],
          layout: 'identical',
        });
      }
    } finally {
      await context.close();
    }
  }
  return results;
}
