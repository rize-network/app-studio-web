import React from 'react';
import { Element, ThemeProvider } from 'app-studio';
import { SettingsControls } from './settings-native-controls';

const theme = {
  canvas: 'color-benchmarkcanvas',
  text: 'color-benchmarkink',
  border: 'color-benchmarkborder',
};
const light = {
  main: {
    benchmarkcanvas: '#fff',
    benchmarkink: '#171717',
    benchmarkborder: '#767676',
  },
};
const dark = {
  main: {
    benchmarkcanvas: '#262626',
    benchmarkink: '#fafafa',
    benchmarkborder: '#a3a3a3',
  },
};

export function Screen({ mode, ...settings }) {
  return (
    <ThemeProvider
      mode={mode}
      theme={theme}
      light={light}
      dark={dark}
      transparentWrapper
    >
      <Element
        as="section"
        aria-labelledby="settings-title"
        display="flex"
        flexDirection="column"
        gap={12}
        padding={16}
        borderRadius={12}
        borderWidth={1}
        borderStyle="solid"
        borderColor="theme-border"
        backgroundColor="theme-canvas"
        color="theme-text"
        style={{ colorScheme: mode }}
      >
        <Element as="h2" id="settings-title" margin={0} fontSize={20}>
          Settings
        </Element>
        <SettingsControls {...settings} />
      </Element>
    </ThemeProvider>
  );
}
