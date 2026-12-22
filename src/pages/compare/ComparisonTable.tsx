import React from 'react';
import { ArrowUpRight, Check } from 'lucide-react';
import { CHECKED_ON, type ComparisonRow } from './compare.data';

export function ComparisonTable({
  rows,
  other,
}: {
  rows: ReadonlyArray<ComparisonRow>;
  other: string;
}) {
  return (
    <>
      <div
        className="s-compare-scroll"
        tabIndex={0}
        role="region"
        aria-label={`App Studio and ${other}`}
      >
        <table className="s-compare" role="table">
          <thead>
            <tr>
              <td />
              <th scope="col">App Studio</th>
              <th scope="col">{other}</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.topic} role="row">
                <th scope="row" role="rowheader">
                  {row.topic}
                </th>
                <td
                  role="cell"
                  data-tool="App Studio"
                  data-lead={row.lead === 'app-studio' || undefined}
                >
                  {row.lead === 'app-studio' && (
                    <Check size={16} aria-label="Advantage" />
                  )}
                  <span>{row.appStudio}</span>
                </td>
                <td
                  role="cell"
                  data-tool={other}
                  data-lead={row.lead === 'other' || undefined}
                >
                  {row.lead === 'other' && (
                    <Check size={16} aria-label="Advantage" />
                  )}
                  <span>
                    {row.other}
                    {row.source && (
                      <>
                        {' '}
                        <a
                          href={row.source}
                          aria-label={`Source for ${row.topic}`}
                        >
                          Source <ArrowUpRight size={12} aria-hidden="true" />
                        </a>
                      </>
                    )}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <p className="s-fine">
        A check marks the side we think comes out ahead. Read on the {other}{' '}
        documentation on {CHECKED_ON}.
      </p>
    </>
  );
}
