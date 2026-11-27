async (page) => {
  const url = new URL(page.url());
  const origin = url.origin;
  const variants = /\/(?:settings-)?source-(?:off|on)\//.test(url.pathname)
    ? ['source-off', 'source-on']
    : ['app-studio', 'tailwind', 'tamagui'];
  const results = [];

  async function measure(event, dark, checked, action) {
    await page.evaluate(
      ({ event, dark, checked }) => {
        const main = document.querySelector('main');
        const notifications = document.querySelector('[role="switch"]');
        const previous = getComputedStyle(main).backgroundColor;

        window.settingsMeasurement = new Promise((resolve, reject) => {
          const timeout = setTimeout(
            () => reject(new Error('Settings did not update')),
            2500
          );
          window.addEventListener(
            event,
            () => {
              const start = performance.now();
              function afterFrame() {
                const updated =
                  dark === null
                    ? notifications.getAttribute('aria-checked') ===
                      String(checked)
                    : main.classList.contains('dark') === dark &&
                      getComputedStyle(main).backgroundColor !== previous;
                if (updated) {
                  clearTimeout(timeout);
                  resolve(performance.now() - start);
                  return;
                }
                if (performance.now() - start < 2500)
                  requestAnimationFrame(afterFrame);
              }
              requestAnimationFrame(afterFrame);
            },
            { capture: true, once: true }
          );
        });
      },
      { event, dark, checked }
    );
    await action();
    return page.evaluate(() => window.settingsMeasurement);
  }

  const median = (values) => {
    const sorted = [...values].sort((a, b) => a - b);
    return Math.round(sorted[Math.floor(sorted.length / 2)] * 10) / 10;
  };

  for (const name of variants) {
    await page.goto(origin + '/settings-' + name + '/');
    const notifications = page.getByRole('switch', { name: 'Notifications' });
    await notifications.focus();
    await notifications.press('Space');
    if ((await notifications.getAttribute('aria-checked')) !== 'true') {
      throw new Error(name + ': notification toggle did not update');
    }
    const appearance = page.getByRole('combobox', { name: 'Appearance' });
    const before = await page
      .locator('main')
      .evaluate((node) => getComputedStyle(node).backgroundColor);
    await appearance.press('Enter');
    const dark = page.getByRole('option', { name: 'Dark' });
    await dark.waitFor();
    await dark.click();
    await page.locator('main.dark').waitFor();
    const after = await page
      .locator('main')
      .evaluate((node) => getComputedStyle(node).backgroundColor);
    if (before === after)
      throw new Error(name + ': appearance selection did not update');
    if ((await notifications.getAttribute('aria-checked')) !== 'true') {
      throw new Error(name + ': selecting a theme reset notifications');
    }
    const toggle = [];
    const theme = [];
    for (let trial = 0; trial < 8; trial++) {
      const enabled = trial % 2 === 1;
      await notifications.focus();
      toggle.push(
        await measure('keydown', null, enabled, () =>
          notifications.press('Space')
        )
      );

      await appearance.press('Enter');
      const option = page.getByRole('option', {
        name: enabled ? 'Dark' : 'Light',
        exact: true,
      });
      await option.waitFor();
      theme.push(
        await measure('pointerdown', enabled, null, () => option.click())
      );
      if (
        (await notifications.getAttribute('aria-checked')) !== String(enabled)
      ) {
        throw new Error(name + ': appearance changed the notification setting');
      }
    }
    results.push({
      name,
      keyboardToggle: true,
      appearanceSelection: true,
      statePreserved: true,
      toggleMs: median(toggle.slice(1)),
      themeMs: median(theme.slice(1)),
    });
  }
  return results;
}
