import React, { useEffect, useRef, useState } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { ArrowLeft, ChevronRight, Layers, Menu, Search, X } from 'lucide-react';
import { Button } from 'src/components/Button/Button';
import { TextField } from 'src/components/Form/TextField/TextField';
import { SiteHeader } from 'src/pages/marketing/MarketingLayout';
import { documentationBreadcrumbs, getPageMetadata } from 'src/seo';
import {
  componentCategories,
  componentReference,
  documentationComponents,
  findGuide,
  guidePages,
} from './docs.config';
import './docs.css';

export default function DocumentationLayout() {
  // Hosts may add a slash at the end: it is the same page.
  const pathname = useLocation().pathname.replace(/(.)\/$/, '$1');
  const [query, setQuery] = useState('');
  const [menuOpen, setMenuOpen] = useState(false);
  const mainRef = useRef<HTMLElement | null>(null);
  const guide = pathname.startsWith('/docs')
    ? findGuide(pathname.split('/')[2])
    : undefined;
  const samePath = (path?: string) =>
    path?.toLowerCase() === pathname.toLowerCase();
  const reference = componentReference(pathname.split('/')[2] ?? '');
  const component = documentationComponents.find(
    (item) =>
      samePath(item.path) ||
      samePath(item.examplePath) ||
      (pathname.startsWith('/docs/') && !guide && item.path === reference)
  );
  const examples = samePath(component?.examplePath);
  const componentMode = Boolean(component || pathname === '/docs/components');
  const matches = (title: string) =>
    title.toLowerCase().includes(query.trim().toLowerCase());
  const guides = guidePages.filter((item) => matches(item.title));
  const components = documentationComponents.filter((item) =>
    matches(item.name)
  );

  useEffect(() => {
    setMenuOpen(false);
    setQuery('');
    if (!window.location.hash) window.scrollTo(0, 0);
    mainRef.current?.focus({ preventScroll: true });
    // The list is longer than the screen: bring the current page into view.
    const sidebar = document.getElementById('docs-sidebar');
    const current = sidebar?.querySelector<HTMLElement>(
      '[aria-current="page"]'
    );
    if (sidebar && current)
      sidebar.scrollTop = current.offsetTop - sidebar.clientHeight / 3;
  }, [pathname]);
  useEffect(() => {
    if (!menuOpen) return;
    document.getElementById('docs-sidebar')?.focus({ preventScroll: true });
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setMenuOpen(false);
        document.getElementById('docs-navigation-toggle')?.focus();
      }
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (
        !document.getElementById('docs-sidebar')?.contains(target) &&
        !document.getElementById('docs-navigation-toggle')?.contains(target)
      )
        setMenuOpen(false);
    };
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [menuOpen]);

  return (
    <div className="marketing docs-site">
      <a className="m-skip" href="#main">
        Skip to content
      </a>
      <SiteHeader current="docs" />
      <div className="docs-mobile-tools">
        <Button
          id="docs-navigation-toggle"
          variant="ghost"
          size="sm"
          ariaLabel={
            menuOpen
              ? 'Close documentation navigation'
              : 'Open documentation navigation'
          }
          aria-expanded={menuOpen}
          aria-controls="docs-sidebar"
          onClick={() => setMenuOpen(!menuOpen)}
        >
          {menuOpen ? <X size={18} /> : <Menu size={18} />} Menu
        </Button>
        <Link to="/docs/components">
          <Layers size={16} /> Components
        </Link>
      </div>
      <div className="docs-layout">
        <aside
          id="docs-sidebar"
          className={`docs-sidebar ${menuOpen ? 'is-open' : ''}`}
          aria-label="Documentation navigation"
          tabIndex={-1}
        >
          <div className="docs-search">
            <TextField
              aria-label="Search documentation"
              placeholder="Search the docs"
              size="sm"
              value={query}
              onChange={setQuery}
              isClearable
              left={<Search size={16} />}
            />
          </div>
          <div className="docs-nav-switch" aria-label="Documentation sections">
            <Link to="/docs" aria-current={!componentMode ? 'true' : undefined}>
              Guides
            </Link>
            <Link
              to="/docs/components"
              aria-current={componentMode ? 'true' : undefined}
            >
              Components
            </Link>
          </div>
          <nav
            aria-label="Guides and components"
            onClick={(event) => {
              if ((event.target as HTMLElement).closest('a'))
                setMenuOpen(false);
            }}
          >
            {(!componentMode || query.trim()) &&
              ['Getting started', 'Foundations', 'Guides'].map((section) => {
                const items = guides.filter((item) => item.section === section);
                return (
                  items.length > 0 && (
                    <div className="docs-nav-group" key={section}>
                      <h2>{section}</h2>
                      {items.map((item) => (
                        <Link
                          key={item.slug}
                          to={
                            item.slug === 'overview'
                              ? '/docs'
                              : `/docs/${item.slug}`
                          }
                          aria-current={
                            guide?.slug === item.slug ? 'page' : undefined
                          }
                        >
                          {item.title}
                        </Link>
                      ))}
                    </div>
                  )
                );
              })}
            {(componentMode || query.trim()) && (
              <>
                {!query.trim() && (
                  <div className="docs-nav-group">
                    <Link
                      to="/docs/components"
                      aria-current={
                        pathname === '/docs/components' ? 'page' : undefined
                      }
                    >
                      All components
                    </Link>
                  </div>
                )}
                {componentCategories.map((category) => {
                  const items = components.filter(
                    (item) => item.category === category
                  );
                  return (
                    items.length > 0 && (
                      <div className="docs-nav-group" key={category}>
                        <h2>{category}</h2>
                        {items.map((item) => (
                          <Link
                            key={item.name}
                            to={item.path}
                            aria-current={
                              component?.path === item.path ? 'page' : undefined
                            }
                          >
                            {item.name}
                          </Link>
                        ))}
                      </div>
                    )
                  );
                })}
              </>
            )}
            {query.trim() && guides.length === 0 && components.length === 0 && (
              <p className="docs-no-results" role="status">
                No results for “{query}”. Try a guide or component name.
              </p>
            )}
          </nav>
        </aside>
        <main id="main" className="docs-main" ref={mainRef} tabIndex={-1}>
          <nav className="docs-breadcrumb" aria-label="Breadcrumb">
            {documentationBreadcrumbs(getPageMetadata(pathname).path).map(
              (item, index, items) => (
                <React.Fragment key={item.path}>
                  {index > 0 && <ChevronRight size={14} aria-hidden="true" />}
                  {index === items.length - 1 ? (
                    <span aria-current="page">{item.name}</span>
                  ) : (
                    <Link to={item.path}>{item.name}</Link>
                  )}
                </React.Fragment>
              )
            )}
          </nav>
          {component && examples && (
            <header className="docs-page-heading">
              <h1>{component.name} examples</h1>
              <p>
                <Link to={component.path}>
                  <ArrowLeft size={16} /> {component.name} props and playground
                </Link>
              </p>
            </header>
          )}
          {/* Desktop-sized examples scroll in their own box on a phone. */}
          <div className={examples ? 'docs-examples-page' : undefined}>
            <Outlet />
          </div>
          <footer className="docs-footer">
            <Link to="/docs/components">All components</Link>
            <Link to="/docs/ai-assistants">Use with a coding assistant</Link>
            <Link to="/docs/troubleshooting">Troubleshooting</Link>
            <a href="https://github.com/rize-network/app-studio-components">
              GitHub
            </a>
          </footer>
        </main>
      </div>
    </div>
  );
}
