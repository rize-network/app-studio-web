import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowLeft, ArrowRight, ArrowUpRight, List } from 'lucide-react';
import * as runtime from 'react/jsx-runtime';
import { evaluate } from '@mdx-js/mdx';
import { MDXProvider } from '@mdx-js/react';
import { loadGuide } from 'src/docsLoader';
import { documentationMdxComponents } from './components/DocumentationCode';
import {
  componentReference,
  componentSequence,
  findGuide,
  guidePages,
  normalizeDocName,
} from './docs.config';
import ComponentReference, {
  loadComponentDefinition,
} from './ComponentReference';
import './docs.css';

type Heading = { id: string; title: string; level: number };
const contentCache = new Map<string, React.ComponentType>();

export async function prepareDocumentation(componentName = 'overview') {
  const guide = findGuide(componentName);
  const key = normalizeDocName(guide?.slug || componentName);
  const cached = contentCache.get(key);
  if (cached) return cached;
  const definition = !guide && (await loadComponentDefinition(componentName));
  let Content: React.ComponentType;
  if (definition) {
    Content = () => <ComponentReference definition={definition} />;
  } else {
    const source = await loadGuide(componentName);
    if (source === undefined)
      throw new Error('This guide or component reference could not be found.');
    const evaluated = await evaluate(source, {
      ...runtime,
      development: false,
      useMDXComponents: () => documentationMdxComponents,
    });
    Content = evaluated.default as React.ComponentType;
  }
  contentCache.set(key, Content);
  return Content;
}

const DocsPage = () => {
  const { componentName } = useParams<{ componentName: string }>();
  const location = useLocation();
  const guide = findGuide(componentName);
  const cached = contentCache.get(
    normalizeDocName(guide?.slug || componentName || 'overview')
  );
  const [Content, setContent] = useState<React.ComponentType | null>(
    () => cached || null
  );
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(!cached);
  const [toc, setToc] = useState<Heading[]>([]);
  const article = useRef<HTMLElement | null>(null);
  const title = guide?.title || componentName || 'Documentation';
  const reference = guide ? undefined : componentReference(componentName ?? '');
  // Guides follow each other, and so do components, in the sidebar's order.
  const sequence = guide
    ? guidePages.map((item) => ({
        title: item.title,
        path: item.slug === 'overview' ? '/docs' : `/docs/${item.slug}`,
        current: item.slug === guide.slug,
      }))
    : componentSequence.map((item) => ({
        title: item.name,
        path: item.path,
        current: item.path === reference,
      }));
  const position = sequence.findIndex((item) => item.current);
  const previous = position > 0 ? sequence[position - 1] : undefined;
  const next = position >= 0 ? sequence[position + 1] : undefined;

  useEffect(() => {
    let cancelled = false;
    setLoading(!cached);
    setError('');
    setContent(() => cached || null);
    setToc([]);
    const load = async () => {
      try {
        const loaded = await prepareDocumentation(componentName);
        if (!cancelled) {
          setContent(() => loaded);
        }
      } catch (problem) {
        if (!cancelled)
          setError(
            problem instanceof Error
              ? problem.message
              : 'The documentation could not be loaded.'
          );
      } finally {
        if (!cancelled) setLoading(false);
      }
    };
    load();
    return () => {
      cancelled = true;
    };
  }, [componentName, guide?.slug]);

  useEffect(() => {
    if (!Content || !article.current) return;
    const counts = new Map<string, number>();
    const headings = Array.from(
      article.current.querySelectorAll<HTMLHeadingElement>('h2, h3')
    ).filter((element) => !element.closest('.docs-example, .s-demo'));
    setToc(
      headings.map((element) => {
        const text = element.textContent || '';
        const base =
          text
            .toLowerCase()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') || 'section';
        const count = counts.get(base) || 0;
        counts.set(base, count + 1);
        element.id = count ? `${base}-${count + 1}` : base;
        return {
          id: element.id,
          title: text,
          level: Number(element.tagName[1]),
        };
      })
    );
    const target = headings.find(
      (element) => `#${element.id}` === location.hash
    );
    target?.scrollIntoView();
  }, [Content]);

  return (
    <>
      {loading && (
        <div className="docs-loading" role="status">
          <p>Loading {title}…</p>
          <div />
          <div />
          <div />
        </div>
      )}
      {error && (
        <div className="docs-empty" role="alert">
          <h1>We couldn't open this page.</h1>
          <p>{error}</p>
          <div>
            <Link to="/docs/installation">
              Installation <ArrowRight size={14} />
            </Link>
            <Link to="/docs/components">
              Browse components <ArrowRight size={14} />
            </Link>
          </div>
        </div>
      )}
      {!loading && !error && Content && (
        <div className="docs-article-layout">
          <div>
            {toc.length > 0 && (
              <details className="docs-mobile-toc">
                <summary>
                  <List size={16} /> On this page
                </summary>
                {toc.map((heading) => (
                  <a
                    key={heading.id}
                    href={`#${heading.id}`}
                    data-level={heading.level}
                  >
                    {heading.title}
                  </a>
                ))}
              </details>
            )}
            <article className="docs-prose" ref={article}>
              <MDXProvider components={documentationMdxComponents}>
                <Content />
              </MDXProvider>
            </article>
            {(previous || next) && (
              <nav
                className="docs-page-pagination"
                aria-label="Documentation pages"
              >
                {previous ? (
                  <Link to={previous.path}>
                    <span>
                      <ArrowLeft size={15} /> Previous
                    </span>
                    <strong>{previous.title}</strong>
                  </Link>
                ) : (
                  <span />
                )}
                {next && (
                  <Link to={next.path}>
                    <span>
                      Next <ArrowRight size={15} />
                    </span>
                    <strong>{next.title}</strong>
                  </Link>
                )}
              </nav>
            )}
          </div>
          <aside className="docs-toc" aria-label="On this page">
            <span>On this page</span>
            {toc.map((heading) => (
              <a
                key={heading.id}
                href={`#${heading.id}`}
                data-level={heading.level}
              >
                {heading.title}
              </a>
            ))}
            <a
              className="docs-toc-source"
              href="https://github.com/rize-network/app-studio-components/tree/main/docs"
            >
              Edit on GitHub <ArrowUpRight size={14} />
            </a>
          </aside>
        </div>
      )}
    </>
  );
};

export default DocsPage;
