import React from 'react';
import { SignIn } from '@app-studio/components/sign-in';
import { DesignSystemProvider } from '@app-studio/components/theme';

export function Screen({ mode, onSubmit }) {
  return (
    <DesignSystemProvider mode={mode}>
      <SignIn onSubmit={onSubmit} />
    </DesignSystemProvider>
  );
}
