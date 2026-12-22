import React from 'react';
import { MarketingLayout } from 'src/pages/marketing/MarketingLayout';
import { Gallery } from './showcase/Gallery';
import { showcaseEntries } from './showcase/catalog';
import './showcase/showcase.css';

const nativeCount = showcaseEntries.filter((entry) => entry.native).length;

export default function ComponentsPage() {
  return (
    <MarketingLayout current="components">
      <div className="s-page">
        <header className="m-container s-page-head">
          <h1>Every component, live.</h1>
          <p>
            Nothing here is a screenshot. Try a component, change the accent,
            switch to dark, then open its page for props and examples.{' '}
            {nativeCount} of the {showcaseEntries.length} also run on React
            Native.
          </p>
        </header>
        <div className="m-container">
          <Gallery />
        </div>
      </div>
    </MarketingLayout>
  );
}
