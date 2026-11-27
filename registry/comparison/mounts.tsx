import React from 'react';
import { createRoot } from 'react-dom/client';
import { Element } from 'app-studio';

const observation = { hostRenders: 0 };
Object.assign(window, { observation });

const Host = React.forwardRef<HTMLDivElement, React.ComponentProps<'div'>>(
  (props, ref) => {
    observation.hostRenders++;
    return <div {...props} ref={ref} />;
  }
);

createRoot(document.getElementById('root')!).render(
  <main>
    {Array.from({ length: 100 }, (_, key) => (
      <Element as={Host} key={key} display="flex" gap={8} padding={16}>
        Item {key + 1}
      </Element>
    ))}
  </main>
);
