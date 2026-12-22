export const CHART_COLORS = {
  blue: 'color-blue-500',
  green: 'color-green-500',
  purple: 'color-purple-500',
  orange: 'color-orange-500',
  red: 'color-red-500',
  teal: 'color-teal-500',
  pink: 'color-pink-500',
  indigo: 'color-indigo-500',
  yellow: 'color-yellow-500',
  cyan: 'color-cyan-500',
};

// The order matters more than the hues. Neighbouring series are the ones people
// compare, so each pair of neighbours has to stay distinct for color-blind
// readers too. Orange next to red, or teal next to pink, does not.
export const DEFAULT_CHART_COLORS = [
  CHART_COLORS.blue,
  CHART_COLORS.orange,
  CHART_COLORS.teal,
  CHART_COLORS.purple,
  CHART_COLORS.green,
  CHART_COLORS.pink,
  CHART_COLORS.cyan,
  CHART_COLORS.red,
  CHART_COLORS.indigo,
  CHART_COLORS.yellow,
];
