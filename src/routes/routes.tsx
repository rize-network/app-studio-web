import React, { lazy } from 'react';
import { Navigate } from 'react-router-dom';
import AppLayout from 'src/layouts/AppLayout';
import { componentList } from 'src/configs/componentList';

// The landing page is eager for server prerendering and hydration.
import LandingPage from 'src/pages/landing.page';

// Lazy-load heavy page components to reduce initial bundle size
const ComponentsPage = lazy(() => import('src/pages/components.page'));
const AppStudioPage = lazy(() => import('src/pages/appStudio.page'));
const CompareShadcnPage = lazy(() =>
  import('src/pages/compare/ComparePage').then((module) => ({
    default: module.CompareShadcnPage,
  }))
);
const CompareTailwindPage = lazy(() =>
  import('src/pages/compare/ComparePage').then((module) => ({
    default: module.CompareTailwindPage,
  }))
);
const NotFoundPage = lazy(() => import('src/pages/notFound.page'));
const DocsPage = lazy(() => import('src/pages/docs/docs.page'));
const RegistryDirectory = lazy(
  () => import('src/pages/docs/RegistryDirectory')
);
const ComponentCatalog = lazy(() => import('src/pages/docs/ComponentCatalog'));
const GalleryComparePage = lazy(() => import('src/pages/galleryCompare.page'));
const GalleryLivePage = lazy(() => import('src/pages/galleryLive.page'));
const ThemeTestPage = lazy(() => import('src/pages/themeTest.page'));
const DesignSystemPage = lazy(() => import('src/pages/designSystem.page'));

export const ComponentRouter = [
  // Marketing pages have their own layout, outside the documentation shell.
  { path: '/', element: <LandingPage /> },
  { path: '/components', element: <ComponentsPage /> },
  { path: '/app-studio', element: <AppStudioPage /> },
  { path: '/compare', element: <Navigate to="/compare/shadcn-ui" replace /> },
  { path: '/compare/shadcn-ui', element: <CompareShadcnPage /> },
  { path: '/compare/tailwind-css', element: <CompareTailwindPage /> },
  { path: '/home', element: <Navigate to="/" replace /> },
  {
    path: '/gallery-live',
    element: <GalleryLivePage />,
  },
  {
    element: <AppLayout />,
    children: [
      { path: '/gallery-compare', element: <GalleryComparePage /> },
      { path: '/design-system', element: <DesignSystemPage /> },
      { path: '/docs/components', element: <ComponentCatalog /> },
      { path: '/docs/registry', element: <RegistryDirectory /> },
      { path: '/docs/:componentName?', element: <DocsPage /> },
      { path: '/docs', element: <DocsPage /> },
      { path: '/theme-test', element: <ThemeTestPage /> },
      ...componentList.filter((item) => item.name !== 'Home'), // Home is handled separately
    ],
  },
  { path: '*', element: <NotFoundPage /> },
];
