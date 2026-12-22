import React from 'react';

const visuallyHidden: React.CSSProperties = {
  position: 'absolute',
  width: 1,
  height: 1,
  margin: -1,
  padding: 0,
  border: 0,
  overflow: 'hidden',
  clipPath: 'inset(50%)',
  whiteSpace: 'nowrap',
};

interface ChartDataTableProps {
  caption: string;
  columns: string[];
  rows: Array<{ label: string; values: string[] }>;
}

// The same numbers as the drawing, for people who use a screen reader.
export const ChartDataTable: React.FC<ChartDataTableProps> = ({
  caption,
  columns,
  rows,
}) => (
  <div style={visuallyHidden}>
    <table>
      <caption>{caption}</caption>
      <thead>
        <tr>
          <th scope="col">Category</th>
          {columns.map((column, index) => (
            <th scope="col" key={`${column}-${index}`}>
              {column}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {rows.map((row, index) => (
          <tr key={`${row.label}-${index}`}>
            <th scope="row">{row.label}</th>
            {row.values.map((value, valueIndex) => (
              <td key={valueIndex}>{value}</td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  </div>
);
