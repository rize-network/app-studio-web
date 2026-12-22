import React from 'react';
import { Link } from 'react-router-dom';
import { Gallery } from 'src/pages/showcase/Gallery';

export default function ComponentCatalog() {
  return (
    <>
      <header className="docs-page-heading">
        <h1>Components</h1>
        <p>
          Every component, running. Open one for its props, its examples and a
          playground. Twelve of them can also be{' '}
          <Link to="/docs/registry">installed as source</Link>.
        </p>
      </header>
      <div className="s-page">
        <Gallery compact />
      </div>
    </>
  );
}
