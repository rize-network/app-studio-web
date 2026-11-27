import React from 'react';
import { createRoot } from 'react-dom/client';
import { Element } from 'app-studio';

createRoot(document.getElementById('root')!).render(
  <main>
    <h1>Static layouts</h1>
    {Array.from({ length: 100 }, (_, key) => (
      <Element
        key={key}
        as="section"
        padding={16}
        gap={8}
        display="flex"
        alignItems="center"
      >
        Item {key + 1}
      </Element>
    ))}
  </main>
);
