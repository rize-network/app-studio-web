import React from 'react';
import { ArrowRight } from 'lucide-react';
import { MarketingLayout } from 'src/pages/marketing/MarketingLayout';
import './showcase/showcase.css';

export default function NotFoundPage() {
  return (
    <MarketingLayout>
      <div className="s-page">
        <header className="m-container s-page-head s-not-found">
          <h1>There is no page here.</h1>
          <p>
            The address may have changed. The gallery lists every component with
            a link to its documentation.
          </p>
          <div className="s-hero-actions">
            <a className="m-link-button" href="/components">
              Browse the components <ArrowRight size={17} />
            </a>
            <a className="m-text-link" href="/docs">
              Read the documentation <ArrowRight size={16} />
            </a>
          </div>
        </header>
      </div>
    </MarketingLayout>
  );
}
