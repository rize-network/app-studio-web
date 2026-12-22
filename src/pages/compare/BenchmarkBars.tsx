import React from 'react';
import { benchmark, kilobytes } from './compare.data';

const screens = [benchmark.settings, benchmark.signIn];
const most = Math.max(
  ...screens.flatMap((item) => [item.appStudio.bytes, item.shadcn.bytes])
);

/** Both screens that were measured, including the one App Studio loses. */
export function BenchmarkBars() {
  return (
    <div className="s-bench">
      {screens.map((screen) => (
        <figure key={screen.title}>
          <figcaption>
            <strong>{screen.title}</strong>
            <span>{screen.parts}</span>
          </figcaption>
          {(
            [
              ['App Studio', screen.appStudio, 'ours'],
              ['shadcn/ui + Tailwind', screen.shadcn, 'theirs'],
            ] as const
          ).map(([name, value, kind]) => (
            <div className="s-bench-row" key={name}>
              <span>{name}</span>
              <span className="s-bench-track">
                <i
                  data-kind={kind}
                  style={{ width: `${(value.bytes / most) * 100}%` }}
                />
              </span>
              <span className="s-bench-value">
                {kilobytes(value.bytes)}
                <small>{value.packages} npm packages</small>
              </span>
            </div>
          ))}
        </figure>
      ))}
      <p className="s-fine">
        JavaScript and CSS of the first load, gzipped, React included. Measured
        with {benchmark.versions}, which are older than the current releases.{' '}
        <a href="/docs/performance">Method and full results</a>
      </p>
    </div>
  );
}
