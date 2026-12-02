// prettier-ignore
async (page) => {
  const { origin } = new URL(page.url());
  const routes = ['settings-app-studio-engine', 'settings-tailwind-engine'];
  const layout = [];
  for (const width of [390, 1024]) {
    await page.setViewportSize({ width, height: 720 });
    for (const route of routes) {
      await page.goto(`${origin}/${route}/`);
      const appearance = page.getByRole('combobox', { name: 'Appearance' });
      const notifications = page.getByRole('switch', { name: 'Notifications' });
      const panel = page.getByRole('region', { name: 'Settings', exact: true });
      await appearance.focus();
      await page.keyboard.press('Tab');
      if (
        !(await notifications.evaluate(
          (element) => document.activeElement === element
        ))
      ) {
        throw new Error(`${route}: tab did not reach notifications`);
      }
      await page.keyboard.press('Space');
      const colors = [];
      for (const mode of ['light', 'dark']) {
        await appearance.selectOption(mode);
        await page.locator(`main.${mode}`).waitFor();
        if (route === 'settings-app-studio-engine') {
          await page
            .locator(`html[data-theme="${mode}"]`)
            .waitFor({ state: 'attached' });
        }
        if (!(await notifications.isChecked()))
          throw new Error(`${route}: theme reset the switch`);
        colors.push(
          await panel.evaluate((element) => {
            const style = getComputedStyle(element);
            return [
              style.backgroundColor,
              style.color,
              style.borderColor,
              style.gap,
              style.padding,
              style.borderRadius,
              style.borderWidth,
              element.getBoundingClientRect().width,
            ];
          })
        );
      }
      await page.addScriptTag({ url: `${origin}/axe.min.js` });
      const errors = await page.evaluate(async () =>
        (await window.axe.run()).violations.map(({ id }) => id)
      );
      if (errors.length) throw new Error(`${route}: ${errors.join(', ')}`);
      layout.push({ route, width, colors });
    }
  }
  for (let at = 0; at < layout.length; at += 2) {
    const [engine, tailwind] = layout.slice(at, at + 2);
    if (JSON.stringify(engine.colors) !== JSON.stringify(tailwind.colors)) {
      throw new Error(
        `Styling differs at ${engine.width}px: ${JSON.stringify([
          engine,
          tailwind,
        ])}`
      );
    }
  }
  return layout.map(({ route, width }) => ({
    route,
    width,
    themeAndKeyboard: true,
  }));
}
