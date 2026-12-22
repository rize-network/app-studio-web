import type React from 'react';
import type { ShowcaseCategory } from '../catalog';

type DemoModule = { demos: Record<string, React.ComponentType> };

/** One chunk per category, loaded when the first of its cards comes near. */
export const demoModules: Record<ShowcaseCategory, () => Promise<DemoModule>> =
  {
    Actions: () => import('./actions'),
    Forms: () => import('./forms'),
    Overlays: () => import('./overlays'),
    Navigation: () => import('./navigation'),
    Layout: () => import('./layout'),
    'Data display': () => import('./data'),
    Feedback: () => import('./feedback'),
    'AI & chat': () => import('./ai'),
    Motion: () => import('./motion'),
  };
