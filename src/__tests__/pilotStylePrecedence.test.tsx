import React from 'react';
import type { ViewProps } from 'app-studio';
import { cleanup, render, screen } from '@testing-library/react';
import defaultConfig from 'src/design-system/configs/default.json';
import { DesignSystemProvider as LegacyProvider } from 'src/design-system';
import {
  DesignSystemProvider,
  mergeDesignSystemViews,
  type DesignSystemConfig,
} from 'src/design-system/theme';
import { Alert } from 'src/components/pilot/alert';
import { Button } from 'src/components/pilot/button';
import { Card } from 'src/components/pilot/card';
import { Select } from 'src/components/pilot/select';
import { Tabs } from 'src/components/pilot/tabs';
import { TextField } from 'src/components/pilot/text-field';

const customBackground = 'rgb(21, 42, 63)';
const themeBackground = { style: { backgroundColor: customBackground } };
const config: DesignSystemConfig = {
  ...(defaultConfig as DesignSystemConfig),
  components: {
    button: { views: { container: { ...themeBackground, borderRadius: 19 } } },
    alert: { views: { container: { ...themeBackground, borderRadius: 18 } } },
    card: {
      views: {
        container: {
          ...themeBackground,
          style: { ...themeBackground.style, boxShadow: 'none' },
          borderWidth: 5,
        },
      },
    },
    input: { views: { container: { ...themeBackground, borderWidth: 7 } } },
    select: { views: { container: { ...themeBackground, borderWidth: 7 } } },
    tabs: { views: { activeTab: themeBackground } },
  },
};

afterEach(cleanup);

test('slot layers retain unrelated styles and give the instance the most specific value', () => {
  const merged = mergeDesignSystemViews<{ container: ViewProps }>(
    {
      container: {
        style: { backgroundColor: 'red', width: 96 },
        borderWidth: 1,
      },
    },
    { container: { backgroundColor: 'transparent' } },
    { container: { style: { borderWidth: 0 } } }
  );
  expect(merged.container).toMatchObject({
    backgroundColor: 'transparent',
    style: { width: 96, borderWidth: 0 },
  });
  expect(merged.container.style).not.toHaveProperty('backgroundColor');

  const native = mergeDesignSystemViews<{
    container: { backgroundColor?: string; style?: unknown };
  }>(
    {
      container: {
        style: [false, { backgroundColor: 'red' }, [{ width: 96 }]],
      },
    },
    { container: { backgroundColor: 'transparent' } }
  );
  expect(native.container).toEqual({
    backgroundColor: 'transparent',
    style: { width: 96 },
  });
});

test('the selected Button variant wins inside nested themes and the root provider retains the previous order', () => {
  const nestedConfig = {
    ...config,
    components: {
      button: {
        views: { container: { ...themeBackground, borderRadius: 27 } },
      },
    },
  };
  render(
    <>
      <DesignSystemProvider config={config} mode="light">
        <Button variant="outline">Outer</Button>
        <DesignSystemProvider config={nestedConfig} mode="dark">
          <Button
            variant="outline"
            views={{ container: { backgroundColor: 'rgb(50, 70, 90)' } }}
          >
            Nested
          </Button>
        </DesignSystemProvider>
      </DesignSystemProvider>
      <LegacyProvider config={config}>
        <Button variant="outline">Legacy</Button>
      </LegacyProvider>
    </>
  );
  expect(screen.getByRole('button', { name: 'Outer' })).toHaveStyle({
    backgroundColor: 'rgba(0, 0, 0, 0)',
    borderRadius: '19px',
  });
  expect(screen.getByRole('button', { name: 'Nested' })).toHaveStyle({
    backgroundColor: 'rgb(50, 70, 90)',
    borderRadius: '27px',
  });
  expect(screen.getByRole('button', { name: 'Legacy' })).toHaveStyle({
    backgroundColor: customBackground,
  });
});

test('Card, Alert and the two field shells keep their variant and per-instance choices', () => {
  render(
    <DesignSystemProvider config={config}>
      <Card id="test-card" variant="elevated">
        <Card.Content views={{ padding: 24 }}>Details</Card.Content>
      </Card>
      <Alert
        variant="error"
        title="Message"
        views={{ container: { backgroundColor: 'rgb(50, 70, 90)' } }}
      />
      <TextField
        label="Email"
        variant="none"
        views={{ container: { className: 'pilot-field-shell' } }}
      />
      <Select
        label="Region"
        variant="none"
        options={[{ label: 'Paris', value: 'paris' }]}
        views={{ container: { className: 'pilot-field-shell' } }}
      />
    </DesignSystemProvider>
  );
  const card = document.getElementById('test-card');
  expect(card).toHaveStyle({
    backgroundColor: customBackground,
    borderWidth: '0px',
  });
  expect(getComputedStyle(card!).boxShadow).toContain('rgba(0, 0, 0');
  expect(screen.getByText('Details')).toHaveStyle({ padding: '24px' });
  expect(screen.getByRole('alert')).toHaveStyle({
    backgroundColor: 'rgb(50, 70, 90)',
    borderRadius: '18px',
  });
  const shells = document.querySelectorAll('.pilot-field-shell');
  expect(shells).toHaveLength(2);
  for (const shell of shells) {
    expect(shell).toHaveStyle({
      backgroundColor: 'rgba(0, 0, 0, 0)',
      borderWidth: '0px',
    });
  }
});

test('instance styles override the selected state for data and compound Tabs', () => {
  const active = { backgroundColor: 'rgb(50, 70, 90)' };
  render(
    <DesignSystemProvider config={config}>
      <Tabs
        variant="segmented"
        tabs={[{ value: 'items', label: 'Items', content: 'Items view' }]}
        views={{ tab: active }}
      />
      <Tabs variant="segmented" defaultValue="profile" views={{ tab: active }}>
        <Tabs.List>
          <Tabs.Trigger value="profile">Profile</Tabs.Trigger>
        </Tabs.List>
        <Tabs.Content value="profile">Profile view</Tabs.Content>
      </Tabs>
    </DesignSystemProvider>
  );
  for (const name of ['Items', 'Profile']) {
    expect(screen.getByRole('tab', { name, selected: true })).toHaveStyle(
      active
    );
  }
});
